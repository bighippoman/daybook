const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const js = fs.readFileSync(path.join(__dirname, '../src/editorial.js'), 'utf8');
const context = {};
vm.runInNewContext(js, context);
const {cases, analyse, training} = context.Editorial;
const byId = id => cases.find(c => c.id === id);
const finding = (result, label) => result.checks.find(c => c.label === label);
const reference = f => f.text.split('[Draft]')[0];
const withDraft = (f, draft) => analyse(reference(f) + '[Draft]\n' + draft);
const clean = byId('latchgrove');

test('runs without browser, node, network or project dependencies', () => {
  assert.deepEqual(Object.keys(context), ['Editorial']);
  assert.ok(cases.length >= 5 && cases.length <= 7);
  assert.equal(new Set(cases.map(c => c.id)).size, cases.length);
  for (const f of cases) {
    const result = analyse(f.text);
    assert.ok(result.facts.length >= 3 && result.facts.length <= 6);
    assert.ok(result.checks.length >= 4 && result.checks.length <= 7);
    for (const {label, value} of result.facts) {
      assert.ok(label && value && typeof value === 'string');
    }
    for (const {label, detail, state} of result.checks) {
      assert.ok(label && detail && ['pass','warn','fail'].includes(state));
    }
    assert.ok(result.summary.split(/\s+/).length < 30);
    assert.ok(['Hold', 'Check facts', 'Ready for review'].includes(result.route));
    assert.equal(result.canApprove, result.route === 'Ready for review');
    assert.ok(result.source.includes(f.name) && result.article.includes('Source: https://'));
    assert.match(result.draft, /Source: https:\/\/[a-z]+\.example\//);
    assert.equal(JSON.stringify(analyse(f.text)), JSON.stringify(result));
  }
});

test('first case isolates the unsupported number and the new words in the quote', () => {
  const r = analyse(cases[0].text);
  assert.equal(r.route, 'Hold');
  const numbers = finding(r, 'Figures and dates');
  assert.match(numbers.detail, /18.*16/);
  assert.doesNotMatch(numbers.detail, /12/);
  assert.equal(finding(r, 'Quotation').state, 'fail');
  assert.match(finding(r, 'Quotation').detail, /Tickets will cost less/);
  assert.doesNotMatch(r.draft, /18|Tickets will cost less/);
  assert.match(r.draft, /12 to 16/);
});

test('clean articles, CRLF and harmless surrounding whitespace pass', () => {
  for (const f of cases.filter(c => ['tarnwick', 'latchgrove'].includes(c.id))) {
    const r = analyse('  ' + f.text.replace(/\n/g, '\r\n') + '\n');
    assert.equal(r.route, 'Ready for review');
    assert.ok(r.checks.every(c => c.state === 'pass'));
  }
});

test('the draft is extractive and source-only notes never approve themselves', () => {
  for (const f of cases) {
    const initial = analyse(reference(f));
    assert.equal(initial.canApprove, false);
    assert.equal(initial.article, '');
    assert.equal(initial.draft, analyse(f.text).draft);
    assert.equal(withDraft(f, initial.draft).canApprove, true);
    for (const line of initial.source.split('\n').filter(v => v.startsWith('Fact: ')))
      assert.ok(initial.draft.includes(line.slice(6)));
    assert.equal(analyse(reference(f) + '[Draft]\n').canApprove, false);
  }
});

test('an unsupported nonnumeric claim and swapped counts each require a review', () => {
  const solar = analyse(byId('fallowpeak').text);
  assert.equal(solar.route, 'Check facts');
  assert.match(finding(solar, 'Article text').detail, /electricity bills/);
  assert.doesNotMatch(solar.draft, /electricity bills/);
  const backups = analyse(byId('pineorbit').text);
  assert.equal(finding(backups, 'Figures and dates').state, 'warn');
  assert.match(backups.draft, /25 users/);
  assert.match(backups.draft, /30 days/);
});

test('a changed byline and substituted source link are independent failures', () => {
  const r = analyse(byId('hazelquilt').text);
  assert.equal(finding(r, 'Byline').state, 'fail');
  assert.equal(finding(r, 'Source link').state, 'fail');
  assert.match(r.draft, /hazelquilt\.example/);
  assert.doesNotMatch(r.draft, /Retail partners|coupons/);
});

test('edited inputs are re-evaluated without relying on case IDs or expected routes', () => {
  const draft = analyse(clean.text).draft;
  for (const change of [draft.replace('Dev Lane', 'Another speaker'),
    draft.replace('adds time limits', 'abolishes time limits'),
    draft.replace('can now', 'cannot'), draft + '\nSource: https://other.example',
    draft.replace('Byline:', 'Reporter:'), draft + '\nA new investor will take control.',
    draft + '\n' + draft.split('\n')[3]]) {
    assert.equal(withDraft(clean, change).canApprove, false);
  }
  const changed = clean.text.replaceAll('Latchgrove Software', 'Applepond Software');
  assert.match(analyse(changed).draft, /Applepond Software/);
  assert.equal(analyse(changed).canApprove, true);
});

test('unusable or ambiguous source packs fail closed without generating a draft', () => {
  for (const t of ['', null, 'just a draft', clean.text.replace('[Source]', ''),
    clean.text.replace('Speaker:', 'Notes:'), clean.text.replace('.example', '.example.org'),
    clean.text.replace('https://', 'http://'), clean.text.replace('Fact:', 'Fact: <script>'),
    clean.text.replace('Link:', 'Company: Extra\nLink:'), clean.text + '\n[Draft]']) {
    const r = analyse(t);
    assert.equal(r.route, 'Hold');
    assert.equal(r.canApprove, false);
    assert.equal(r.draft, '');
  }
});

test('desk training uses independent examples across all fixture sectors', () => {
  const rows = Object.values(training).flat();
  assert.deepEqual(new Set(cases.map(f => f.meta)), new Set(Object.keys(training)));
  assert.equal(new Set(rows).size, 50);
  for (const row of rows) assert.ok(!cases.some(f => f.text.includes(row)));
});

test('source-only product names in quotation marks survive rechecking with or without a speaker', () => {
  for (const f of [clean, byId('tarnwick')]) {
    for (const name of ['"Breeze"', '“Breeze”', '«Breeze»']) {
      const source = reference(f) + 'Fact: Sales of ' + name + ' begin in July.\n';
      const suggestion = analyse(source);
      assert.equal(suggestion.route, 'Check facts');
      const recheck = article => analyse('[Source]\n' + suggestion.source + '\n\n[Draft]\n' + article);
      const ready = recheck(suggestion.draft);
      assert.equal(ready.canApprove, true);
      assert.equal(finding(ready, 'Quotation').state, 'pass');
      assert.equal(finding(ready, 'Article text').state, 'pass');
      assert.equal(recheck(suggestion.draft.replace('Breeze', 'Storm')).canApprove, false);
      if (f === clean) {
        const changed = recheck(suggestion.draft.replace('Dev Lane', 'Another speaker'));
        assert.equal(finding(changed, 'Quotation').state, 'fail');
      }
    }
  }
});

test('repeated source statements stop generation before the recheck loop', () => {
  const source = reference(clean);
  const fact = source.split('\n').find(line => line.startsWith('Fact: '));
  const spoken = analyse(source).draft.split('\n').find(line => line.includes(' said, “'));
  for (const duplicate of [fact, fact.replaceAll(' ', '   '), 'Fact: ' + spoken]) {
    const r = analyse(source + duplicate + '\n[Draft]\n');
    assert.equal(r.route, 'Hold');
    assert.equal(r.canApprove, false);
    assert.equal(r.draft, '');
    assert.match(finding(r, 'Source pack').detail, /repeated|duplicate/);
  }
});
