/** Manual independent regression for the authorized sandbox account. */
function runSandboxAutonomyRegression() {
  var props = PropertiesService.getScriptProperties();
  var orchId = '1vOjfTPblpuYQ55PseuQ_n1Qusq03EHvno_1XUOmtn1M';
  var inboxId = '1Fh_yllBR1rlGcuWI4-HzDYJ8VatRedfjomVLOIZmpCs';
  var targetId = '18UEYcEDoJOtEQ69MgzHIJeTys4G9zMZvP4Ey3e_cYPM';
  var deniedId = '1pNCJd_IzpKqVSMLwQxfsmb4ugiRznhczO_PuHlSXUIU';
  var trialId = 'AAOS-CLAUDE-02';
  var id = 'AAOS-REG-41AF';
  var key = 'aaos-reg-41af';
  function check(condition, message) {
    if (!condition) throw new Error(message);
  }
  check(props.getProperty('OS_ORQUESTACION_ID') === orchId &&
        props.getProperty('INBOX_CLAUDE_ID') === inboxId &&
        props.getProperty('SYSTEM_PAUSED') === 'FALSE', 'Unexpected sandbox configuration.');
  check(JSON.parse(props.getProperty('ALLOWED_TARGET_IDS')).indexOf(targetId) !== -1 &&
        JSON.parse(props.getProperty('ALLOWED_TARGET_IDS')).indexOf(deniedId) === -1, 'Unexpected target allowlist.');
  check(verifyAuditLogChain().ok, 'Audit integrity failed before regression.');
  var ss = SpreadsheetApp.openById(orchId);
  var queue = ss.getSheetByName('COLA_ESCRITURA');
  var tasks = ss.getSheetByName('COLA_TAREAS');
  var inbox = SpreadsheetApp.openById(inboxId).getSheetByName('Solicitudes');
  var target = SpreadsheetApp.openById(targetId).getSheetByName('Hoja 1');
  var denied = SpreadsheetApp.openById(deniedId).getSheetByName('Hoja 1');
  function byId(sheet, requestId) {
    return sheet.getDataRange().getValues().filter(function (row) { return row[0] === requestId; });
  }
  function enqueue(requestId, destination, requestKey, payload) {
    queue.appendRow([requestId, new Date().toISOString(), 'Sandbox regression', 'CH_SANDBOX_MANUAL',
      '', 'APPEND_ROWS', destination, payload, '', 'Sandbox regression', requestKey,
      '', 'PENDING_EVAL', 'PENDING', 0, '', '', '', '']);
  }
  check(byId(inbox, trialId).length === 0 && byId(tasks, trialId)[0][9] === 'PENDING',
    'Autonomous trial is no longer pristine.');
  check(byId(inbox, id).length === 0 && byId(queue, id).length === 0 &&
        byId(tasks, id).length === 0, 'Regression already started. Verify effects before retry.');
  var payload = JSON.stringify({ sheetName: 'Hoja 1', rows: [[id, 'Regression fixture']] });
  var request = [id, 'Sandbox regression', 'APPEND_ROWS', targetId, payload,
    'Sandbox regression', key, '', 'NEW'];
  var taskRow = tasks.getLastRow() + 1;
  tasks.getRange(taskRow, 1, 1, 12).setValues([[id, new Date().toISOString(), 'Codex', 'Claude',
    'Sandbox regression fixture', JSON.stringify({ acceptance: 'VERIFIED_APPEND', spreadsheet_id: inboxId,
      values: [request] }), '', '', 'PENDING', 'PENDING', 60, '']]);
  inbox.getRange(Math.max(4, inbox.getLastRow() + 1), 1, 1, 9).setValues([request]);
  enqueue(id + '-DENIED', deniedId, key + '-denied', payload);
  SpreadsheetApp.flush();

  props.setProperty('SYSTEM_PAUSED', 'TRUE');
  try {
    runDispatcherCycle();
    check(byId(queue, id).length === 0 && byId(queue, id + '-DENIED')[0][13] === 'PENDING' &&
        byId(inbox, id)[0][8] === 'NEW' && byId(target, id).length === 0, 'Kill-switch failed.');
  } finally {
    props.setProperty('SYSTEM_PAUSED', 'FALSE');
  }

  runDispatcherCycle();
  check(byId(queue, id).length === 1 && byId(queue, id)[0][13] === 'COMPLETED' &&
        byId(target, id).length === 1, 'Allowed request or physical evidence failed.');
  check(byId(queue, id + '-DENIED')[0][13] === 'REJECTED' &&
        /TARGET_NOT_ALLOWLISTED/.test(byId(queue, id + '-DENIED')[0][16]) &&
        byId(denied, id).length === 0, 'Target restriction failed.');
  check(byId(tasks, id)[0][9] === 'PENDING' && JSON.parse(byId(tasks, id)[0][7]).audit_id,
    'Pending QA did not preserve task and evidence.');
  tasks.getRange(taskRow, 9).setValue('PASSED');
  enqueue(id + '-DUP', targetId, key, payload);
  SpreadsheetApp.flush();
  runDispatcherCycle();
  check(byId(queue, id + '-DUP')[0][13] === 'CANCELLED' &&
        byId(queue, id + '-DUP')[0][16] === 'DUPLICATE_IDEMPOTENT' &&
        byId(target, id).length === 1 && byId(tasks, id)[0][9] === 'DONE',
    'Idempotency or evidence-conditioned closure failed.');
  check(verifyAuditLogChain().ok && byId(inbox, trialId).length === 0 &&
        byId(tasks, trialId)[0][9] === 'PENDING', 'Final audit or isolation check failed.');
  console.log('SANDBOX_REGRESSION_PASSED ' + id);
}

/** Used in a separate execution while the dispatcher is tested for lock contention. */
function holdSandboxRegressionLock() {
  if (PropertiesService.getScriptProperties().getProperty('OS_ORQUESTACION_ID') !==
      '1vOjfTPblpuYQ55PseuQ_n1Qusq03EHvno_1XUOmtn1M') throw new Error('Unexpected sandbox.');
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    console.log('SANDBOX_LOCK_HELD');
    Utilities.sleep(25000);
  } finally {
    lock.releaseLock();
  }
}
