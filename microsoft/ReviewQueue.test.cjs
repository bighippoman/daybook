// Runs the actual Office Script against a small, in-memory Excel API mock.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, 'ReviewQueue.ts'), 'utf8');
function compile(code) {
  let ts;
  try { ts = require('typescript'); } catch {
    try { ts = require('../.lab/tooling/node_modules/typescript'); } catch {
      return require('node:module').stripTypeScriptTypes(code);
    }
  }
  const build = ts.transpileModule(code, {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.None },
    reportDiagnostics: true
  });
  assert.equal(build.diagnostics.length, 0);
  return build.outputText;
}
const main = vm.runInNewContext(compile(source) + '\nmain;');
const worksheet = 'Sample Review Queue';

class Sheet {
  constructor(rows = []) {
    this.rows = rows;
    this.writes = 0;
    this.formats = [];
  }
  getFreezePanes() { return { freezeRows() {} }; }
  getUsedRange() {
    if (!this.rows.length) return undefined;
    return this.getRangeByIndexes(0, 0, this.rows.length, Math.max(...this.rows.map(r => r.length)));
  }
  getRangeByIndexes(row, col, height, width) {
    const style = {
      getFill: () => style, getFont: () => style, setColor() {}, setBold() {},
      setColumnWidth() {}, setWrapText() {}, autofitRows() {}
    };
    return {
      getRowIndex: () => row,
      getColumnIndex: () => col,
      getRowCount: () => height,
      getColumnCount: () => width,
      getFormat: () => style,
      setNumberFormat: format => this.formats.push([row, col, height, width, format]),
      getValues: () => this.rows.slice(row, row + height).map(r => r.slice(col, col + width)),
      setValues: values => {
        this.writes++;
        assert.equal(values.length, height);
        values.forEach((line, i) => {
          assert.equal(line.length, width);
          if (!this.rows[row + i]) this.rows[row + i] = [];
          line.forEach((v, j) => { this.rows[row + i][col + j] = v; });
        });
      }
    };
  }
}
class Workbook {
  sheets = new Map();
  getWorksheet(name) { return this.sheets.get(name); }
  addWorksheet(name) {
    assert.equal(name, worksheet);
    assert.ok(!this.sheets.has(name));
    const sheet = new Sheet();
    this.sheets.set(name, sheet);
    return sheet;
  }
  queue() { return this.getWorksheet(worksheet); }
}
const base = {
  id: 'INV-8042', desk: 'ops', subject: 'Rooftop solar installation',
  route: 'Check discrepancy', owner: 'Project manager', status: 'requested',
  amountPence: 1008000, issue: 'Over order value', action: 'Confirm the variation.'
};
const packet = (...items) => JSON.stringify({ version: 1, items });
const run = (book, ...items) => JSON.parse(main(book, packet(...items)));

test('writes an intake snapshot in pence and leaves the human fields blank', () => {
  const book = new Workbook();
  const summary = run(book, { ...base, status: 'approved' });
  assert.deepEqual(summary, {
    desk: 'ops', received: 1, inserted: 1, alreadyPresent: 0,
    conflicts: 0, conflictIds: [], sheet: worksheet
  });
  const { rows, formats } = book.queue();
  assert.equal(rows[1][5], 'approved');
  assert.equal(rows[1][6], 1008000);
  assert.match(rows[1][9], /^\d{4}-\d\d-\d\dT.*Z$/);
  assert.deepEqual(rows[1].slice(10), ['', '', '', '']);
  assert.deepEqual(formats, [[1, 0, 1, 14, '@'], [1, 6, 1, 1, '0']]);
});

test('replays and changes preserve the reviewer, date, note and previous decision', () => {
  const book = new Workbook();
  assert.equal(run(book, base, base).alreadyPresent, 1);
  const sheet = book.queue();
  sheet.rows[1].splice(10, 4, 'Sample reviewer', 'Investigate', '2026-12-23', 'Waiting for evidence');
  const before = JSON.stringify(sheet.rows);
  const writes = sheet.writes;
  assert.equal(run(book, base).alreadyPresent, 1);
  const changed = run(book, { ...base, status: 'approved' });
  assert.equal(changed.conflicts, 1);
  assert.deepEqual(changed.conflictIds, ['INV-8042']);
  assert.equal(run(book, { ...base, id: base.id.toLowerCase() }).conflicts, 1);
  assert.equal(JSON.stringify(sheet.rows), before);
  assert.equal(sheet.writes, writes);
});

test('each desk has an independent ID namespace and blank amounts stay distinct from zero', () => {
  const book = new Workbook();
  run(book, base);
  run(book, { ...base, desk: 'support', amountPence: null });
  run(book, { ...base, desk: 'editorial', amountPence: 0 });
  assert.deepEqual(book.queue().rows.slice(1).map(r => r[6]), [1008000, '', 0]);
  assert.equal(run(book, { ...base, desk: 'support', amountPence: 0 }).conflicts, 1);
});

test('formula-like strings are stored as visible literals and replay cleanly', () => {
  const book = new Workbook();
  const marked = {
    ...base, subject: '\t=2+2', route: ' +1', owner: '-1', status: '@field',
    issue: '\u200B=2+2', action: "'=2+2"
  };
  run(book, marked);
  for (const i of [2, 3, 4, 5, 7, 8]) assert.match(book.queue().rows[1][i], /^\[literal\] /);
  assert.equal(run(book, marked).alreadyPresent, 1);
});

test('mixed desks and malformed packets produce no worksheet or partial writes', () => {
  const book = new Workbook();
  for (const raw of ['', 'null', '{', '{}', '{"version":2,"items":[]}', packet(),
    packet(base, { ...base, desk: 'support' }), packet(...Array(201).fill(base)),
    ...[null, { ...base, desk: 'other' }, { ...base, id: '=SUM' }, { ...base, owner: '' },
      { ...base, subject: 'x'.repeat(8001) }, { ...base, issue: false }, { ...base, action: 'bad\x00' },
      ...[-1, '1200', 23.4, 1e16, undefined].map(amountPence => ({ ...base, amountPence }))
    ].map(item => packet(base, item))
  ]) assert.throws(() => main(book, raw));
  assert.equal(book.sheets.size, 0);
});

test('a conflicting record cannot overwrite the first row in the same batch', () => {
  const book = new Workbook();
  const summary = run(book, base, { ...base, amountPence: 19 }, { ...base, id: 'INV-9000' });
  assert.equal(summary.inserted, 2);
  assert.equal(summary.conflicts, 1);
  assert.equal(book.queue().rows[1][6], base.amountPence);
});

test('rejects unrelated sheets and corrupted queues without writes', () => {
  for (const rows of [[], [['Other data']], [Array(14).fill('Other')]]) {
    const book = new Workbook();
    book.sheets.set(worksheet, new Sheet(rows));
    assert.throws(() => run(book, base));
    assert.equal(book.queue().writes, 0);
  }
  const book = new Workbook();
  const unrelated = new Sheet([['Unrelated']]);
  book.sheets.set('Other', unrelated);
  run(book, base);
  assert.equal(unrelated.writes, 0);
  const sheet = book.queue();
  sheet.rows.push(sheet.rows[1].slice());
  const writes = sheet.writes;
  assert.throws(() => run(book, base), /Duplicate key/);
  assert.equal(sheet.writes, writes);
});
