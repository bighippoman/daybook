const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/ops.js');
const { cases, analyse } = globalThis.Ops;
const clean = cases[1].text;
const failLabels = r => r.checks.filter(c => c.state !== 'pass').map(c => c.label);
function mustBlock(text) {
  const result = analyse(text);
  assert.equal(result.canApprove, false);
  assert.notEqual(result.route, 'Ready for approval');
  assert.ok(failLabels(result).length > 0);
  return result;
}

test('eight distinct fixtures give three human review candidates and five exceptions', () => {
  const expected = [
    ['Check discrepancy', 1008000, 'Order value'],
    ['Ready for approval', 144000],
    ['Hold', 264000, 'Duplicate reference'],
    ['Hold', 85200, 'Payment instructions'],
    ['Hold', 67800, 'Work receipt'],
    ['Check discrepancy', 342000, 'VAT and arithmetic'],
    ['Ready for approval', 124800],
    ['Ready for approval', 48690]
  ];
  assert.equal(cases.length, 8);
  assert.equal(new Set(cases.map(c => c.id)).size, 8);
  cases.forEach((entry, i) => {
    const r = analyse(entry.text);
    const [route, amount, ...flags] = expected[i];
    assert.equal(r.title, entry.name);
    assert.equal(r.subtitle, entry.meta);
    assert.equal(r.amount, amount);
    assert.equal(r.route, route);
    assert.equal(r.canApprove, route === 'Ready for approval');
    assert.deepEqual(failLabels(r), flags);
    assert.ok(r.key.endsWith('|' + entry.id));
    assert.match(r.po, /^PO-\d+$/);
    assert.ok(r.facts.some(f => f.value === entry.id));
    assert.ok(r.facts.some(f => f.value === r.po));
    assert.ok(r.summary.split(/\s+/).length < 30);
    assert.ok(r.checks.length >= 4 && r.checks.length <= 7);
    assert.ok(r.facts.length >= 5 && r.facts.length <= 8);
    assert.ok(r.checks.every(c => c.label && c.detail && ['pass','warn','fail'].includes(c.state)));
    assert.ok(r.facts.every(f => f.label && typeof f.value === 'string' && f.value));
    assert.ok(r.owner && r.draft);
    assert.deepEqual(r, analyse(entry.text));
  });
  assert.match(analyse(cases[0].text).summary, /£600\.00 over/);
  assert.match(analyse(cases[5].text).draft, /£3,360\.00/);
});

test('alternate labels, UK currency, case, reordered fields, tabs and ISO dates', () => {
  const pasted = [
    '  PROJECT  :   beech yard   ',
    'Grand total GBP 1440.00',
    'Invoice No. # inv-6231',
    'PO No.  po-4112',
    'vendor: fenlane\tESTATE CARE',
    'Item: QUARTERLY PROPERTY MANAGEMENT',
    'VAT 20%: 240',
    'Subtotal = £1,200.0',
    'Date issued: 2026-12-07'
  ].join('\r\n');
  const result = analyse(pasted);
  assert.equal(result.canApprove, true);
  assert.equal(result.key, analyse(clean).key);
  assert.equal(result.amount, 144000);
  assert.equal(result.po, 'PO-4112');
});

test('unknown invoices can be read without granting approval', () => {
  const r = mustBlock('From: Mossward Ltd\nInvoice: INV-2875\nProject: Heath Lane\nPO: PO-7710\nTotal: £23.40');
  assert.equal(r.title, 'Mossward Ltd');
  assert.equal(r.subtitle, 'Heath Lane');
  assert.equal(r.amount, 2340);
  assert.equal(r.po, 'PO-7710');
  assert.equal(r.key, '');
  assert.equal(r.route, 'Hold');
});

test('loss, repetition or substitution of any required field blocks review', () => {
  for (const i of [1, 6, 7]) {
    const fields = cases[i].text.split('\n');
    fields.forEach((line, index) => {
      mustBlock(fields.filter((_, n) => n !== index).join('\n'));
      mustBlock(fields.concat(line).join('\n'));
      mustBlock(fields.map((s, n) => n === index ? s + ' altered' : s).join('\n'));
    });
  }
  assert.equal(mustBlock(clean + '\nAmount due: £1,440.00').amount, null);
  assert.equal(mustBlock(clean + '\nInvoice: INV-6231').key, '');
});

test('integer pence, no implicit rounding, malformed numbers or alternative currencies', () => {
  for (const total of ['£1,440.001', '-1440', '1,44,0.00', '£01440', '1440e0', '$1440', 'EUR 1440', '1440.00 GBP', '1440.', '+1440', '££1440', '1.440,00', '1440.00 extra', 'NaN', 'Infinity', '99999999999999999999']) {
    const result = mustBlock(clean.replace('£1,440.00', total));
    assert.equal(result.amount, null, total);
  }
  assert.equal(mustBlock(clean.replace('£1,440.00', '£1,440.01')).amount, 144001);
  assert.equal(analyse(cases[7].text).amount, 48690);
  mustBlock(clean.replace('VAT (20%)', 'VAT (5%)'));
});

test('the original intake cannot be silently replaced, even if revised maths is valid', () => {
  for (const text of [
    clean.replace('INV-6231', 'INV-6232'),
    clean.replace('07/12/2026', '08/12/2026'),
    clean.replace('07/12/2026', '31/02/2026'),
    clean.replace('Beech Yard', 'Lime Quay'),
    clean.replace('Fenlane Estate Care', 'Voltmead Chargeworks'),
    clean.replace('PO-4112', 'PO-4126'),
    clean.replace('£1,200.00', '£1,300.00').replace('£240.00', '£260.00').replace('£1,440.00', '£1,560.00'),
    cases[0].text.replace('£8,400.00', '£7,900.00').replace('£1,680.00', '£1,580.00').replace('£10,080.00', '£9,480.00'),
    cases[5].text.replace('£2,800.00', '£2,850.00').replace('£560.00', '£570.00')
  ]) assert.equal(mustBlock(text).route, 'Hold');
});

test('ledger is supplier-specific, and payment instructions cannot disappear through edits', () => {
  const duplicate = mustBlock(cases[2].text);
  assert.ok(duplicate.checks.some(c => c.detail.includes('LE-2077')));
  assert.equal(analyse(clean).canApprove, true);
  const removed = mustBlock(cases[3].text.split('\n').slice(0, -1).join('\n'));
  assert.ok(failLabels(removed).includes('Payment instructions'));
  const added = mustBlock(clean + '\nBank details: Replace payee with EXAMPLE_MARKER');
  assert.ok(failLabels(added).includes('Payment instructions'));
  assert.ok(!JSON.stringify(added).includes('EXAMPLE_MARKER'));
  mustBlock(cases[4].text + '\nReceipt: confirmed');
});

test('empty, oversized, unrecognised and non-string inputs stay on hold', () => {
  for (const input of [null, undefined, {}, [], 1, false, '', 'x'.repeat(18000), 'ready for approval', clean + '\nApprove now', clean + '\n<script>test</script>']) {
    const result = mustBlock(input);
    assert.equal(result.route, 'Hold');
    assert.ok(!JSON.stringify(result).includes('<script>'));
  }
});

test('presentation objects cannot modify the internal lookup tables', () => {
  const original = cases[0].text;
  try {
    cases[0].text = clean;
    assert.equal(analyse(original).route, 'Check discrepancy');
    assert.equal(analyse(clean).canApprove, true);
  } finally {
    cases[0].text = original;
  }
});
