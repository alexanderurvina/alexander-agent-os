const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function sandbox(operation, failure) {
  const saved = new Map();
  const files = [];
  const iterator = entries => ({ hasNext: () => entries.length > 0, next: () => entries.shift() });
  const properties = {
    getProperty: key => saved.get(key),
    setProperty(key, value) {
      if (failure === 'journal' && JSON.parse(value).fileId) throw Error('journal unavailable');
      saved.set(key, value);
    },
  };
  const create = name => {
    const id = String(files.length + 1);
    const file = {
      name, id, parent: 'root', description: '',
      getId: () => id, getUrl: () => 'test/' + id,
      isTrashed: () => false,
      getName() { return this.name; },
      setName(value) { this.name = value; },
      getDescription() { return this.description; },
      setDescription(value) { this.description = value; },
      getParents() { return iterator([{ getId: () => this.parent }]); },
      moveTo(parent) {
        if (failure === 'move') throw Error('move failed');
        this.parent = parent;
      },
    };
    files.push(file);
    return file;
  };
  const doc = id => ({
    getId: () => id, getUrl: () => 'test/' + id,
    getBody: () => ({ setText() {}, getText: () => 'dummy' }),
    saveAndClose() {},
  });
  const sheet = id => ({
    getId: () => id, getUrl: () => 'test/' + id,
    getSheets: () => [{ setName() {}, getRange: () => ({
      setNumberFormat() { return this; }, setValues() {},
    }) }],
  });
  const ctx = vm.createContext({
    PropertiesService: { getScriptProperties: () => properties },
    DriveApp: {
      getFolderById: id => id,
      getFileById: id => files.find(file => file.id === id),
      getFilesByName: name => iterator(files.filter(file => file.name === name)),
    },
    DocumentApp: { create: name => doc(create(name).id), openById: doc },
    SpreadsheetApp: { create: name => sheet(create(name).id), flush() {} },
    OS_SECURITY: {
      sha256Hex: text => crypto.createHash('sha256').update(text).digest('hex'),
      sanitizeMatrix: matrix => matrix,
    },
  });
  for (const name of ['Reconcile.gs', 'Executor.gs', 'Code.gs']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../apps_script', name), 'utf8'), ctx);
  }
  const req = { operation, idempotency_key: 'stable-key', request_id: 'req', payload_sha256: 'hash' };
  const payload = { title: 'Sandbox test', parentFolderId: 'sandbox', content: 'dummy', tabName: 'Data', headers: ['ID'] };
  return { files, ctx, req, payload };
}

for (const operation of ['CREATE_DOC', 'CREATE_SHEET']) {
  for (const failure of ['move', 'journal']) {
    test(operation + ' locates the original after ' + failure + ' failure and fences retries', () => {
      const { files, ctx, req, payload } = sandbox(operation, failure);
      assert.throws(() => ctx.OS_EXECUTOR.executeOperation(req, payload));
      assert.equal(files[0].parent, 'root');
      const recovery = ctx.OS_RECONCILE.reconcileInterruptedRequest(req, payload);
      assert.equal(recovery.state, 'RECONCILIATION_REQUIRED');
      assert.equal(JSON.parse(recovery.resultJson).fileId, files[0].id);
      assert.throws(() => ctx.OS_EXECUTOR.executeOperation(req, payload), /reservada/);
      assert.equal(files.length, 1);
    });
  }
}

test('expired lease recovers a finalized file before queue result was persisted', () => {
  const { files, ctx, req, payload } = sandbox('CREATE_DOC');
  const result = ctx.OS_EXECUTOR.executeOperation(req, payload);
  const columns = ctx.COL;
  const row = Array(19).fill('');
  row[columns.REQUEST_ID] = req.request_id;
  row[columns.OPERATION] = req.operation;
  row[columns.IDEMPOTENCY_KEY] = req.idempotency_key;
  row[columns.PAYLOAD_SHA256] = req.payload_sha256;
  row[columns.PAYLOAD_JSON] = JSON.stringify(payload);
  row[columns.EXECUTION_STATUS] = 'RUNNING';
  row[columns.LEASE_UNTIL] = '2000-01-01T00:00:00Z';
  const cells = new Map();
  const target = { getRange: (_row, column) => ({
    setValue(value) { cells.set(column, value); }, setNumberFormat() { return this; },
  }) };
  ctx.appendAuditLog = () => {};
  ctx.handleExpiredLease({}, target, 2, row);
  assert.equal(cells.get(columns.EXECUTION_STATUS + 1), 'COMPLETED');
  assert.equal(JSON.parse(cells.get(columns.RESULT_JSON + 1)).fileId, result.fileId);
  assert.equal(files.length, 1);
});
