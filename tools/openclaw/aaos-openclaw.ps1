<#
AAOS · OpenClaw local, perfil aislado. Solo loopback; nunca imprime el token.
Uso:
  .\tools\openclaw\aaos-openclaw.ps1 status
  .\tools\openclaw\aaos-openclaw.ps1 start        # inicia el Gateway oculto si no está activo
  .\tools\openclaw\aaos-openclaw.ps1 stop         # detiene solo el Gateway de este perfil
  .\tools\openclaw\aaos-openclaw.ps1 tui [-Message "..."] [-Session aaos-principal]
  .\tools\openclaw\aaos-openclaw.ps1 dashboard    # abre la Control UI local con el token del perfil
#>
param(
  [ValidateSet('status', 'start', 'stop', 'tui', 'dashboard')]
  [string]$Action = 'status',
  [string]$Message,
  [string]$Session = 'aaos-principal'
)
$ErrorActionPreference = 'Stop'
$Port = 18789
$Runtime = Join-Path $env:USERPROFILE 'Documents\Codex\Alexander-Agent-OS\openclaw-runtime'
$env:OPENCLAW_STATE_DIR = Join-Path $Runtime 'state'
$env:OPENCLAW_CONFIG_PATH = Join-Path $env:OPENCLAW_STATE_DIR 'openclaw.json'
$Cli = Join-Path $Runtime 'node_modules\.bin\openclaw.cmd'
$Entry = Join-Path $Runtime 'node_modules\openclaw\openclaw.mjs'
$LogDir = Join-Path $Runtime 'logs'

function Test-Profile {
  if (-not (Test-Path -LiteralPath $Cli) -or -not (Test-Path -LiteralPath $env:OPENCLAW_CONFIG_PATH)) {
    throw 'No se encontró la instalación aislada de OpenClaw. No se instala nada.'
  }
  $cfg = Get-Content -Raw -LiteralPath $env:OPENCLAW_CONFIG_PATH | ConvertFrom-Json
  if ($cfg.gateway.bind -ne 'loopback' -or $cfg.gateway.mode -ne 'local' -or $cfg.gateway.auth.mode -ne 'token' -or
      -not $cfg.gateway.auth.token -or -not $cfg.mcp.servers.'aaos-graph') {
    throw 'La configuración no coincide con el perfil AAOS aislado (loopback, token, aaos-graph).'
  }
}

function Get-GatewayPid {
  $listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $listener) { return $null }
  if ($listener.LocalAddress -notin @('127.0.0.1', '::1')) { throw "El puerto $Port escucha fuera de loopback ($($listener.LocalAddress))." }
  return $listener.OwningProcess
}

function Get-Ready {
  try { return (Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 "http://127.0.0.1:$Port/readyz").StatusCode -eq 200 } catch { return $false }
}

Test-Profile
switch ($Action) {
  'status' {
    $gatewayPid = Get-GatewayPid
    $tray = Get-Process -Name 'OpenClaw.Tray.WinUI' -ErrorAction SilentlyContinue | Select-Object -First 1
    [pscustomobject]@{
      gateway   = if ($gatewayPid) { "escuchando 127.0.0.1:$Port (PID $gatewayPid)" } else { 'detenido' }
      readyz    = if (Get-Ready) { '200' } else { 'sin respuesta' }
      companion = if ($tray) { "en ejecución (PID $($tray.Id))" } else { 'cerrado' }
      perfil    = $env:OPENCLAW_STATE_DIR
    } | Format-List
  }
  'start' {
    if (Get-GatewayPid) { Write-Output 'Gateway ya activo; no se inicia otra instancia.'; if (Get-Ready) { Write-Output 'readyz 200' }; break }
    New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
    $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
    $node = (Get-Command node.exe).Source
    Start-Process -FilePath $node -WindowStyle Hidden -WorkingDirectory $Runtime `
      -ArgumentList @("`"$Entry`"", 'gateway', 'run', '--bind', 'loopback', '--port', "$Port", '--auth', 'token') `
      -RedirectStandardOutput (Join-Path $LogDir "gateway-$stamp.out.log") -RedirectStandardError (Join-Path $LogDir "gateway-$stamp.err.log")
    # El arranque en frío del agente (app-server de Codex) tarda varios minutos en este equipo.
    for ($i = 0; $i -lt 120; $i++) { if (Get-Ready) { Write-Output "Gateway listo en 127.0.0.1:$Port (readyz 200)."; break }; Start-Sleep -Seconds 5 }
    if (-not (Get-Ready)) { throw "El Gateway no respondió en 10 min. Revisa $LogDir." }
  }
  'stop' {
    $gatewayPid = Get-GatewayPid
    if (-not $gatewayPid) { Write-Output 'Gateway ya detenido.'; break }
    $cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$gatewayPid").CommandLine
    if ($cmd -notmatch 'openclaw' -or $cmd -notmatch 'gateway run') { throw "El puerto $Port pertenece a otro proceso; no se detiene." }
    # Cierra el árbol del Gateway (app-server de Codex y servidores MCP hijos) para que el
    # siguiente arranque vuelva a leer el catálogo de herramientas de aaos-graph.
    & taskkill.exe /PID $gatewayPid /T /F | Out-Null
    for ($i = 0; $i -lt 15 -and (Get-GatewayPid); $i++) { Start-Sleep -Seconds 1 }
    Write-Output "Gateway detenido (PID $gatewayPid y procesos hijos)."
  }
  'tui' {
    if (-not (Get-Ready)) { throw 'Gateway sin respuesta. Ejecuta primero: aaos-openclaw.ps1 start' }
    $tuiArgs = @('tui', '--session', $Session)
    if ($Message) { $tuiArgs += @('--message', $Message) }
    & $Cli @tuiArgs
  }
  'dashboard' {
    if (-not (Get-Ready)) { throw 'Gateway sin respuesta. Ejecuta primero: aaos-openclaw.ps1 start' }
    & $Cli dashboard
  }
}
