const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const code = fs.readFileSync(path.join(__dirname, '../apps_script/Code.gs'), 'utf8');
const expected = ['task-1', 'Claude', 'APPEND_ROWS', 'target', '{"rows":[["demo"]]}', 'test', 'stable-1', '', 'NEW'];

function sheet(rows) {
  return {
    rows,
    getLastRow: () => rows.length,
    getDataRange: () => ({ getValues: () => rows.map(row => row.slice()) }),
    appendRow: row => rows.push(Array.from(row)),
    getRange: (row, column) => ({
      setNumberFormat() { return this; },
      setValue(value) { rows[row - 1][column - 1] = value; },
      getValue() { return rows[row - 1][column - 1]; },
    }),
  };
}

function fixture() {
  const inbox = sheet([[], expected.slice()]);
  const queue = sheet([[]]);
  const audit = sheet([[]]);
  const task = ['task-1', '', 'Codex', 'Claude', '', JSON.stringify({
    acceptance: 'VERIFIED_APPEND', spreadsheet_id: 'inbox', values: [expected],
  }), '', '', 'NOT_REQUIRED', 'PENDING'];
  const tasks = sheet([[], task]);
  const ss = { getSheetByName: name => ({
    COLA_ESCRITURA: queue, COLA_TAREAS: tasks, REGISTRO_EJECUCIONES: audit,
  })[name] };
  const props = { getProperty: key => ({ INBOX_CLAUDE_ID: 'inbox', OS_ORQUESTACION_ID: 'orch' })[key] };
  const ctx = vm.createContext({
    SpreadsheetApp: { openById: id => id === 'inbox' ? { getSheetByName: () => inbox } : ss, flush() {} },
    OS_SECURITY: { computePayloadHash: (op, target, body) => op + target + body, sanitizeMatrix: v => v, isSystemPaused: () => false },
    PropertiesService: { getScriptProperties: () => props },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
  });
  vm.runInContext(code, ctx);
  ctx.getDailyRuntimeState = () => ({ usedMs: 0 });
  ctx.verifyAuditLogChain = () => ({ ok: true });
  const ingest = () => ctx.ingestInboxIfConfigured(props, ss, 'INBOX_CLAUDE_ID', 'CH_CLAUDE');
  const sync = () => ctx.updateTaskOutcomes(props, ss, queue);
  return { ctx, inbox, queue, audit, task, ingest, sync };
}

test('a crash between queue append and inbox acknowledgement does not insert twice', () => {
  const f = fixture();
  f.ingest();
  f.inbox.rows[1][8] = 'NEW';
  f.ingest();
  assert.equal(f.queue.rows.length, 2);
  assert.equal(f.inbox.rows[1][8], 'INGESTED');
  f.inbox.rows[1][4] = '{}';
  f.inbox.rows[1][8] = 'NEW';
  f.ingest();
  assert.equal(f.queue.rows.length, 2);
  assert.equal(f.inbox.rows[1][8], 'REQUEST_ID_CONFLICT');
});

test('a request with no stable key is recorded as invalid before ingestion', () => {
  const f = fixture();
  f.inbox.rows[1][6] = '';
  f.ingest();
  assert.equal(f.queue.rows.length, 1);
  assert.equal(f.inbox.rows[1][8], 'INVALID_REQUEST_ID_OR_KEY');
});

test('completion requires matching audit evidence and resolved QA', () => {
  const f = fixture();
  f.ingest();
  const row = f.queue.rows[1];
  row[13] = 'COMPLETED';
  row[17] = '{"appendedRows":1}';
  f.sync();
  assert.equal(f.task[9], 'PENDING');
  f.audit.appendRow(['audit-1', '', '', 'task-1', 'CH_CLAUDE', 'APPEND_ROWS', 'SUCCESS', 0, 'VERIFIED', row[17]]);
  f.task[8] = 'PENDING';
  f.sync();
  assert.equal(f.task[9], 'PENDING');
  assert.equal(JSON.parse(f.task[7]).audit_id, 'audit-1');
  f.task[8] = 'PASSED';
  f.ctx.verifyAuditLogChain = () => ({ ok: false });
  f.sync();
  assert.equal(f.task[9], 'PENDING');
  f.ctx.verifyAuditLogChain = () => ({ ok: true });
  f.sync();
  assert.equal(f.task[9], 'DONE');
});

test('failure is published in RESULT without closing the task', () => {
  const f = fixture();
  f.ingest();
  f.queue.rows[1][13] = 'RECONCILIATION_REQUIRED';
  f.queue.rows[1][16] = 'uncertain outcome';
  f.sync();
  assert.equal(f.task[9], 'PENDING');
  assert.equal(JSON.parse(f.task[7]).error, 'uncertain outcome');
});

test('pause and lock prevent ingestion and execution', () => {
  const f = fixture();
  f.ctx.OS_SECURITY.isSystemPaused = () => true;
  f.ctx.runDispatcherCycle();
  assert.equal(f.queue.rows.length, 1);
  f.ctx.OS_SECURITY.isSystemPaused = () => false;
  f.ctx.LockService.getScriptLock = () => ({ tryLock: () => false });
  f.ctx.runDispatcherCycle();
  assert.equal(f.queue.rows.length, 1);
});

test('an unresolved earlier operation fences a pending row with the same key', () => {
  const f = fixture();
  f.ingest();
  const initial = f.queue.rows[1];
  initial[13] = 'RECONCILIATION_REQUIRED';
  const retry = initial.slice();
  retry[0] = 'retry';
  retry[13] = 'PENDING';
  f.queue.appendRow(retry);
  f.ctx.processQueueRow = () => assert.fail('duplicate operation ran');
  f.ctx.updateHeartbeat = () => {};
  f.ctx.runDispatcherCycle();
  assert.equal(f.queue.rows[2][13], 'PENDING');
});

test('a reserved blank inbox row remains blank when a later row is processed', () => {
  const f = fixture();
  f.inbox.rows.splice(1, 0, Array(9).fill(''));
  f.ingest();
  assert.equal(f.inbox.rows[1][8], '');
  assert.equal(f.inbox.rows[2][8], 'INGESTED');
});
