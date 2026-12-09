/** Install only for the single authorized sandbox trial, never in production. */
function startSandboxClaude02Window() {
  var props = PropertiesService.getScriptProperties();
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = sandboxClaude02TaskSheet(props);
    if (sandboxClaude02Status(sheet) !== 'PENDING') throw new Error('Trial is not pending.');
    if (ScriptApp.getProjectTriggers().length) throw new Error('A project trigger already exists.');
    var deadline = Date.now() + 45 * 60 * 1000;
    var trigger = ScriptApp.newTrigger('runSandboxClaude02Tick').timeBased().everyMinutes(10).create();
    try {
      props.setProperties({
        CLAUDE02_TRIGGER_ID: trigger.getUniqueId(),
        CLAUDE02_DEADLINE_MS: String(deadline)
      });
    } catch (error) {
      ScriptApp.deleteTrigger(trigger);
      throw error;
    }
    console.log('SANDBOX_TRIGGER_ARMED ' + trigger.getUniqueId() + ' ' + new Date(deadline).toISOString());
  } finally {
    lock.releaseLock();
  }
}

function runSandboxClaude02Tick(event) {
  var props = PropertiesService.getScriptProperties();
  if (!event || !event.triggerUid) throw new Error('Manual execution is disabled for this handler.');
  if (String(event.triggerUid) !== props.getProperty('CLAUDE02_TRIGGER_ID')) {
    // An interrupted setup can leave an unregistered trigger. Remove only this handler.
    stopSandboxClaude02Window(String(event.triggerUid));
    return;
  }
  var deadline = Number(props.getProperty('CLAUDE02_DEADLINE_MS'));
  if (!deadline || Date.now() >= deadline) {
    stopSandboxClaude02Window(String(event.triggerUid));
    return;
  }
  var sheet = sandboxClaude02TaskSheet(props);
  if (sandboxClaude02Status(sheet) !== 'DONE') runDispatcherCycle();
  if (sandboxClaude02Status(sheet) === 'DONE') stopSandboxClaude02Window(String(event.triggerUid));
}

function stopSandboxClaude02Window(eventId) {
  var props = PropertiesService.getScriptProperties();
  sandboxClaude02TaskSheet(props);
  var id = typeof eventId === 'string' ? eventId : props.getProperty('CLAUDE02_TRIGGER_ID');
  if (!id) return;
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getUniqueId() === id && trigger.getHandlerFunction() === 'runSandboxClaude02Tick') {
      ScriptApp.deleteTrigger(trigger);
    }
  });
  if (props.getProperty('CLAUDE02_TRIGGER_ID') === id) {
    props.deleteProperty('CLAUDE02_TRIGGER_ID');
    props.deleteProperty('CLAUDE02_DEADLINE_MS');
  }
}

function sandboxClaude02TaskSheet(props) {
  var sandbox = '1vOjfTPblpuYQ55PseuQ_n1Qusq03EHvno_1XUOmtn1M';
  if (props.getProperty('OS_ORQUESTACION_ID') !== sandbox ||
      props.getProperty('INBOX_CLAUDE_ID') !== '1Fh_yllBR1rlGcuWI4-HzDYJ8VatRedfjomVLOIZmpCs') {
    throw new Error('Unexpected sandbox configuration.');
  }
  return SpreadsheetApp.openById(sandbox).getSheetByName('COLA_TAREAS');
}

function sandboxClaude02Status(sheet) {
  var matches = sheet.getDataRange().getValues().slice(1).filter(function (row) {
    return row[0] === 'AAOS-CLAUDE-02';
  });
  if (matches.length !== 1) throw new Error('Expected one sandbox trial task.');
  return matches[0][9];
}
