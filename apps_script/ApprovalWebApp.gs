/**
 * Alexander Agent OS v3.0 — Consola de Aprobación Humana Separada (C02)
 * Archivo: ApprovalWebApp.gs
 *
 * DESPLIEGUE OBLIGATORIO:
 * - Execute as: Me
 * - Who has access: Only myself
 * Ningun conector externo de Drive/Sheets ni usuario externo puede invocar esta URL.
 */

function doGet(e) {
  var props = PropertiesService.getScriptProperties();
  var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : '';
  var reqId = (e && e.parameter && e.parameter.request_id) ? e.parameter.request_id : '';
  var sha = (e && e.parameter && e.parameter.sha256) ? e.parameter.sha256 : '';

  if (action === 'PAUSE_SYSTEM') {
    props.setProperty('SYSTEM_PAUSED', 'TRUE');
    return HtmlService.createHtmlOutput('<h2>Sistema PAUSADO (Kill-Switch activo).</h2>');
  }
  if (action === 'RESUME_SYSTEM') {
    props.setProperty('SYSTEM_PAUSED', 'FALSE');
    return HtmlService.createHtmlOutput('<h2>Sistema REANUDADO.</h2>');
  }

  if ((action === 'APPROVE' || action === 'DENY') && reqId) {
    if (action === 'APPROVE') {
      if (!/^[a-f0-9]{64}$/.test(sha)) {
        return HtmlService.createHtmlOutput('<h3>Error: SHA-256 invalido.</h3>');
      }
      props.setProperty('APPROVAL_' + reqId, 'APPROVED:' + sha);
      return HtmlService.createHtmlOutput('<h3>Solicitud ' + escapeHtml(reqId) + ' APROBADA en ScriptProperties.</h3>');
    } else {
      props.setProperty('APPROVAL_' + reqId, 'DENIED');
      return HtmlService.createHtmlOutput('<h3>Solicitud ' + escapeHtml(reqId) + ' DENEGADA.</h3>');
    }
  }

  // Vista simple de solicitudes pendientes en aprobacion
  var paused = props.getProperty('SYSTEM_PAUSED') === 'TRUE';
  var orchId = props.getProperty('OS_ORQUESTACION_ID');
  var rowsHtml = '';
  if (orchId) {
    var sheet = SpreadsheetApp.openById(orchId).getSheetByName('COLA_ESCRITURA');
    if (sheet && sheet.getLastRow() > 1) {
      var data = sheet.getDataRange().getValues();
      var baseUrl = ScriptApp.getService().getUrl();
      for (var i = 1; i < data.length; i++) {
        var rId = String(data[i][0]);
        var ch = String(data[i][3]);
        var op = String(data[i][5]);
        var tgt = String(data[i][6]);
        var hash = String(data[i][8]);
        var reason = String(data[i][9]);
        var status = String(data[i][13]);
        if (status === 'APPROVAL_REQUIRED') {
          var appUrl = baseUrl + '?action=APPROVE&request_id=' + encodeURIComponent(rId) + '&sha256=' + encodeURIComponent(hash);
          var denUrl = baseUrl + '?action=DENY&request_id=' + encodeURIComponent(rId);
          rowsHtml += '<tr><td>' + escapeHtml(rId) + '</td><td>' + escapeHtml(ch) + '</td><td>' + escapeHtml(op) +
            '</td><td>' + escapeHtml(tgt) + '</td><td>' + escapeHtml(reason) +
            '</td><td><a href="' + appUrl + '">Aprobar</a> | <a href="' + denUrl + '">Denegar</a></td></tr>';
        }
      }
    }
  }

  var html = '<html><body style="font-family:sans-serif;max-width:900px;margin:20px auto;">' +
    '<h2>Alexander Agent OS v3.0 — Consola de Control (Only Myself)</h2>' +
    '<p>Estado Kill-Switch: <b>' + (paused ? 'PAUSADO' : 'ACTIVO') + '</b></p>' +
    '<table border="1" cellpadding="6" cellspacing="0">' +
    '<tr><th>Request ID</th><th>Canal</th><th>Operacion</th><th>Target</th><th>Motivo</th><th>Accion</th></tr>' +
    (rowsHtml || '<tr><td colspan="6">Sin solicitudes pendientes de aprobacion.</td></tr>') +
    '</table></body></html>';
  return HtmlService.createHtmlOutput(html);
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
