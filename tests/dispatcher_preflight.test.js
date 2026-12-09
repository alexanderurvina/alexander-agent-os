const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const code = fs.readFileSync(path.join(__dirname, '../apps_script/Code.gs'), 'utf8');

function dispatcherWithTabs(tabs) {
  const events = [];
  const context = vm.createContext({
    PropertiesService: { getScriptProperties: () => ({
      getProperty: key => key === 'OS_ORQUESTACION_ID' ? 'sandbox' : null,
    }) },
    OS_SECURITY: { isSystemPaused: () => false },
    LockService: { getScriptLock: () => ({
      tryLock: () => true,
      releaseLock: () => events.push('release'),
    }) },
    SpreadsheetApp: { openById: () => ({
      getSheetByName: name => tabs.includes(name) ? { getLastRow: () => 1 } : null,
    }) },
  });
  vm.runInContext(code, context);
  context.getDailyRuntimeState = () => ({ usedMs: 0 });
  context.ingestInboxIfConfigured = () => events.push('ingest');
  context.updateHeartbeat = () => events.push('heartbeat');
  return { run: context.runDispatcherCycle, events };
}

for (const tab of ['COLA_ESCRITURA', 'REGISTRO_EJECUCIONES']) {
  test(`dispatcher requires both tabs when only ${tab} exists`, () => {
    const { run, events } = dispatcherWithTabs([tab]);
    assert.throws(run, /CONFIGURATION_ERROR/);
    assert.deepEqual(events, ['release']);
  });
}

test('configured empty queue still reports a heartbeat', () => {
  const { run, events } = dispatcherWithTabs(['COLA_ESCRITURA', 'REGISTRO_EJECUCIONES']);
  run();
  assert.deepEqual(events, ['ingest', 'ingest', 'heartbeat', 'release']);
});
function runQueueRow(failingColumn, failAudit) {
  const cells = new Map();
  const audit = [];
  let mutations = 0;
  const context = vm.createContext({
    OS_SECURITY: {
      computePayloadHash: () => 'hash',
      validateRequest: () => ({ ok: true, payload: {}, requiresApproval: false }),
    },
    OS_EXECUTOR: { executeOperation: () => {
      mutations++;
      return { fileId: 'dummy' };
    } },
    SpreadsheetApp: { flush() {} },
  });
  vm.runInContext(code, context);
  context.appendAuditLog = (...args) => {
    if (failAudit) throw new Error('Audit unavailable');
    audit.push(args[4]);
  };
  const sheet = { getRange: (_row, column) => ({
    setNumberFormat() { return this; },
    setValue(value) {
      if (column === failingColumn) throw new Error('Result write unavailable');
      cells.set(column, value);
    },
  }) };
  const row = Array(19).fill('');
  const columns = context.COL;
  row[columns.PAYLOAD_SHA256] = 'hash';
  row[columns.IDEMPOTENCY_KEY] = 'test-request';
  const seen = {};
  const process = () => context.processQueueRow({}, {}, sheet, 2, row, seen);
  if (failAudit) assert.throws(process, /Audit unavailable/);
  else process();
  return { mutations, audit, state: cells.get(columns.EXECUTION_STATUS + 1), seen };
}

test('a result write failure after a mutation requires reconciliation', () => {
  const result = runQueueRow(18, false);
  assert.equal(result.mutations, 1);
  assert.equal(result.state, 'RECONCILIATION_REQUIRED');
  assert.deepEqual(result.audit, ['RECONCILIATION_REQUIRED']);
});

test('an audit failure preserves the completed operation and its idempotency result', () => {
  const result = runQueueRow(null, true);
  assert.equal(result.mutations, 1);
  assert.equal(result.state, 'COMPLETED');
  assert.deepEqual(JSON.parse(result.seen['test-request']), { fileId: 'dummy' });
});
