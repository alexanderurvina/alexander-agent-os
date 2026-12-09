/**
 * Alexander Agent OS v3.0 — Orquestador Principal y Máquina de Estados
 * Archivo: Code.gs
 */

var COL = {
  REQUEST_ID: 0,
  CREATED_AT: 1,
  REQUESTER: 2,
  AUTH_CHANNEL: 3,
  SOURCE_INBOX: 4,
  OPERATION: 5,
  TARGET_ID: 6,
  PAYLOAD_JSON: 7,
  PAYLOAD_SHA256: 8,
  REASON: 9,
  IDEMPOTENCY_KEY: 10,
  EXPECTED_VERSION: 11,
  APPROVAL_STATUS: 12,
  EXECUTION_STATUS: 13,
  ATTEMPTS: 14,
  LEASE_UNTIL: 15,
  LAST_ERROR: 16,
  RESULT_JSON: 17,
  EXECUTED_AT: 18
};

var LEASE_SECONDS = 180;
var MAX_ATTEMPTS = 3;
var DAILY_QUOTA_SOFT_CAP_MS = 72 * 60 * 1000; // 80% de 90 min/dia en cuenta consumidor

function runDispatcherCycle() {
  var startMs = Date.now();
  var props = PropertiesService.getScriptProperties();

  // Salida temprana ultra-rapida si Kill-Switch activo (T20)
  if (OS_SECURITY.isSystemPaused()) {
    return;
  }

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return;
  }

  try {
    if (OS_SECURITY.isSystemPaused()) return;
    var orchId = props.getProperty('OS_ORQUESTACION_ID');
    if (!orchId) return;

    var ss = SpreadsheetApp.openById(orchId);
    var qSheet = ss.getSheetByName('COLA_ESCRITURA');
    if (!qSheet || !ss.getSheetByName('REGISTRO_EJECUCIONES')) {
      throw new Error('CONFIGURATION_ERROR: se requieren COLA_ESCRITURA y REGISTRO_EJECUCIONES.');
    }

    // 1. Verificar cuota diaria de tiempo de triggers (T14)
    var quotaInfo = getDailyRuntimeState(props);
    var degradedMode = quotaInfo.usedMs >= DAILY_QUOTA_SOFT_CAP_MS;

    // 2. Ingestar buzones segregados (C01)
    ingestInboxIfConfigured(props, ss, 'INBOX_CLAUDE_ID', 'CH_CLAUDE');
    ingestInboxIfConfigured(props, ss, 'INBOX_CHATGPT_ID', 'CH_CHATGPT');

    // 3. Reconciliar filas con lease vencido (C05 / T13 / T24)
    if (qSheet.getLastRow() <= 1) {
      updateHeartbeat(props, startMs);
      return;
    }

    var values = qSheet.getDataRange().getValues();
    var nowMs = Date.now();
    var seenIdempotency = buildCompletedIdempotencyMap(values);
    var uncertainKeys = Object.create(null);
    for (var j = 1; j < values.length; j++) {
      if (requiresReconciliation(values[j][COL.EXECUTION_STATUS])) {
        uncertainKeys[String(values[j][COL.IDEMPOTENCY_KEY])] = true;
      }
    }

    for (var i = 1; i < values.length; i++) {
      if (OS_SECURITY.isSystemPaused()) return;
      var rowNum = i + 1;
      var row = values[i];
      var status = String(row[COL.EXECUTION_STATUS] || '').trim();

      if (status === 'RUNNING' || status === 'RECONCILING') {
        var leaseStr = String(row[COL.LEASE_UNTIL] || '');
        var leaseMs = leaseStr ? Date.parse(leaseStr) : 0;
        if (leaseMs && leaseMs < nowMs) {
          handleExpiredLease(ss, qSheet, rowNum, row);
        }
        continue;
      }

      if (status !== 'PENDING' && status !== 'RETRY_PENDING' && status !== 'APPROVAL_REQUIRED') {
        continue;
      }

      if (degradedMode && String(row[COL.REASON] || '').indexOf('[P1]') === -1) {
        continue;
      }

      var key = String(row[COL.IDEMPOTENCY_KEY] || '');
      if (key && uncertainKeys[key]) continue;
      processQueueRow(props, ss, qSheet, rowNum, row, seenIdempotency);
      if (key && requiresReconciliation(qSheet.getRange(rowNum, COL.EXECUTION_STATUS + 1).getValue())) {
        uncertainKeys[key] = true;
      }

      // Cortar antes de acercarse al limite duro de 6 min por ejecucion
      if (Date.now() - startMs > 240000) {
        break;
      }
    }

    // 4. Monitorear tareas estancadas en COLA_TAREAS (T15)
    if (OS_SECURITY.isSystemPaused()) return;
    updateTaskOutcomes(props, ss, qSheet);
    checkStaleTasks(ss);

    // 5. Actualizar heartbeat y metrica diaria
    updateHeartbeat(props, startMs);
  } finally {
    lock.releaseLock();
  }
}

function requiresReconciliation(status) {
  return status === 'RUNNING' || status === 'RECONCILING' || status === 'RECONCILIATION_REQUIRED';
}

function buildCompletedIdempotencyMap(values) {
  var map = Object.create(null);
  for (var i = 1; i < values.length; i++) {
    var st = String(values[i][COL.EXECUTION_STATUS] || '');
    var ik = String(values[i][COL.IDEMPOTENCY_KEY] || '');
    if (ik && st === 'COMPLETED') {
      map[ik] = String(values[i][COL.RESULT_JSON] || '{}');
    }
  }
  return map;
}

function processQueueRow(props, ss, qSheet, rowNum, row, seenIdempotency) {
  var req = rowToObj(row);

  // Asegurar hash de payload
  var actualHash = OS_SECURITY.computePayloadHash(req.operation, req.target_id, req.payload_json);
  if (!req.payload_sha256) {
    qSheet.getRange(rowNum, COL.PAYLOAD_SHA256 + 1).setNumberFormat('@').setValue(actualHash);
    req.payload_sha256 = actualHash;
  } else if (req.payload_sha256 !== actualHash) {
    markRejected(ss, qSheet, rowNum, req, 'TAMPER_DETECTED', 'payload_sha256 no coincide con contenido actual.');
    return;
  }

  // Idempotencia (T11)
  if (req.idempotency_key && seenIdempotency[req.idempotency_key]) {
    qSheet.getRange(rowNum, COL.EXECUTION_STATUS + 1).setValue('CANCELLED');
    qSheet.getRange(rowNum, COL.LAST_ERROR + 1).setNumberFormat('@').setValue('DUPLICATE_IDEMPOTENT');
    qSheet.getRange(rowNum, COL.RESULT_JSON + 1).setNumberFormat('@').setValue(seenIdempotency[req.idempotency_key]);
    qSheet.getRange(rowNum, COL.EXECUTED_AT + 1).setValue(new Date().toISOString());
    appendAuditLog(ss, req.request_id, req.authenticated_channel, req.operation, 'REJECTED', 0, 'N/A', '', 'DUPLICATE_IDEMPOTENT');
    return;
  }

  // Validacion cerrada
  qSheet.getRange(rowNum, COL.EXECUTION_STATUS + 1).setValue('VALIDATING');
  var val = OS_SECURITY.validateRequest(req);
  if (!val.ok) {
    markRejected(ss, qSheet, rowNum, req, val.code, val.message);
    return;
  }

  // C02: Si requiere aprobacion humana, solo aceptar desde ScriptProperties (T23)
  if (val.requiresApproval || req.execution_status === 'APPROVAL_REQUIRED') {
    var appCheck = OS_SECURITY.isApprovedInScriptProperties(req.request_id, actualHash);
    if (!appCheck.approved) {
      if (appCheck.status === 'DENIED') {
        qSheet.getRange(rowNum, COL.APPROVAL_STATUS + 1).setValue('DENIED');
        markRejected(ss, qSheet, rowNum, req, 'HUMAN_DENIED', 'Solicitud denegada por Alexander.');
      } else if (appCheck.status === 'TAMPER_DETECTED') {
        markRejected(ss, qSheet, rowNum, req, 'TAMPER_DETECTED', 'Hash aprobado en ScriptProperties no coincide con la fila.');
      } else {
        qSheet.getRange(rowNum, COL.APPROVAL_STATUS + 1).setValue('PENDING_HUMAN');
        qSheet.getRange(rowNum, COL.EXECUTION_STATUS + 1).setValue('APPROVAL_REQUIRED');
      }
      return;
    }
    qSheet.getRange(rowNum, COL.APPROVAL_STATUS + 1).setValue('APPROVED');
  } else {
    // Bloquear intento de autoaprobacion falsa en celda (T23)
    qSheet.getRange(rowNum, COL.APPROVAL_STATUS + 1).setValue('NOT_REQUIRED');
  }

  // Pasar a RUNNING con lease
  var execStart = Date.now();
  var leaseIso = new Date(execStart + LEASE_SECONDS * 1000).toISOString();
  var attempts = Number(req.attempts || 0) + 1;
  qSheet.getRange(rowNum, COL.LEASE_UNTIL + 1).setValue(leaseIso);
  qSheet.getRange(rowNum, COL.ATTEMPTS + 1).setValue(attempts);
  qSheet.getRange(rowNum, COL.EXECUTION_STATUS + 1).setValue('RUNNING');
  SpreadsheetApp.flush();

  var resJson;
  try {
    var res = OS_EXECUTOR.executeOperation(req, val.payload);
    resJson = JSON.stringify(res);
    qSheet.getRange(rowNum, COL.LAST_ERROR + 1).setValue('');
    qSheet.getRange(rowNum, COL.RESULT_JSON + 1).setNumberFormat('@').setValue(resJson);
    qSheet.getRange(rowNum, COL.EXECUTED_AT + 1).setValue(new Date().toISOString());
  } catch (err) {
    var msg = String(err && err.message ? err.message : err);
    var versionConflict = msg.indexOf('VERSION_CONFLICT') === 0;
    var state = versionConflict ? 'REJECTED' : 'RECONCILIATION_REQUIRED';
    qSheet.getRange(rowNum, COL.EXECUTION_STATUS + 1).setValue(state);
    qSheet.getRange(rowNum, COL.LEASE_UNTIL + 1).setValue('');
    qSheet.getRange(rowNum, COL.LAST_ERROR + 1).setNumberFormat('@').setValue(msg.slice(0, 900));
    appendAuditLog(ss, req.request_id, req.authenticated_channel, req.operation, state, Date.now() - execStart, 'N/A', '', msg);
    return;
  }

  qSheet.getRange(rowNum, COL.EXECUTION_STATUS + 1).setValue('COMPLETED');
  qSheet.getRange(rowNum, COL.LEASE_UNTIL + 1).setValue('');
  if (req.idempotency_key) {
    seenIdempotency[req.idempotency_key] = resJson;
  }
  appendAuditLog(ss, req.request_id, req.authenticated_channel, req.operation, 'SUCCESS', Date.now() - execStart, 'VERIFIED', resJson, '');
}

function handleExpiredLease(ss, qSheet, rowNum, row) {
  var req = rowToObj(row);
  qSheet.getRange(rowNum, COL.EXECUTION_STATUS + 1).setValue('RECONCILING');
  SpreadsheetApp.flush();

  var payload = {};
  try {
    payload = JSON.parse(req.payload_json);
  } catch (e) {
    qSheet.getRange(rowNum, COL.EXECUTION_STATUS + 1).setValue('FAILED');
    qSheet.getRange(rowNum, COL.LAST_ERROR + 1).setValue('INVALID_JSON_ON_RECONCILE');
    return;
  }

  var rec = OS_RECONCILE.reconcileInterruptedRequest(req, payload);
  if (rec.state === 'RECONCILED') {
    qSheet.getRange(rowNum, COL.EXECUTION_STATUS + 1).setValue('COMPLETED');
    qSheet.getRange(rowNum, COL.LEASE_UNTIL + 1).setValue('');
    qSheet.getRange(rowNum, COL.RESULT_JSON + 1).setNumberFormat('@').setValue(rec.resultJson || '{}');
    qSheet.getRange(rowNum, COL.LAST_ERROR + 1).setNumberFormat('@').setValue(rec.note);
    qSheet.getRange(rowNum, COL.EXECUTED_AT + 1).setValue(new Date().toISOString());
    appendAuditLog(ss, req.request_id, req.authenticated_channel, req.operation, 'SUCCESS', 0, 'VERIFIED', rec.resultJson || '', 'RECONCILED');
  } else if (rec.state === 'RETRY_PENDING' && Number(req.attempts || 0) < MAX_ATTEMPTS) {
    qSheet.getRange(rowNum, COL.EXECUTION_STATUS + 1).setValue('RETRY_PENDING');
    qSheet.getRange(rowNum, COL.LEASE_UNTIL + 1).setValue('');
    qSheet.getRange(rowNum, COL.LAST_ERROR + 1).setNumberFormat('@').setValue(rec.note);
  } else {
    qSheet.getRange(rowNum, COL.EXECUTION_STATUS + 1).setValue('RECONCILIATION_REQUIRED');
    qSheet.getRange(rowNum, COL.LEASE_UNTIL + 1).setValue('');
    qSheet.getRange(rowNum, COL.LAST_ERROR + 1).setNumberFormat('@').setValue(rec.note);
    if (rec.resultJson) {
      qSheet.getRange(rowNum, COL.RESULT_JSON + 1).setNumberFormat('@').setValue(rec.resultJson);
    }
    appendAuditLog(ss, req.request_id, req.authenticated_channel, req.operation, 'FAILED', 0, 'MISMATCH', rec.resultJson || '', rec.note);
  }
}

function ingestInboxIfConfigured(props, orchSs, propKey, channelName) {
  var inboxId = props.getProperty(propKey);
  if (!inboxId) return;
  var inboxSs = SpreadsheetApp.openById(inboxId);
  var inSheet = inboxSs.getSheetByName('Solicitudes');
  if (!inSheet || inSheet.getLastRow() <= 1) return;

  var qSheet = orchSs.getSheetByName('COLA_ESCRITURA');
  var inData = inSheet.getDataRange().getValues();
  var queued = Object.create(null);
  var queueRows = qSheet.getDataRange().getValues();
  for (var q = 1; q < queueRows.length; q++) {
    var existing = queueRows[q];
    if (existing[COL.SOURCE_INBOX] !== inboxId) continue;
    var existingId = String(existing[COL.REQUEST_ID]);
    queued[existingId] = queued[existingId] ? { conflict: true } : {
      hash: String(existing[COL.PAYLOAD_SHA256]),
      key: String(existing[COL.IDEMPOTENCY_KEY])
    };
  }
  // Columnas minimas en buzon: [request_id, requester, operation, target_id, payload_json, reason, idempotency_key, expected_version, ingest_status]
  for (var i = 1; i < inData.length; i++) {
    var st = String(inData[i][8] || '').trim();
    if (st !== 'NEW' && st !== '') continue;
    if (inData[i].every(function (cell) { return cell === ''; })) continue;
    var reqId = String(inData[i][0] || '').trim();
    var key = String(inData[i][6] || '').trim();
    if (!/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(reqId) ||
        !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(key)) {
      inSheet.getRange(i + 1, 9).setValue('INVALID_REQUEST_ID_OR_KEY');
      continue;
    }
    var op = String(inData[i][2] || '');
    var tgt = String(inData[i][3] || '');
    var pay = String(inData[i][4] || '');
    var hash = OS_SECURITY.computePayloadHash(op, tgt, pay);
    var prior = queued[reqId];
    if (prior) {
      var same = !prior.conflict && prior.hash === hash && prior.key === key;
      inSheet.getRange(i + 1, 9).setValue(same ? 'INGESTED' : 'REQUEST_ID_CONFLICT');
      continue;
    }

    var safeRow = OS_SECURITY.sanitizeMatrix([[
      reqId,
      new Date().toISOString(),
      String(inData[i][1] || ''),
      channelName, // C01: origen fisico obligatorio
      inboxId,
      op,
      tgt,
      pay,
      hash,
      String(inData[i][5] || ''),
      key,
      String(inData[i][7] || ''),
      'PENDING_EVAL',
      'PENDING',
      0,
      '',
      '',
      '',
      ''
    ]]);
    qSheet.appendRow(safeRow[0]);
    SpreadsheetApp.flush();
    queued[reqId] = { hash: hash, key: key };
    inSheet.getRange(i + 1, 9).setValue('INGESTED');
  }
}


/** Opt-in: match the exact request prescribed in COLA_TAREAS and verified in the audit. */
function updateTaskOutcomes(props, ss, qSheet) {
  var tasks = ss.getSheetByName('COLA_TAREAS');
  var inboxId = props.getProperty('INBOX_CLAUDE_ID');
  if (!tasks || !inboxId || tasks.getLastRow() <= 1) return;

  var queue = qSheet.getDataRange().getValues().slice(1);
  var audit = ss.getSheetByName('REGISTRO_EJECUCIONES').getDataRange().getValues().slice(1);
  var rows = tasks.getDataRange().getValues();
  var auditValid;
  for (var i = 1; i < rows.length; i++) {
    var task = rows[i];
    if (task[3] !== 'Claude' || ['PENDING', 'CLAIMED', 'IN_PROGRESS', 'STALE'].indexOf(task[9]) === -1) continue;
    var instructions;
    try {
      instructions = JSON.parse(task[5]);
    } catch (error) {
      continue;
    }
    if (!instructions || instructions.acceptance !== 'VERIFIED_APPEND' || instructions.spreadsheet_id !== inboxId) continue;
    var expected = instructions.values && instructions.values[0];
    if (!Array.isArray(expected) || expected[0] !== task[0] || expected[2] !== 'APPEND_ROWS') continue;

    var matches = queue.filter(function (row) {
      return row[COL.REQUEST_ID] === task[0] && row[COL.SOURCE_INBOX] === inboxId &&
        row[COL.AUTH_CHANNEL] === 'CH_CLAUDE' && row[COL.OPERATION] === expected[2] &&
        row[COL.TARGET_ID] === expected[3] && row[COL.PAYLOAD_JSON] === expected[4] &&
        row[COL.IDEMPOTENCY_KEY] === expected[6];
    });
    if (matches.length !== 1) continue;

    var request = matches[0];
    var result = String(request[COL.RESULT_JSON] || '');
    var status = request[COL.EXECUTION_STATUS];
    var info = { request_id: task[0], execution_status: status, result_json: result,
      error: String(request[COL.LAST_ERROR] || '') };
    var proof = audit.filter(function (record) {
      return record[3] === task[0] && record[4] === 'CH_CLAUDE' &&
        record[5] === expected[2] && record[6] === 'SUCCESS' &&
        record[8] === 'VERIFIED' && record[9] === result;
    });
    if (status === 'COMPLETED' && result && proof.length === 1) {
      if (auditValid === undefined) auditValid = verifyAuditLogChain().ok;
      if (auditValid) info.audit_id = proof[0][0];
    }
    var encoded = JSON.stringify(info);
    if (String(task[7] || '') !== encoded) {
      tasks.getRange(i + 1, 8).setNumberFormat('@').setValue(encoded);
      SpreadsheetApp.flush();
    }
    if (info.audit_id && (task[8] === 'PASSED' || task[8] === 'NOT_REQUIRED')) {
      tasks.getRange(i + 1, 10).setValue('DONE');
    }
  }
}

function checkStaleTasks(ss) {
  var tSheet = ss.getSheetByName('COLA_TAREAS');
  if (!tSheet || tSheet.getLastRow() <= 1) return;
  var vals = tSheet.getDataRange().getValues();
  var nowMs = Date.now();
  // status col=9 (idx), sla_minutes col=10, heartbeat_at col=11
  for (var i = 1; i < vals.length; i++) {
    var st = String(vals[i][9] || '');
    if (st === 'CLAIMED' || st === 'IN_PROGRESS') {
      var slaMin = Number(vals[i][10] || 60);
      var hb = Date.parse(String(vals[i][11] || vals[i][1] || ''));
      if (hb && (nowMs - hb) > slaMin * 60000) {
        tSheet.getRange(i + 1, 10).setValue('STALE');
      }
    }
  }
}

function markRejected(ss, qSheet, rowNum, req, code, msg) {
  qSheet.getRange(rowNum, COL.EXECUTION_STATUS + 1).setValue('REJECTED');
  qSheet.getRange(rowNum, COL.LAST_ERROR + 1).setNumberFormat('@').setValue(code + ': ' + msg);
  qSheet.getRange(rowNum, COL.EXECUTED_AT + 1).setValue(new Date().toISOString());
  appendAuditLog(ss, req.request_id, req.authenticated_channel, req.operation, 'REJECTED', 0, 'N/A', '', code);
}

/**
 * C02: Cadena de hashes tamper-evident sobre REGISTRO_EJECUCIONES.
 * La cabeza de cadena se guarda en ScriptProperties (fuera del alcance de conectores Sheets).
 */
function appendAuditLog(ss, reqId, channel, summary, outcome, durationMs, verifStatus, evidence, errorCode) {
  var props = PropertiesService.getScriptProperties();
  var prevHash = props.getProperty('AUDIT_HEAD_HASH') || 'GENESIS';
  var execId = 'EX-' + Utilities.getUuid().slice(0, 8);
  var ts = new Date().toISOString();
  var rawLine = [execId, ts, 'GAS_TRIGGER', reqId, channel, summary, outcome, durationMs, verifStatus, evidence, errorCode, prevHash].join('|');
  var entryHash = OS_SECURITY.sha256Hex(rawLine);

  var logSheet = ss.getSheetByName('REGISTRO_EJECUCIONES');
  var safeRow = OS_SECURITY.sanitizeMatrix([[
    execId, ts, 'GAS_TRIGGER', reqId, channel, summary, outcome, durationMs, verifStatus, evidence, errorCode, prevHash, entryHash
  ]]);
  logSheet.appendRow(safeRow[0]);
  props.setProperty('AUDIT_HEAD_HASH', entryHash);
}

function verifyAuditLogChain() {
  var props = PropertiesService.getScriptProperties();
  var ss = SpreadsheetApp.openById(props.getProperty('OS_ORQUESTACION_ID'));
  var logSheet = ss.getSheetByName('REGISTRO_EJECUCIONES');
  var data = logSheet.getDataRange().getValues();
  var expectedPrev = 'GENESIS';
  for (var i = 1; i < data.length; i++) {
    var r = data[i];
    if (String(r[11]) !== expectedPrev) {
      return { ok: false, brokenAtRow: i + 1, reason: 'prev_hash mismatch' };
    }
    var rawLine = [r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10], r[11]].join('|');
    var calc = OS_SECURITY.sha256Hex(rawLine);
    if (calc !== String(r[12])) {
      return { ok: false, brokenAtRow: i + 1, reason: 'entry_hash mismatch' };
    }
    expectedPrev = calc;
  }
  var headProp = props.getProperty('AUDIT_HEAD_HASH') || 'GENESIS';
  if (expectedPrev !== headProp) {
    return { ok: false, brokenAtRow: data.length, reason: 'head_hash mismatch against ScriptProperties' };
  }
  return { ok: true, count: Math.max(0, data.length - 1), headHash: expectedPrev };
}

function rowToObj(row) {
  return {
    request_id: String(row[COL.REQUEST_ID] || ''),
    created_at: String(row[COL.CREATED_AT] || ''),
    requester: String(row[COL.REQUESTER] || ''),
    authenticated_channel: String(row[COL.AUTH_CHANNEL] || ''),
    source_inbox: String(row[COL.SOURCE_INBOX] || ''),
    operation: String(row[COL.OPERATION] || ''),
    target_id: String(row[COL.TARGET_ID] || ''),
    payload_json: String(row[COL.PAYLOAD_JSON] || ''),
    payload_sha256: String(row[COL.PAYLOAD_SHA256] || ''),
    reason: String(row[COL.REASON] || ''),
    idempotency_key: String(row[COL.IDEMPOTENCY_KEY] || ''),
    expected_version: String(row[COL.EXPECTED_VERSION] || ''),
    approval_status: String(row[COL.APPROVAL_STATUS] || ''),
    execution_status: String(row[COL.EXECUTION_STATUS] || ''),
    attempts: Number(row[COL.ATTEMPTS] || 0)
  };
}

function getDailyRuntimeState(props) {
  var today = Utilities.formatDate(new Date(), 'America/Mexico_City', 'yyyy-MM-dd');
  var savedDate = props.getProperty('QUOTA_DATE');
  var usedMs = Number(props.getProperty('DAILY_RUNTIME_MS') || 0);
  if (savedDate !== today) {
    props.setProperty('QUOTA_DATE', today);
    props.setProperty('DAILY_RUNTIME_MS', '0');
    usedMs = 0;
  }
  return { date: today, usedMs: usedMs };
}

function updateHeartbeat(props, startMs) {
  var elapsed = Date.now() - startMs;
  var q = getDailyRuntimeState(props);
  props.setProperty('DAILY_RUNTIME_MS', String(q.usedMs + elapsed));
  props.setProperty('LAST_HEARTBEAT_AT', new Date().toISOString());
}
