const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const source = readFileSync('sandbox_tools/Gpt02Window.gs', 'utf8');
function fixture() {
  const config = {
    SYSTEM_PAUSED: 'FALSE',
    OS_ORQUESTACION_ID: '1vOjfTPblpuYQ55PseuQ_n1Qusq03EHvno_1XUOmtn1M',
    INBOX_CHATGPT_ID: '1r8gkUGoOKOryQ4wTA9Da66z_U7ritLEEyzF3i6bbPKo',
    INBOX_CLAUDE_ID: '1Fh_yllBR1rlGcuWI4-HzDYJ8VatRedfjomVLOIZmpCs',
    ALLOWED_TARGET_IDS: '["18UEYcEDoJOtEQ69MgzHIJeTys4G9zMZvP4Ey3e_cYPM"]',
  };
  const state = { status: 'PENDING', runs: 0, triggers: [] };
  const sheet = { getDataRange: () => ({ getValues: () => [[], [
    'AAOS-GPT-02', ...Array(8).fill(''), state.status,
  ]] }) };
  const context = vm.createContext({
    console: { log() {} },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: name => config[name],
      setProperties: values => Object.assign(config, values),
      deleteProperty: name => delete config[name],
    }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: () => sheet }) },
    ScriptApp: {
      getProjectTriggers: () => state.triggers,
      newTrigger: handler => ({ timeBased: () => ({ everyMinutes: minutes => {
        assert.equal(minutes, 10);
        return { create() {
          const trigger = { getUniqueId: () => 'id', getHandlerFunction: () => handler };
          state.triggers.push(trigger);
          return trigger;
        } };
      } }) }),
      deleteTrigger: trigger => { state.triggers = state.triggers.filter(item => item !== trigger); },
    },
    runDispatcherCycle: () => { state.runs++; state.status = 'DONE'; },
  });
  vm.runInContext(source, context);
  return { config, state, context, tick: () => context.runSandboxGpt02Tick({ triggerUid: 'id' }) };
}
test('one scheduled tick dispatches, closes and removes its only trigger', () => {
  const f = fixture();
  f.context.startSandboxGpt02Window();
  assert.throws(() => f.context.startSandboxGpt02Window(), /already exists/);
  assert.throws(() => f.context.runSandboxGpt02Tick(), /Manual execution/);
  f.tick();
  assert.equal(f.state.runs, 1);
  assert.equal(f.state.triggers.length, 0);
  assert.equal(f.config.GPT02_TRIGGER_ID, undefined);
});
test('pause blocks dispatch and expiry removes the timer', () => {
  const f = fixture();
  f.context.startSandboxGpt02Window();
  f.config.SYSTEM_PAUSED = 'TRUE';
  f.tick();
  assert.equal(f.state.runs, 0);
  f.config.GPT02_DEADLINE_MS = '1';
  f.tick();
  assert.equal(f.state.triggers.length, 0);
});
test('pause and unexpected allowlist prevent arming', () => {
  const f = fixture();
  f.config.SYSTEM_PAUSED = 'TRUE';
  assert.throws(() => f.context.startSandboxGpt02Window(), /paused/);
  f.config.SYSTEM_PAUSED = 'FALSE';
  f.config.ALLOWED_TARGET_IDS = '["unexpected"]';
  assert.throws(() => f.context.startSandboxGpt02Window(), /Unexpected/);
  assert.equal(f.state.triggers.length, 0);
});
