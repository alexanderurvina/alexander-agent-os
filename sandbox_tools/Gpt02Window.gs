/** Install only for the single authorized sandbox trial, never in production. */
function startSandboxGpt02Window() {
  var props = PropertiesService.getScriptProperties();
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (props.getProperty('SYSTEM_PAUSED') !== 'FALSE') throw new Error('Sandbox is paused.');
    var sheet = sandboxGpt02TaskSheet(props);
    if (sandboxGpt02Status(sheet) !== 'PENDING') throw new Error('Trial is not pending.');
    if (ScriptApp.getProjectTriggers().length) throw new Error('A project trigger already exists.');
    var deadline = Date.now() + 45 * 60 * 1000;
    var trigger = ScriptApp.newTrigger('runSandboxGpt02Tick').timeBased().everyMinutes(10).create();
    try {
      props.setProperties({
        GPT02_TRIGGER_ID: trigger.getUniqueId(),
        GPT02_DEADLINE_MS: String(deadline)
      });
    } catch (error) {
      ScriptApp.deleteTrigger(trigger);
      throw error;
    }
    console.log('SANDBOX_GPT02_ARMED ' + trigger.getUniqueId() + ' ' + new Date(deadline).toISOString());
  } finally {
    lock.releaseLock();
  }
}

function runSandboxGpt02Tick(event) {
  var props = PropertiesService.getScriptProperties();
  if (!event || !event.triggerUid) throw new Error('Manual execution is disabled for this handler.');
  if (String(event.triggerUid) !== props.getProperty('GPT02_TRIGGER_ID')) {
    // An interrupted setup can leave an unregistered trigger. Remove only this handler.
    stopSandboxGpt02Window(String(event.triggerUid));
    return;
  }
  var deadline = Number(props.getProperty('GPT02_DEADLINE_MS'));
  if (!deadline || Date.now() >= deadline) {
    stopSandboxGpt02Window(String(event.triggerUid));
    return;
  }
  var sheet = sandboxGpt02TaskSheet(props);
  if (sandboxGpt02Status(sheet) === 'PENDING' && props.getProperty('SYSTEM_PAUSED') === 'FALSE') runDispatcherCycle();
  if (sandboxGpt02Status(sheet) === 'DONE') stopSandboxGpt02Window(String(event.triggerUid));
}

function stopSandboxGpt02Window(eventId) {
  var props = PropertiesService.getScriptProperties();
  var id = typeof eventId === 'string' ? eventId : props.getProperty('GPT02_TRIGGER_ID');
  if (!id) return;
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getUniqueId() === id && trigger.getHandlerFunction() === 'runSandboxGpt02Tick') {
      ScriptApp.deleteTrigger(trigger);
    }
  });
  if (props.getProperty('GPT02_TRIGGER_ID') === id) {
    props.deleteProperty('GPT02_TRIGGER_ID');
    props.deleteProperty('GPT02_DEADLINE_MS');
  }
}

function sandboxGpt02TaskSheet(props) {
  var sandbox = '1vOjfTPblpuYQ55PseuQ_n1Qusq03EHvno_1XUOmtn1M';
  if (props.getProperty('OS_ORQUESTACION_ID') !== sandbox ||
      props.getProperty('INBOX_CHATGPT_ID') !== '1r8gkUGoOKOryQ4wTA9Da66z_U7ritLEEyzF3i6bbPKo' ||
      JSON.stringify(JSON.parse(props.getProperty('ALLOWED_TARGET_IDS') || '[]')) !==
        JSON.stringify(['18UEYcEDoJOtEQ69MgzHIJeTys4G9zMZvP4Ey3e_cYPM']) ||
      props.getProperty('INBOX_CLAUDE_ID') !== '1Fh_yllBR1rlGcuWI4-HzDYJ8VatRedfjomVLOIZmpCs') {
    throw new Error('Unexpected sandbox configuration.');
  }
  return SpreadsheetApp.openById(sandbox).getSheetByName('COLA_TAREAS');
}

function sandboxGpt02Status(sheet) {
  var matches = sheet.getDataRange().getValues().slice(1).filter(function (row) {
    return row[0] === 'AAOS-GPT-02';
  });
  if (matches.length !== 1) throw new Error('Expected one sandbox trial task.');
  return matches[0][9];
}
