// Fictional press packs. Local comparison only. No retrieval, publication or external verification.
(function () {
  'use strict';

  const training = {
    Transport: [
      'Passenger ferry operator adds a harbour crossing',
      'Rail company changes the timetable for evening trains',
      'Light rail passengers gain two stops on the city line',
      'Airline expands its flight schedule at regional airports',
      'Freight wagons arrive at a new port terminal',
      'Extra weekday bus routes link coastal towns',
      'A second vessel will serve the island route',
      'Commuters can buy tickets for the express service',
      'Container shipping line opens a new sea route',
      'Tram operator announces a weekend fare trial'
    ],
    Technology: [
      'Software company launches a secure cloud service',
      'Developers can test a new database API',
      'The app lets users manage account permissions',
      'Data hosting provider expands server capacity',
      'A browser update changes password storage',
      'The company issued a patch for its desktop software',
      'New collaboration tools support shared workspaces',
      'Security team tests a mobile identity platform',
      'Customer support teams pilot an AI assistant',
      'Subscription software adds automated backups'
    ],
    Energy: [
      'Solar farm supplies electricity to the local grid',
      'Wind turbines start generating power offshore',
      'Battery storage project receives planning approval',
      'Network operator upgrades electricity substations',
      'Households receive a new off-peak tariff',
      'Renewable energy output rises in the spring',
      'Power supplier buys electricity from rooftop panels',
      'Gas pipeline maintenance ends ahead of schedule',
      'Hydroelectric plant returns to service',
      'Wind farm connects its final turbine to the grid'
    ],
    Retail: [
      'Grocery chain opens a neighbourhood shop',
      'Supermarket shoppers redeem digital vouchers',
      'Department store adds a customer returns counter',
      'Retailer offers collection for online orders',
      'Shop staff prepare for a seasonal sale',
      'Clothing brand opens a flagship store',
      'A furniture chain tests weekend home delivery',
      'Customers can now collect purchases in shops',
      'Food retailer extends loyalty discounts',
      'Bookshop reports growth in online sales'
    ],
    Manufacturing: [
      'Factory workers assemble parts on a new production line',
      'Packaging plant increases output of recycled cartons',
      'The manufacturer installs new industrial machinery',
      'A workshop supplies steel components to local factories',
      'Production engineers test a second assembly line',
      'A new shift starts at the vehicle plant',
      'Machine tools reduce waste during production',
      'The textile mill increases its weaving capacity',
      'An industrial press forms aluminium panels',
      'Machinery supplier opens a spare parts facility'
    ]
  };

  const tidy = value => String(value || '').replace(/\s+/g, ' ').trim();
  const clip = (value, size = 90) => {
    const s = tidy(value);
    return s.length > size ? s.slice(0, size - 1) + '…' : s;
  };
  const selected = (s, n = 72) => '“' + clip(s, n) + '”';
  const numbers = s => s.match(/[£$€]?[+−-]?\d+(?:[.,]\d+)*(?:%|[kKmM]\b)?/g) || [];
  const utterance = (speaker, quote) => speaker + ' said, “' + quote + '”';
  const sourceKeys = ['Company', 'Headline', 'Approved byline', 'Link', 'Fact', 'Speaker', 'Quote'];
  const draftKeys = ['Headline', 'Byline', 'Source'];

  function readFields(lines, keys) {
    const fields = Object.create(null);
    const rest = [];
    for (const line of lines) {
      const pos = line.indexOf(':');
      const key = line.slice(0, pos);
      if (pos > 0 && keys.includes(key)) (fields[key] ||= []).push(line.slice(pos + 1).trim());
      else rest.push(line);
    }
    return {fields, rest, one: key => fields[key]?.length === 1 ? fields[key][0] : ''};
  }

  // One statement per paragraph keeps the link between a figure and its subject.
  function compose(headline, byline, link, facts, speaker, quote) {
    const parts = ['Headline: ' + headline + '\nByline: ' + byline, ...facts];
    if (quote) parts.push(utterance(speaker, quote));
    parts.push('Source: ' + link);
    return parts.join('\n\n');
  }

  function fixture(id, name, subject, meta, headline, facts, speaker, quote, changes = []) {
    const byline = 'Business desk';
    const link = 'https://' + id + '.example/news/' + subject.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const source = ['Company: ' + name, 'Headline: ' + headline, 'Approved byline: ' + byline, 'Link: ' + link,
      ...facts.map(f => 'Fact: ' + f), ...(quote ? ['Speaker: ' + speaker, 'Quote: ' + quote] : [])].join('\n');
    let article = compose(headline, byline, link, facts, speaker, quote);
    for (const [old, replacement] of changes) article = article.replace(old, replacement);
    return {id, name, subject, meta, text: '[Source]\n' + source + '\n\n[Draft]\n' + article};
  }

  const cases = [
    fixture('quayfern', 'Quayfern Ferries', 'Evening crossings', 'Transport',
      'Quayfern Ferries adds evening sailings on its island route', [
        'Quayfern Ferries said it will increase weekday crossings from 12 to 16 on 8 June.',
        'The last ferry will leave the island at 9 pm. Weekend services will stay the same.'
      ], 'Ari Bell, operations manager at Quayfern Ferries', 'The extra sailings are for passengers who work late.',
      [['12 to 16', '12 to 18'], ['who work late.', 'who work late. Tickets will cost less.']]),
    fixture('latchgrove', 'Latchgrove Software', 'Workspace permissions', 'Technology',
      'Latchgrove Software adds time limits to guest access', [
        'Latchgrove Software said its customers can now set expiry dates for guest access to shared workspaces.',
        'The update lets account owners review active permissions and remove guests from individual projects.'
      ], 'Dev Lane, product lead at Latchgrove Software', 'A contractor can be given access for the length of a project.'),
    fixture('fallowpeak', 'Fallowpeak Energy', 'Solar connection', 'Energy',
      'Fallowpeak Energy connects its first solar farm to the grid', [
        'Fallowpeak Energy said its first solar farm began supplying electricity to the grid on 3 May.',
        'The company put the capacity of the solar farm at 14 megawatts.'
      ], '', '', [['14 megawatts.', '14 megawatts.\n\nThe site will cut household electricity bills.']]),
    fixture('hazelquilt', 'Hazelquilt Stores', 'Shop collections', 'Retail',
      'Hazelquilt Stores tests next-day collection for online orders', [
        'Hazelquilt Stores said customers at 6 shops can collect online purchases the next day.',
        'The retailer will review the trial after 10 weeks.'
      ], '', '', [['Byline: Business desk', 'Byline: Retail partners'], ['hazelquilt.example', 'coupons.example']]),
    fixture('tarnwick', 'Tarnwick Components', 'New assembly line', 'Manufacturing',
      'Tarnwick Components opens a second assembly line', [
        'Tarnwick Components said it has opened a second assembly line at its factory.',
        'The manufacturer said the new machinery can produce 2,400 steel parts per shift.'
      ], '', ''),
    fixture('pineorbit', 'Pineorbit Software', 'Backup rollout', 'Technology',
      'Pineorbit Software extends automated backups to smaller teams', [
        'Pineorbit Software said its cloud backup service is now available to teams with up to 25 users.',
        'The software company will keep each backup for 30 days.'
      ], '', '', [['25 users', '30 users'], ['30 days', '25 days']])
  ];

  function analyse(input) {
    const lines = String(input ?? '').replace(/\r\n?/g, '\n').split('\n').map(s => s.trim()).filter(Boolean);
    const split = lines.indexOf('[Draft]');
    const sourceLines = lines.slice(lines[0] === '[Source]' ? 1 : 0, split < 0 ? lines.length : split);
    const articleLines = split < 0 ? [] : lines.slice(split + 1);
    const source = sourceLines.join('\n');
    const article = articleLines.join('\n');
    const src = readFields(sourceLines, sourceKeys);
    const copy = readFields(articleLines, draftKeys);
    const company = src.one('Company'), headline = src.one('Headline'), byline = src.one('Approved byline');
    const link = src.one('Link'), quote = src.one('Quote'), speaker = src.one('Speaker');
    const statements = src.fields.Fact || [];
    const statementSet = new Set(statements.map(tidy));
    const validUrl = /^https:\/\/(?:[a-z0-9-]+\.)+example(?:\/[A-Za-z0-9._~/-]*)?$/i.test(link);
    const problems = [];
    if (lines[0] !== '[Source]' || lines.lastIndexOf('[Source]') !== 0 || lines.lastIndexOf('[Draft]') !== split)
      problems.push('Use one [Source] block followed by at most one [Draft] block.');
    if (src.rest.length) problems.push('Label each note with its field name.');
    for (const key of ['Company', 'Headline', 'Approved byline', 'Link']) {
      if (!src.one(key)) problems.push('Provide one ' + key + ' line.');
    }
    if (link && !validUrl) problems.push('Use a fictional HTTPS address under .example.');
    if (!statements.length || statements.some(s => !s)) problems.push('Provide at least one non-empty Fact line.');
    if (statementSet.size !== statements.length) problems.push('Remove repeated Fact lines from the source.');
    if (speaker && quote && statementSet.has(tidy(utterance(speaker, quote))))
      problems.push('Remove the duplicate Fact and keep the Speaker and Quote lines.');
    if ((src.fields.Quote || src.fields.Speaker) && (!speaker || !quote))
      problems.push('Supply one Speaker and one Quote together.');
    if (company && statements.length && !statements[0].toLowerCase().includes(company.toLowerCase()))
      problems.push('Name the source company in the first Fact.');
    if (/[<>]/.test(source)) problems.push('Use plain text in the source fields.');

    const checks = [];
    const add = (label, state, detail) => checks.push({label, state, detail});
    const facts = [
      {label:'Source', value:clip(company) || 'Missing'},
      {label:'Approved byline', value:clip(byline) || 'Missing'},
      {label:'Source statements', value:String(statements.length)},
      {label:'Source link', value:validUrl ? link : 'Unconfirmed'}
    ];
    const base = {title:clip(headline, 85) || 'Untitled press note', subtitle:clip(company) || 'Source required',
      facts, checks, source, article, draft:''};
    if (problems.length) {
      add('Source pack', 'fail', problems.slice(0, 3).join(' '));
      add('Attribution', company && byline ? 'pass' : 'fail', company && byline ? clip(company + ' · ' + byline) : 'Check the company and approved byline.');
      add('Source link', validUrl ? 'pass' : 'fail', validUrl ? link : 'A valid .example link is required.');
      add('Draft comparison', 'warn', 'Resolve the source errors before comparing or preparing copy.');
      return {...base, route:'Hold', canApprove:false, owner:'Assigning editor',
        summary:'The source pack is incomplete or ambiguous. No replacement copy was generated.'};
    }

    base.draft = compose(headline, byline, link, statements, speaker, quote);
    add('Source pack','pass',clip(company) + ' supplied ' + statements.length + ' labelled statement' + (statements.length === 1 ? '' : 's') + '. No independent verification.');
    if (!article) {
      add('Headline and byline','pass',selected(headline) + ' · ' + clip(byline));
      add('Source link','pass',link);
      add('Draft comparison','warn','Paste the suggested copy under [Draft] and run the checks again.');
      return {...base, route:'Check facts', canApprove:false, owner:'Copy editor',
        summary:'A suggested article was assembled from the supplied notes. No submitted draft was available for comparison.'};
    }
    function compare(field, target, label, severity) {
      const observed = copy.one(field);
      const match = tidy(observed) === tidy(target);
      add(label, match ? 'pass' : severity, match ? clip(target, 120) :
        (observed ? 'Draft ' + selected(observed) : 'Missing or repeated ' + field) + '. Expected ' + selected(target) + '.');
    }
    compare('Headline', headline, 'Headline', 'warn');
    compare('Byline', byline, 'Byline', 'fail');
    compare('Source', link, 'Source link', 'fail');

    // A supplied fact can include a quoted product name or title. Match the
    // whole fact before testing the remaining lines for attributed speech.
    const quoted = copy.rest.filter(line => !statementSet.has(tidy(line)) &&
      (/["“”«»]/.test(line) || /(?:said|says|stated|added),?\s+['‘]/i.test(line)));
    const quoteLines = new Set(quoted);
    const body = copy.rest.filter(line => !quoteLines.has(line));
    const expectedQuote = quote ? utterance(speaker, quote) : '';
    const exactQuote = quote ? quoted.length === 1 && tidy(quoted[0]) === tidy(expectedQuote) : quoted.length === 0;
    const rows = [copy.one('Headline'), ...body, ...quoted].filter(Boolean);
    const approved = [headline, ...statements, expectedQuote].filter(Boolean);
    const template = s => tidy(s).replace(/\d+(?:[.,]\d+)*/g, '#');
    const unmatched = rows.filter(r => numbers(r).length && !approved.some(a => tidy(a) === tidy(r)));
    const changes = unmatched.map(row => {
      const other = approved.find(a => template(a) === template(row));
      if (!other) return 'Check ' + selected(row, 78) + ' against the source.';
      const before = numbers(other), after = numbers(row);
      return after.map((value, i) => value === before[i] ? '' :
        'The draft says ' + value + '. The source says ' + before[i] + '.').filter(Boolean).join(' ') ||
        'Check the numeric context in ' + selected(row) + '.';
    });
    const values = rows.flatMap(numbers);
    add('Figures and dates', changes.length ? 'warn' : 'pass', changes.length ? changes.slice(0,2).join(' ') :
      values.length ? 'The figures match their source statements (' + values.join(', ') + ').' : 'No numeric claims in the draft.');
    add('Quotation', exactQuote ? 'pass' : 'fail', exactQuote ?
      (quote ? 'Exact wording and speaker match ' + clip(speaker) + '.' : 'No separate quotation was supplied or added.') :
      (quote ? 'Source ' + selected(quote, 86) + ' — ' + clip(speaker, 48) + '. ' : 'No quotation is supplied. ') +
      (quoted.length ? 'Draft ' + selected(quoted[0].replace(/^[^“"]*[“"]/, '').replace(/[”"]$/, ''), 86) : 'The draft omits the quotation.'));
    const bodySet = new Set(body.map(tidy));
    const unverified = body.filter(s => !statementSet.has(tidy(s)));
    const absent = statements.filter(s => !bodySet.has(tidy(s)));
    const repeated = bodySet.size !== body.length;
    const supported = !unverified.length && !absent.length && !repeated;
    add('Article text', supported ? 'pass' : 'warn', supported ? 'Every paragraph matches a supplied statement.' :
      unverified.length ? 'Check this wording against the notes, including any paraphrase. ' + selected(unverified[0], 104) :
      absent.length ? 'The draft omits this statement. ' + selected(absent[0], 104) : 'A source paragraph appears more than once.');
    const flagged = checks.filter(c => c.state !== 'pass');
    const stop = flagged.some(c => c.state === 'fail');
    return {...base, route:stop ? 'Hold' : flagged.length ? 'Check facts' : 'Ready for review',
      canApprove:flagged.length === 0, owner:stop ? 'Assigning editor' : flagged.length ? 'Fact checker' : 'Copy editor',
      summary:flagged.length ? 'Review ' + flagged.map(c => c.label.toLowerCase()).join(', ') + '. Suggested copy uses only the supplied source fields.' :
        'The draft matches the supplied notes. An editor still needs to verify the reporting and decide whether to publish.'};
  }

  globalThis.Editorial = {cases, analyse, training};
})();
