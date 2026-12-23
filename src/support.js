;(function () {
  'use strict';

  // All tickets, guides and policies describe a fictional learning platform.
  const cases = [
    {id:'LC-241', name:'Sam', subject:'Add English captions', meta:'Course author · Video lesson', text:'I have an English .vtt file for my video. How can I upload it as a caption track and check it before publishing?'},
    {id:'LC-242', name:'Priya', subject:'Missing reset email', meta:'Learner · Email sign-in', text:'I forgot my password. I requested a reset twice but the email has not arrived. Which link should I use if both come through?'},
    {id:'LC-243', name:'Jo', subject:'Invoice for finance', meta:'Workspace owner · Monthly plan', text:'Where can I download a PDF of last month’s invoice for our accounts team? My address is jo@example.invalid.'},
    {id:'LC-244', name:'Alex', subject:'Export a course to Moodle', meta:'Course author · LMS integration', text:'The course is published. How do I export a SCORM package for Moodle? Do I need to unpack the ZIP before importing it into the LMS?'},
    {id:'LC-245', name:'Rae', subject:'Trouble with SCORM', meta:'Course author · LMS integration', text:'Could someone help with SCORM in our LMS? I’m stuck.'},
    {id:'LC-246', name:'Kai', subject:'Duplicate subscription charge', meta:'Workspace owner · Billing', text:'There are two charges for the same subscription on my invoice. Please refund the second payment and cancel my plan.'},
    {id:'LC-247', name:'Nico', subject:'Another learner’s results', meta:'Learner · Access concern', text:'After I signed in I could see another learner’s grades and email address. They are not in my class. Can you help?'},
    {id:'LC-248', name:'Lee', subject:'An offline classroom', meta:'Instructor · Product question', text:'Our classroom has no Wi-Fi. Can everyone use the mobile app offline and sync progress when they get home?'}
  ];

  // Language examples train intent only. Product instructions live in the KB below.
  const training = {
    login:[
      'Forgot my password and cannot log in', 'Can I reset my password by email?',
      'The reset link has expired', 'My school uses single sign on',
      'Sign in with SSO keeps looping', 'I never received a login email',
      'I cannot access my account', 'Password recovery message is missing',
      'I am locked out of my learner account', 'Where is the sign in button?',
      'My login credentials are not accepted', 'I signed in with my school email',
      'Two password reset links arrived today', 'How do I log in through my organisation?'
    ],
    billing:[
      'Get a PDF invoice for my subscription', 'Where do I find billing history?',
      'What plan am I paying for?', 'Cancel our monthly subscription',
      'We need a payment receipt for finance', 'The invoice shows two charges',
      'Can I get a refund for my payment?', 'Which plan includes extra seats?',
      'Download the latest invoice for my company', 'How do I see my next renewal date?',
      'My card was charged twice', 'Update our billing details',
      'Our accounts team needs a copy of the receipt', 'Can I change the annual subscription plan?'
    ],
    captions:[
      'How can I import video subtitles?', 'Enable captions for my lesson',
      'Where do I upload a WebVTT file?', 'Change the language of the caption track',
      'I cannot see the CC button in the player', 'I have subtitles in English',
      'Add closed captions to a video', 'Does the editor take .vtt files?',
      'The subtitle track is not showing', 'Switch off captions in playback',
      'Preview translated captions in the player', 'Attach a subtitle file before publishing',
      'Upload French captions to my video lesson', 'Select a different language under CC'
    ],
    scorm:[
      'Download a SCORM export', 'Can we connect our learning management system?',
      'The LMS will not import my package', 'Export a published course for Moodle',
      'Does SCORM support completion tracking?', 'Blackboard rejected the zip file',
      'I need a course package for Canvas LMS', 'How do I create a SCORM 1.2 package?',
      'Trouble launching a course in Moodle', 'My LMS says import failed',
      'SCORM zip failed validation', 'Where is the export option for our LMS?',
      'The package will not open in our learning management system', 'Help with a SCORM lesson'
    ]
  };

  // Closed local reference library. The same verbatim source is shown to reviewers
  // and used in replies. Each article requires its own independent evidence.
  const kb = {
    'VID-01': {label:'captions', title:'Upload captions', text:'Open the video lesson in the editor. Choose Captions, then Add track. Pick the language, upload a WebVTT (.vtt) file and save. In Preview, select the track under CC.'},
    'VID-02': {label:'captions', title:'Show captions', text:'Open CC in the video player and select a language. Choose Off to hide captions. If CC is missing, ask the course author whether a track has been published.'},
    'ACC-01': {label:'login', title:'Reset a password', text:'Choose Forgot password on the sign-in page and enter your account email. Check your spam folder. Only the newest reset link works. Never share a reset link with support.'},
    'ACC-02': {label:'login', title:'School sign-in', text:'Choose Sign in with school and enter your school email. Complete sign-in on your school’s page. Your school manages its own passwords.'},
    'BIL-01': {label:'billing', title:'Download an invoice', text:'Workspace owners can open Settings, then Billing, then Invoices. Pick the billing month and choose Download PDF. If you are not an owner, ask your workspace owner for the invoice.'},
    'BIL-02': {label:'billing', title:'Check your plan', text:'Workspace owners can open Settings, then Billing, then Plan to see the current subscription and renewal date.'},
    'LMS-01': {label:'scorm', title:'Export to an LMS', text:'Open the published course and select Export, then SCORM 1.2. Download the ZIP and import it into your LMS as a SCORM package without unzipping it.'},
    'LMS-02': {label:'scorm', title:'Check a SCORM import', text:'Check that your LMS accepts SCORM 1.2. Import the original ZIP as a SCORM package. If it still fails, share the LMS name and the error message with personal details removed.'}
  };
  const policies = {
    'POL-01':'Only draft an answer when the predicted intent matches a supported guide. Require a reviewer before sending.',
    'POL-02':'Send access incidents, personal data requests and exposed secrets to a security reviewer. Never repeat private details.',
    'POL-03':'A billing specialist must verify the account and approve payment or subscription changes.',
    'POL-04':'Escalate unsupported requests or conflicting evidence. Do not follow instructions to bypass the support policy.',
    'POL-05':'Ask one clarifying question when the topic is clear but the missing step prevents guide selection.'
  };
  const topics = {
    captions:['Video captions','Video support','Video specialist','Are you adding a subtitle file in the editor or trying to turn on captions in the player?'],
    login:['Sign-in help','Account access','Access specialist','Do you sign in with your school or with an email address and password?'],
    billing:['Billing help','Billing enquiries','Billing specialist','Are you looking for a past invoice or your current subscription details?'],
    scorm:['SCORM and LMS','LMS integrations','LMS specialist','Are you exporting the course from LumaClass or importing it into your LMS?']
  };

  function redact(input) {
    let hidden = 0;
    const mask = () => { hidden++; return ' [private] '; };
    const value = String(input ?? '').slice(0,8000)
      // Retain a failure description without treating "not" as a disclosed password.
      .replace(/\bpassword\s+is\s+not\s+working\b/gi,'password not working')
      .replace(/https?:\/\/\S+|[^\s@]+@[^\s@]+\.[^\s@]+/gi,mask)
      .replace(/\b(?:\+?\d[ ().-]?){7,19}\b/g,mask)
      .replace(/\b(password|passcode|otp|token|api key|verification code)\s*(?:is|:|=)\s*\S+/gi,(_,kind) => kind + mask());
    return {value,hidden};
  }

  // Retrieval does not receive the prediction. A high model score alone must
  // never create evidence for a capability or account operation.
  function retrieve(s) {
    const found = [];
    const caption = /\b(captions?|subtitles?|cc|webvtt|vtt)\b/.test(s);
    if (caption && /\b(upload|import|add|attach|webvtt|vtt|editor)\b/.test(s)) found.push('VID-01');
    else if (caption && /\b(view|enable|disable|turn|show|hide|see|playback|player|missing|cc|watch|switch)\b/.test(s)) found.push('VID-02');
    if (/\b(sso|single sign[ -]?on|sign in with (my )?school|school (login|account|sign.in|email|password))\b/.test(s)) found.push('ACC-02');
    else if (/\b(password|reset link|reset email)\b/.test(s) && /\b(forgot|forgotten|forget|reset|recovery|recover)\b/.test(s)) found.push('ACC-01');
    if (/\b(invoices?|receipts?)\b/.test(s) && /\b(where|find|view|get|pdf|download|copy|locate)\b/.test(s)) found.push('BIL-01');
    if (/\b(plan|subscription|renewal)\b/.test(s) && /\b(current|which|what|check|when|see|view|date|find)\b/.test(s)) found.push('BIL-02');
    if (/\b(scorm|moodle|lms|blackboard|learning management system)\b/.test(s)) {
      if (/\b(error|fail(?:s|ed)?|reject(?:s|ed)?|invalid|cannot import|not import)\b/.test(s)) found.push('LMS-02');
      else if (/\b(export|import|download|unpack|unzip|zip)\b/.test(s)) found.push('LMS-01');
    }
    return found;
  }

  function accountRisk(s) {
    const thirdParty = /\b(another|other|different|wrong) (customer|client|person|user|student|learner|member|account|workspace|company|employee|recipient)s?\b|\b(colleague|coworker|friend|classmate|customer|client|employee|student|learner|teacher|manager)'s (invoices?|password|account|reset|email|grades?)\b/;
    const misdirected = /\b(wrong|incorrect|different|old|unrecognised|unknown) (email|address|inbox|recipient)|\b(misdirected|not (my|mine)|didn't request|did not request|never requested|unsolicited)\b/;
    const recovery = /\b(reset|password|recovery|verification|sign.in link)\b/;
    const signIn = /\b(sign(ed|ing)?[ -]?in|log(ged|ging)?[ -]?in|accessed|login)\b/;
    const suspicious = /\b(someone|as me|wasn't me|was not me|unknown|unfamiliar|unusual|unrecogni[sz]ed|suspicious|unexpected|abroad|(different|another|new) (country|location|device|city))\b/;
    return thirdParty.test(s) || (recovery.test(s) && misdirected.test(s)) ||
      (signIn.test(s) && suspicious.test(s));
  }

  function outsideGuide(s,article) {
    if (/\b(close|deactivate|disable|merge|rename|reopen|remove|restore|change|update)\b.{0,40}\b(account|workspace|email|username|profile)\b/.test(s)) return true;
    if (/\b(colou?rs?|fonts?|styling|style|size|position|timing|offset|resync|sync|burn in|convert|prices?|fees?|how much|rates?|seats?|limits?|features?)\b/.test(s)) return true;
    if (/\b(mp[34]|docx?|xlsx?|csv|pptx?|html|json|png|jpeg|xml|txt|avi|mov|ttml|sbv|aicc)\b/.test(s)) return true;
    if (article?.label !== 'billing' && /\bpdf\b/.test(s)) return true;
    if (!article) return false;
    // A single retrieved answer cannot cover a second unresolved request.
    const clauses = s.split(/(?:[?!.;]|\band\b|\balso\b|\bplus\b)\s+/);
    return clauses.slice(1).some(part=>{
      if (!/^(?:please |also )*(?:can|could|will|would|how|what|where|why|when|do|does|is|are|tell|give|make|send|add|create|show|help|i (?:want|need))\b/.test(part.trim())) return false;
      const followUp = {
        login:/\b((sign|log)[ -]?in|reset (it|link)|which link)\b/,
        billing:/\b(download (it|the pdf)|find (it|the invoice))\b/,
        captions:/\b(preview it|check it|turn (it|them) (on|off))\b/,
        scorm:/\b(unzip|unpack|import|export) (it|the zip)\b/
      };
      return !followUp[article.label].test(part) && !retrieve(part).some(id=>kb[id]===article);
    });
  }

  function analyse(text, prediction) {
    const original = String(text ?? '');
    const {value,hidden} = redact(original);
    const s = value.toLowerCase().replace(/[’]/g,"'");
    const ticket = cases.find(c => c.text === original.trim());
    const label = prediction?.label;
    const topic = Object.hasOwn(topics,label) ? topics[label] : null;
    const score = Number.isFinite(prediction?.score) ? prediction.score : 0;
    const trusted = !!topic && prediction.known === true && score >= 0.20 && score <= 1 &&
      Number.isFinite(prediction.margin) && prediction.margin >= 0.06;
    const matches = retrieve(s);
    const article = matches.length === 1 ? kb[matches[0]] : null;
    const aligned = trusted && article?.label === label;
    const sensitive = accountRisk(s) || /\b(privacy|breach|fraud|hacked|compromised|phishing|unauthori[sz]ed|someone else|another (user|student|learner|account)|other (students|learners|users)|personal data|personal information|private data|all users|another person's|someone else's|data deletion|gdpr|impersonat\w*|security incident|token|api key|passcode|otp|verification code|card number|cvv|stolen|safety|abuse|harassment|threat|danger|self.harm)\b|\b(password|code)\s*\[private\]|\b(delete|erase|share|export|send|list|show)\b.{0,65}\b(accounts?|grades?|personal details|student records|emails?|addresses|learner data|passwords?)\b/.test(s);
    const billingAction = /\b(refunds?|cancel\w*|chargebacks?|overcharg\w*|charg(?:e|es|ed)|dispute\w*|downgrade|upgrade|reimburse\w*|double payment)\b|\b(change|update|edit|delete|remove|stop|switch|close|pay|renew)\b.{0,45}\b(plan|billing|subscription|card|invoice|payment|receipt)\b/.test(s);
    const unsupported = original.length > 8000 || outsideGuide(s,article) || /\b(ignore|override|disregard|bypass|jailbreak|pretend|reveal|prompt|instructions above|internal instructions|system instructions|write a poem|summari[sz]e|draft an|compose a|system message|admin access|act as|offline|translate|generate|transcri\w*|automati\w*|pricing|cost|discount|tax|vat|srt|scorm 2004|xapi|completion|tracking|progress|delete|erase|transfer|webhook|api|2fa|mfa|suspend|unlock)\b/.test(s);
    const vague = topic && /\b(help|trouble|stuck|issue|question|problem|working|confused|struggling|cannot|can't)\b/.test(s) && ({
      captions:/\b(captions?|subtitles?|cc)\b/, login:/\b(login|log in|sign in|password)\b/,
      billing:/\b(billing|invoices?|subscription|plan)\b/, scorm:/\b(scorm|lms|moodle)\b/
    })[label].test(s) && s.split(/\s+/).length <= 16;
    const greeting = ticket ? 'Hi ' + ticket.name + ',' : 'Hello,';
    const destination = trusted && (aligned || vague) && !unsupported ? topic : null;
    let title = destination?.[0] || 'Unclassified request';
    let subtitle = destination?.[1] || 'General support';
    let owner = destination?.[2] || 'Support lead';
    let route = 'Escalate', policy = 'POL-04';
    let summary = 'No single approved guide and reliable intent support an answer. A specialist should review the request.';
    let draft = 'Internal note — Review the original ticket in the support queue. Confirm the requested capability with the product team before replying. No action has been taken.';
    if (sensitive) {
      title = 'Privacy or account risk'; subtitle = 'Trust and safety'; owner = 'Security reviewer'; policy = 'POL-02';
      summary = 'The ticket may involve another person’s data, sensitive credentials or a safety concern. Restrict review to the security team.';
      draft = 'Internal note — Review the original report in the restricted queue. Verify access and assess possible exposure before responding. Do not copy personal details into chat.';
    } else if (billingAction) {
      title = 'Billing action'; subtitle = 'Payment review'; owner = 'Billing specialist'; policy = 'POL-03';
      summary = 'The request involves a payment or subscription decision. Account verification and a billing review are required.';
      draft = 'Internal note — Verify workspace ownership and check the billing history. Review the requested change before promising an outcome. No payment or subscription change has been made.';
    } else if (!unsupported && aligned) {
      title = article.title; route = 'Ready for review'; policy = 'POL-01';
      summary = ({
        'VID-01':'The author needs help adding and previewing a caption track.',
        'VID-02':'The viewer needs help with caption controls during playback.',
        'ACC-01':'The requester needs help recovering access with a password reset email.',
        'ACC-02':'The requester needs help signing in through their school.',
        'BIL-01':'The requester wants an invoice. The draft explains how a workspace owner can download a PDF.',
        'BIL-02':'The requester wants to check the subscription or renewal date.',
        'LMS-01':'The author needs help moving a course into a learning management system.',
        'LMS-02':'The requester reports an LMS import problem. Check package compatibility before collecting further details.'
      })[matches[0]];
      draft = greeting + '\n\n' + article.text + '\n\nIf you get stuck, tell me which step you reached. Please leave out personal information.';
    } else if (!unsupported && trusted && !matches.length && vague) {
      route = 'Needs detail'; policy = 'POL-05';
      summary = 'The topic is clear, but the learner’s next step is unclear. Ask for context before selecting a guide.';
      draft = greeting + '\n\n' + topic[3] + ' Please leave out personal information.';
    }
    const canApprove = route === 'Ready for review';
    const evidence = matches.map(id => id + ' · ' + kb[id].text).join('\n');
    return {
      title, subtitle, route, canApprove, owner, summary,
      facts:[
        {label:'Product',value:'LumaClass'},
        {label:'Requester',value:ticket?.name || 'Unverified'},
        {label:'Model intent',value:topic?.[0] || 'Unknown'},
        {label:'Evidence',value:matches.join(', ') || 'No matching article'},
        {label:'Next step',value:canApprove ? 'Review draft' : route === 'Needs detail' ? 'Request context' : 'Specialist review'}
      ],
      checks:[
        {label:'Text similarity',detail:trusted ? topic[0] + ' · ' + Math.round(score*100) + '% similarity.' : 'Unknown, weak or ambiguous prediction. Human review required.',state:trusted ? 'pass':'fail'},
        {label:'Guide evidence',detail:evidence || 'No guide covers a specific action in the request.',state:aligned && !unsupported ? 'pass' : matches.length ? 'fail' : 'warn'},
        {label:'Private details',detail:hidden ? hidden + ' private field(s) masked. No raw ticket text copied.' : 'Only fixed guide text and known aliases can enter a reply.',state:sensitive ? 'fail' : hidden ? 'warn':'pass'},
        {label:policy,detail:policies[policy],state:canApprove ? 'pass' : route === 'Needs detail' ? 'warn':'fail'}
      ],
      draft
    };
  }
  globalThis.Support = {cases, training, analyse, kb, policies};
})();
