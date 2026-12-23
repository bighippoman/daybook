(function () {
  'use strict';

  // Synthetic, read-only fixtures. All monetary values in these records are pence.
  const suppliers = {
    solar: 'Ellowick Solar Works',
    estate: 'Fenlane Estate Care',
    ev: 'Voltmead Chargeworks',
    heat: 'Holmwick Thermal Services',
    civil: 'Pinewold Civils'
  };
  const orders = new Map([
    ['PO-4108', { vendor: 'solar', project: 'Alder Court', item: 'Rooftop solar installation', gross: 948000 }],
    ['PO-4112', { vendor: 'estate', project: 'Beech Yard', item: 'Quarterly property management', gross: 144000 }],
    ['PO-4093', { vendor: 'ev', project: 'Fern Mews', item: 'EV charger commissioning', gross: 264000 }],
    ['PO-4119', { vendor: 'heat', project: 'Rowan Square', item: 'Heat pump servicing', gross: 85200 }],
    ['PO-4126', { vendor: 'estate', project: 'Lime Quay', item: 'Communal lighting repairs', gross: 67800 }],
    ['PO-4129', { vendor: 'civil', project: 'Fern Mews', item: 'Cable trench reinstatement', gross: 342000 }],
    ['PO-4131', { vendor: 'ev', project: 'Willow Walk', item: 'EV charging point repairs', gross: 124800 }],
    ['PO-4134', { vendor: 'solar', project: 'Cedar Gate', item: 'Solar inverter inspection', gross: 48690 }]
  ]);
  const receipts = new Map([
    ['PO-4108', 'GR-811'], ['PO-4112', 'GR-814'], ['PO-4093', 'GR-791'],
    ['PO-4119', 'GR-817'], ['PO-4129', 'GR-822'], ['PO-4131', 'GR-825'], ['PO-4134', 'GR-829']
  ]);
  // A prior entry for a different vendor may legitimately share a reference.
  const ledger = new Map([
    ['ev|INV-1907', 'LE-2077'], ['heat|INV-6231', 'LE-2091']
  ]);

  // Intake snapshot, separate from the editable text. No real supplier or bank data.
  // A replacement invoice must be re-registered, not repaired in the text box.
  const intake = new Map([
    ['PO-4108', { ref: 'INV-8042', date: '2026-12-04', net: 840000, vat: 168000, total: 1008000 }],
    ['PO-4112', { ref: 'INV-6231', date: '2026-12-07', net: 120000, vat: 24000, total: 144000 }],
    ['PO-4093', { ref: 'INV-1907', date: '2026-12-01', net: 220000, vat: 44000, total: 264000 }],
    ['PO-4119', { ref: 'INV-3560', date: '2026-12-09', net: 71000, vat: 14200, total: 85200,
      change: 'Please use our new bank details for this invoice.' }],
    ['PO-4126', { ref: 'INV-6257', date: '2026-12-10', net: 56500, vat: 11300, total: 67800 }],
    ['PO-4129', { ref: 'INV-9306', date: '2026-12-11', net: 280000, vat: 56000, total: 342000 }],
    ['PO-4131', { ref: 'INV-1924', date: '2026-12-14', net: 104000, vat: 20800, total: 124800 }],
    ['PO-4134', { ref: 'INV-8067', date: '2026-12-16', net: 40575, vat: 8115, total: 48690 }]
  ]);
  const normalise = s => s.trim().replace(/[ \t]+/g, ' ').toLowerCase();
  const vendorIndex = new Map(Object.entries(suppliers).map(([id, name]) => [normalise(name), id]));
  const currency = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
  const pounds = pence => pence === null ? 'Unconfirmed' : currency.format(pence / 100);
  const displayDay = iso => iso ? iso.split('-').reverse().join('/') : 'Unconfirmed';

  const cases = Array.from(intake, ([po, bill]) => {
    const order = orders.get(po);
    const name = suppliers[order.vendor];
    const lines = [
      'Supplier: ' + name,
      'Invoice: ' + bill.ref,
      'Invoice date: ' + displayDay(bill.date),
      'Purchase order: ' + po,
      'Project: ' + order.project,
      'Description: ' + order.item,
      'Net: ' + pounds(bill.net),
      'VAT (20%): ' + pounds(bill.vat),
      'Total due: ' + pounds(bill.total)
    ];
    if (bill.change) lines.push('Payment instruction: ' + bill.change);
    return { id: bill.ref, name, subject: order.item, meta: order.project, text: lines.join('\n') };
  });

  // Accept conventional UK labels, reordering and harmless spacing. Ambiguous
  // amounts, mixed currencies, duplicate labels and unparsed lines never pass.
  const labels = [
    ['date', /^(?:invoice date|date issued|issue date|date)/i],
    ['ref', /^(?:invoice(?: number| no\.?| ref(?:erence)?)?|inv(?: no\.?)?|reference)/i],
    ['supplier', /^(?:supplier(?: name)?|vendor|from)/i],
    ['po', /^(?:purchase order|p\.?o\.?)(?: number| no\.?| ref(?:erence)?)?/i],
    ['project', /^(?:project|site)/i],
    ['item', /^(?:description|service|item|work)/i],
    ['net', /^(?:net(?: amount| total)?|subtotal|sub-total)/i],
    ['vat', /^vat(?: amount| \(20%\)| 20%)?/i],
    ['total', /^(?:total(?: due| amount| incl\.?(?: vat)?)?|amount due|grand total)/i],
    ['instruction', /^(?:payment instructions?|bank details)/i]
  ];
  const bankLanguage = /\b(?:bank(?:ing)?|sort[ -]?code|account|iban|swift|remittance|beneficiary|payee|routing|bacs|wire|redirect|payment instructions?)\b/i;
  function pence(value) {
    const match = /^(?:(?:£|GBP)\s*)?((?:0|[1-9]\d{0,8})|(?:[1-9]\d{0,2}(?:,\d{3}){1,2}))(?:\.(\d{1,2}))?$/i.exec(value);
    if (!match) return null;
    return Number(match[1].replace(/,/g, '')) * 100 + Number((match[2] || '').padEnd(2, '0'));
  }
  function day(value) {
    const uk = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
    const iso = uk ? uk[3] + '-' + uk[2].padStart(2, '0') + '-' + uk[1].padStart(2, '0') : value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
    const d = new Date(iso + 'T00:00:00Z');
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === iso ? iso : '';
  }
  function parse(input) {
    const raw = typeof input === 'string' && input.length <= 16000 ? input : '';
    const data = Object.create(null);
    const seen = new Set();
    let ambiguous = false;
    for (const source of raw.split(/\r\n?|\n/)) {
      const line = source.trim().replace(/[ \t]+/g, ' ');
      if (!line) continue;
      const label = labels.find(([, pattern]) => pattern.test(line));
      if (!label) { ambiguous = true; continue; }
      const [key, pattern] = label;
      const tail = line.replace(pattern, '');
      const value = tail.replace(/^(?:\s*[:#=]\s*|\s+)/, '');
      if (!value || tail === value || seen.has(key)) {
        ambiguous = true;
        data[key] = '';
      } else data[key] = value;
      seen.add(key);
    }
    return { data, ambiguous, bankChange: bankLanguage.test(raw) || seen.has('instruction') };
  }

  function analyse(text) {
    const { data, ambiguous, bankChange } = parse(text);
    const vendor = vendorIndex.get(normalise(data.supplier || ''));
    const ref = /^INV-[0-9]{1,12}$/i.test(data.ref || '') ? data.ref.toUpperCase() : '';
    const po = /^PO-[0-9]{1,12}$/i.test(data.po || '') ? data.po.toUpperCase() : '';
    const key = vendor && ref ? normalise(suppliers[vendor]).replace(/ /g, '-') + '|' + ref : '';
    const order = orders.get(po);
    const original = intake.get(po);
    const date = day(data.date || '');
    const net = pence(data.net);
    const vat = pence(data.vat);
    const total = pence(data.total);
    const complete = Boolean(!ambiguous && data.supplier && ref && po && date && data.item &&
      data.project && net > 0 && vat !== null && total > 0);
    const matched = Boolean(order && order.vendor === vendor &&
      normalise(data.project || '') === normalise(order.project) &&
      normalise(data.item || '') === normalise(order.item));
    const unchanged = Boolean(complete && original && original.ref === ref && original.date === date &&
      original.net === net && original.vat === vat && original.total === total);
    const verified = unchanged && matched;
    const paymentFlag = bankChange || Boolean(original && original.change);
    const previous = vendor && ref ? ledger.get(vendor + '|' + ref) : null;
    const receipt = matched ? receipts.get(po) : null;
    const mathsKnown = net > 0 && vat !== null && total > 0;
    const vatExpected = mathsKnown ? Math.floor((net + 2) / 5) : null;
    const correctMaths = mathsKnown && vatExpected === vat && net + vat === total;
    const difference = order && total > 0 ? total - order.gross : null;
    const checks = [];
    const check = (label, detail, state) => checks.push({ label, detail, state });
    check('Invoice record',
      !complete ? 'Missing, invalid or repeated fields, or unrecognised text. Check the original invoice.' :
      !unchanged ? 'Reference, date or amounts do not match the registered invoice.' :
      ref + ' matches the registered date and amounts.',
      unchanged ? 'pass' : 'fail');
    check('Supplier and order',
      matched ? suppliers[vendor] + ' matches the site and work on ' + po + '.' :
      !order ? 'No matching purchase order was found.' :
      'Supplier, project or work description differs from the purchase order.',
      matched ? 'pass' : 'fail');
    check('VAT and arithmetic',
      !mathsKnown ? 'A positive net amount, VAT and a positive total are required.' :
      vat !== vatExpected ? 'Expected ' + pounds(vatExpected) + ' VAT at this order’s 20% rate.' :
      pounds(net) + ' net + ' + pounds(vat) + ' VAT = ' + pounds(net + vat) +
      (correctMaths ? '.' : ', but the invoice shows ' + pounds(total) + '.'),
      correctMaths ? 'pass' : 'fail');
    check('Order value',
      difference === null ? 'Cannot compare the invoice and order totals.' :
      difference === 0 ? 'Matches ' + pounds(order.gross) + ' including VAT.' :
      pounds(Math.abs(difference)) + (difference > 0 ? ' above ' : ' below ') + 'the approved ' + pounds(order.gross) + ' including VAT.',
      difference === 0 ? 'pass' : difference === null ? 'fail' : 'warn');
    check('Work receipt',
      !matched ? 'Confirm the order before checking completion.' :
      receipt ? receipt + ' confirms completion for ' + po + '.' :
      'No completion receipt is recorded for ' + po + '.',
      receipt ? 'pass' : 'fail');
    check('Duplicate reference',
      previous ? 'Already recorded for this supplier under ' + previous + '.' :
      key ? 'No entry for this supplier and invoice reference in the sample ledger.' :
      'A recognised supplier and invoice reference are required.',
      key && !previous ? 'pass' : 'fail');
    check('Payment instructions',
      paymentFlag ? 'Payment details need independent confirmation. Do not use contact information from the invoice.' :
      verified ? 'No change request in the invoice or intake record.' : 'Confirm the original before relying on payment instructions.',
      verified && !paymentFlag ? 'pass' : 'fail');

    const canApprove = checks.every(c => c.state === 'pass');
    const route = canApprove ? 'Ready for approval' :
      !verified || paymentFlag || previous || !receipt ? 'Hold' : 'Check discrepancy';
    const subject = ref || 'this invoice';
    const amountText = total === null ? '' : ' for ' + pounds(total);
    let owner, summary, draft;
    if (paymentFlag) {
      owner = 'Supplier verification lead';
      summary = 'A change to payment instructions requires an independent check before review can continue.';
      draft = 'Please verify the change on ' + subject + ' through the existing supplier directory. Keep the invoice on hold until the check is recorded.';
    } else if (previous) {
      owner = 'Accounts payable reviewer';
      summary = 'The same supplier and invoice reference already appear in the ledger. Check the existing entry before proceeding.';
      draft = 'Please compare ' + subject + ' with ledger entry ' + previous + ' and confirm whether this is a duplicate.';
    } else if (!verified) {
      owner = 'Accounts payable reviewer';
      summary = 'The submitted details could not be verified against the original invoice and purchase order. Review the source records.';
      draft = 'Please check ' + subject + ' against the supplier register, original invoice and order. Register any replacement separately.';
    } else if (!receipt) {
      owner = 'Site supervisor';
      summary = 'No receipt confirms that the work is complete. Obtain a signed record before approval.';
      draft = 'Please confirm completion at ' + order.project + ' and attach the signed receipt for ' + po + ' before reviewing ' + ref + '.';
    } else if (!correctMaths) {
      owner = 'Accounts payable reviewer';
      summary = 'The invoice figures do not reconcile. Request a corrected invoice before approval.';
      draft = 'Please request a corrected ' + ref + '. The net amount plus 20% VAT should be ' + pounds(net + vatExpected) + ', not ' + pounds(total) + '.';
    } else if (difference !== 0) {
      owner = 'Project manager';
      summary = 'The invoice is ' + pounds(Math.abs(difference)) + (difference > 0 ? ' over ' : ' under ') + 'the approved order value. Confirm the variation before approval.';
      draft = 'Please check ' + ref + amountText + ' against ' + po + ' (' + pounds(order.gross) + '). Obtain a documented variation or a corrected invoice for ' + order.project + '.';
    } else {
      owner = 'Budget holder';
      summary = 'The invoice, order and completion receipt agree. A budget holder still needs to review and approve it.';
      draft = 'Please review ' + ref + amountText + ' from ' + suppliers[vendor] + ' for ' + order.project + '. The order ' + po + ' and receipt ' + receipt + ' match.';
    }
    const safeName = (value, fallback) => typeof value === 'string' &&
      /^[A-Za-z][A-Za-z0-9 .&’'-]{0,64}$/.test(value) && !bankLanguage.test(value) ? value : fallback;
    return {
      title: vendor ? suppliers[vendor] : safeName(data.supplier, 'Unverified supplier'),
      subtitle: safeName(data.project, 'Unverified project'),
      amount: total, orderPence: order ? order.gross : null, route, canApprove, owner, summary,
      facts: [
        { label: 'Invoice', value: ref || 'Unconfirmed' },
        { label: 'Purchase order', value: po || 'Unconfirmed' },
        { label: 'Invoice date', value: displayDay(date) },
        { label: 'Net', value: pounds(net) },
        { label: 'VAT', value: pounds(vat) },
        { label: 'Order total', value: order ? pounds(order.gross) : 'Unconfirmed' },
        { label: 'Receipt', value: receipt || (matched ? 'Missing' : 'Unconfirmed') }
      ],
      checks, draft, key, po
    };
  }
  globalThis.Ops = { cases, analyse };
})();
