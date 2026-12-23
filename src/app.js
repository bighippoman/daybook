;(()=>{
'use strict'
const by=id=>document.getElementById(id)
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const svg=(key,size=17)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[key]||icons.file)+'</svg>'
const icons={
 file:'<path d="M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h5"/>',
 receipt:'<path d="M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21zM9 7h6M9 11h6M9 15h2"/>',
 headset:'<path d="M3 15v-3a9 9 0 0 1 18 0v4c0 4-4 5-8 5M3 12h4v6H5q-2 0-2-2zM21 12h-4v6h2q2 0 2-2z"/>',
 book:'<path d="M3 4h6q3 0 3 3v14q0-3-3-3H3zM21 4h-6q-3 0-3 3v14q0-3 3-3h6z"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2.3q-2 1.2-2 2.7M12 17h.01"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',back:'<path d="m11 5-7 7 7 7M4 12h16"/>',arrow:'<path d="m13 5 7 7-7 7M20 12H4"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',down:'<path d="m6 9 6 6 6-6"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
 pass:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',warn:'<path d="M10 4a2.3 2.3 0 0 1 4 0l8 14a2 2 0 0 1-2 3H4a2 2 0 0 1-2-3zM12 9v5M12 17h.01"/>',
 fail:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.75h.01"/>',cool:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 log:'<path d="M4 5h16v16H4zM9 3h6v5H9zM8 12h8M8 16h5"/>',
 layers:'<path d="M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
 bolt:'<path d="M13 2 4 14h7l-1 8 10-13h-8z"/>',
 home:'<path d="M3 10l9-7 9 7v11h-7v-7h-4v7H3z"/>',
 branch:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="6" r="3"/><path d="M6 9v6M18 9q0 6-9 9"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16H3V3h13v1"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
 pen:'<path d="M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4"/>'
}
const money=n=>Number.isSafeInteger(n)?new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP',minimumFractionDigits:n%100?2:0}).format(n/100):'Unknown'
const btn=(cmd,label,ic='',kind='')=>'<button data-cmd="'+cmd+'" class="btn '+kind+'">'+(ic?svg(ic,16):'')+esc(label)+'</button>'
const D={
 ops:{tab:'Invoices',icon:'receipt',name:'Invoice review',intro:'Check supplier invoices against orders, receipts and previous approvals.',noun:'invoice',queue:'Supplier invoices',src:'Invoice',draft:'Review note',team:'Work category',new:'Add invoice',subject:'supplier or reference',example:'INV-6231'},
 support:{tab:'Support',icon:'headset',name:'Customer support',intro:'Classify tickets, find the right guide and check a reply before it leaves the desk.',noun:'ticket',queue:'LumaClass tickets',src:'Ticket',draft:'Draft response',team:'Ticket intent',new:'Add ticket',subject:'tickets or contacts',example:'LC-241'},
 editorial:{tab:'Editorial',icon:'book',name:'Editorial review',intro:'Compare a Market Business News draft with its source notes before an editor signs off.',noun:'article',queue:'MBN story drafts',src:'Source & draft',draft:'Suggested copy',team:'Suggested desk',new:'Add story',subject:'stories or sources',example:'Quayfern'}
}
const stateKeys={requested:'Awaiting approval',approved:'Approved',routed:'Referred',rejected:'Declined'}
let mode='ops',tab='checks',filter='all',term='',selected='',timer,storeOK=true,scrollBefore=0
const storage='daybook:workflow-demo:1',mobile=matchMedia('(max-width:760px)')
const fresh=m=>({records:Engine.pick(m).cases.map(c=>({...c,status:'open'})),log:[],counter:0})
let db=Object.fromEntries(Object.keys(D).map(m=>[m,fresh(m)]))
try{
 const last=JSON.parse(sessionStorage.getItem(storage)||'null')
 if(last&&Object.keys(D).every(m=>Array.isArray(last[m]?.records)&&Array.isArray(last[m]?.log)))db=last
 sessionStorage.setItem(storage,JSON.stringify(db))
}catch{storeOK=false}
function save(){try{sessionStorage.setItem(storage,JSON.stringify(db))}catch{storeOK=false}}
const data=()=>db[mode],d=()=>D[mode]
const ledger=()=>db.ops.log.filter(e=>e.status==='approved')
const analyse=t=>Engine.analyse(mode,t,ledger())
const closed=r=>['approved','routed','rejected'].includes(r.status)
let rows=[]
const here=()=>rows.find(x=>x.r.id===selected)
function refresh(){
 rows=data().records.map(r=>{
   const a=r.final||analyse(r.text)
   const done=closed(r),request=r.status==='requested'
   const group=done?'done':a.canApprove?'ready':'issue'
   let tone=done?(r.status==='approved'?'pass':'plain'):request&&a.canApprove?'cool':a.canApprove?'pass':['Hold','Escalate'].includes(a.route)?'fail':'warn'
   const status=done||request&&a.canApprove?stateKeys[r.status]:a.route
   return {r,a,done,group,tone,status}
 })
}
const showName=x=>mode==='ops'?x.a.title:mode==='support'?x.r.name:x.r.name
function visible(){return rows.filter(x=>(filter==='all'||filter===x.group)&&(!term||[x.r.id,x.r.name,x.r.subject,x.r.meta,x.a.title,x.a.subtitle,x.a.po,x.a.model.label,x.status].join(' ').toLowerCase().includes(term.toLowerCase().trim())))}
function tag(text,tone){return '<span class="tag '+tone+'"><i></i>'+esc(text)+'</span>'}
function notify(s){clearTimeout(timer);by('toast').textContent=s;by('toast').classList.add('live');timer=setTimeout(()=>by('toast').classList.remove('live'),3400)}
function header(){
 document.title='Daybook · '+d().name
 by('desks').innerHTML=Object.entries(D).map(([k,v])=>'<button data-desk="'+k+'" aria-pressed="'+(k===mode)+'" class="'+(k===mode?'active':'')+'">'+svg(v.icon,18)+v.tab+'</button>').join('')
 by('guide').innerHTML=svg('help',21)
 by('hero').innerHTML='<div><h1>'+d().name+'</h1><p>'+esc(d().intro)+'</p></div><div class="actions">'+btn('ask','Ask Daybook','branch')+btn('register','Review log'+(data().log.length?' · '+data().log.length:''),'log')+btn('add',d().new,'plus','primary')+'</div>'
}
function metrics(){
 const count=g=>rows.filter(x=>x.group===g).length
 const total=rows.reduce((acc,x)=>acc+(x.a.amount||0),0)
 const metrics=[['all','layers','cool',mode==='ops'?'Invoices received':'Total '+(mode==='support'?'tickets':'stories'),rows.length,mode==='ops'?money(total):''],['issue','warn','warn','Needs attention',count('issue'),''],['ready','pass','','Ready for review',count('ready'),''],['done','log','plain','Decisions logged',count('done'),'']]
 by('stats').innerHTML=metrics.map(([id,icon,tone,label,n,m])=>'<button class="metric '+(filter===id?'active':'')+'" data-filter="'+id+'" aria-pressed="'+(filter===id)+'"><span class="ic '+tone+'">'+svg(icon,21)+'</span><span><small>'+label+'</small><b>'+n+(m?'<span class="detail">'+m+'</span>':'')+'</b></span></button>').join('')
}
function finder(){
 by('finder').innerHTML='<div class="row"><h3>'+d().queue+'</h3><span class="count" id="count"></span></div><label class="search">'+svg('search',16)+'<input type="search" id="search" placeholder="Search '+d().subject+'" value="'+esc(term)+'" aria-label="Search '+d().subject+'"></label>'
 by('search').oninput=e=>{term=e.target.value;tab='checks';list();review()}
}
function list(){
 const items=visible(),s=by('list').scrollTop
 if(!items.some(x=>x.r.id===selected)){selected=items[0]?.r.id||'';tab='checks'}
 by('count').textContent=items.length+' of '+rows.length
 by('list').innerHTML=items.map(x=>{
   const {r,a}=x, cats={'Solar & storage':['sun','warn'],'EV charging':['bolt','cool'],'Property services':['home',''],'Groundworks':['layers','plain']}
   const [ic,tone]=cats[a.model.label]||[d().icon,'plain']
   const sub=mode==='ops'?a.subtitle+' · '+r.subject:r.subject
   const ref=mode==='editorial'?r.meta:r.id
   return '<button class="cell '+(r.id===selected?'selected':'')+'" data-case="'+esc(r.id)+'" aria-pressed="'+(r.id===selected)+'"><span class="ic '+tone+'">'+svg(ic,18)+'</span><span class="content"><span class="row"><strong>'+esc(showName(x))+'</strong>'+(mode==='ops'?'<b>'+money(a.amount)+'</b>':'')+'</span><span class="sub">'+esc(sub)+'</span><span class="row">'+tag(x.status,x.tone)+'<span class="ref">'+esc(ref)+'</span></span></span></button>'
 }).join('')||'<div class="blank">No matching records.<br>'+btn('clear','Show all')+'</div>'
 by('list').scrollTop=s
}
function explain(a) {
 const m=a.model,which=mode==='support'?'Intent influences which guide is retrieved. Separate policy checks can block a reply.':mode==='ops'?'The predicted trade is a filing suggestion. Only registered evidence and your decision can approve a record.':'The topic suggestion is independent of the source comparison. A person must verify the original reporting.'
 return '<details class="model"><summary>'+svg('branch',15)+'<span>'+d().team+' &nbsp; <b>'+esc(m.known?m.label:'Unclassified')+'</b></span>'+svg('down',15)+'</summary><p>The local classifier compared this text with '+m.count+' labelled examples. '+(m.known?'Matching terms include '+esc(m.cues.join(', '))+'.':'The evidence was too weak or ambiguous.')+' Text similarity '+Math.round(m.score*100)+'% is a comparison score, not a probability. '+which+'</p></details>'
}
function callout(tone,name,copy){
 return '<div class="reason '+tone+'">'+svg(tone==='plain'?'log':tone,20)+'<div><strong>'+esc(name)+'</strong><p>'+esc(copy)+'</p></div></div>'
}
function checks(x) {
 const {r,a,tone}=x
 const bad=a.checks.filter(c=>c.state!=='pass'),pass=a.checks.filter(c=>c.state==='pass')
 const heading=mode==='ops'&&bad[0]?.label==='Order value'?'Invoice and order totals differ':bad.length?bad.length===1?bad[0].label+' needs attention':bad.length+' checks need attention':mode==='ops'?'Ready to request approval':'Ready for human review'
 const info=x.done?callout(tone,'Decision recorded · '+x.status,finalWord(r.status)):r.status==='requested'&&a.canApprove?callout('cool','Waiting for a local decision','Review the order, receipt and invoice below. No request has been sent externally.'):callout(tone,heading,a.summary)
 const facts=mode==='ops'?a.facts.filter(f=>['Purchase order','Order total','Receipt','Invoice date'].includes(f.label)):a.facts
 return info+'<div class="facts">'+facts.map(f=>'<div><small>'+esc(f.label)+'</small><strong>'+esc(f.value)+'</strong></div>').join('')+'</div>'+
 '<div class="row hline"><h3>Evidence checks <span class="muted" style="font-size:12px;font-weight:500;margin-left:6px">'+pass.length+' of '+a.checks.length+' passed</span></h3><button id="expand" data-cmd="expand" class="mini">Expand all</button></div><div class="checks">'+[...bad,...pass].map((c,i)=>'<details class="check '+c.state+'" '+(i===0&&c.state!=='pass'?'open':'')+'><summary>'+svg(c.state,16)+esc(c.label)+svg('down',14)+'</summary><p>'+esc(c.detail)+'</p></details>').join('')+'</div>'+explain(a)
}
function sourceTab(x){
 const {r,a}=x,isBill=mode==='ops'
 return '<div class="row"><h3>'+(isBill?'Original invoice':mode==='support'?'Customer message':'Reference notes and original draft')+'</h3>'+btn('variant','Edit a copy','pen')+'</div><div class="textbox plainText">'+esc(r.text)+'</div><p class="fine">'+(isBill?'The trusted register is fixed. Editing a copy cannot change the original amount or the order.':mode==='support'?'Use fictional tickets only. Sensitive or uncertain requests go to a reviewer.':'Only supplied notes are checked. Paraphrases may require manual comparison.')+'</p>'+(isBill?'<div class="facts">'+a.facts.map(f=>'<div><small>'+esc(f.label)+'</small><strong>'+esc(f.value)+'</strong></div>').join('')+'</div>':'')
}
function draftTab(x){
 const {a}=x
 const heading=mode==='ops'?(a.canApprove?'Approval request':'Exception note'):mode==='editorial'?'Source-based suggestion':(a.canApprove?'Suggested reply':'Internal handover')
 return '<div class="row"><h3>'+heading+'</h3>'+btn('copy','Copy text','copy')+'</div><div id="draftText" class="textbox plainText">'+esc(a.draft)+'</div><p class="muted">'+(mode==='editorial'?'This assembles the supplied facts and quotation into plain text. Confirm the sources independently and check the WordPress preview.':mode==='ops'?'For local review by the '+esc(a.owner.toLowerCase())+'. No one is contacted.':'Review against the product guide. No reply has been sent.')+'</p>'+(mode==='editorial'&&a.source&&a.draft&&!a.canApprove&&(a.source.length+a.draft.length+20<=10000)?'<div style="margin-top:14px">'+btn('correct','Recheck suggested copy','pass')+'</div>':'')
}
function finalWord(s){return s==='approved'?(mode==='ops'?'Added to the simulated approval register. No payment was made.':mode==='support'?'Reply approved locally. No message was sent.':'Draft approved locally. Nothing was published.'):s==='routed'?'Referred to the named reviewer in this demo. Nobody was contacted.':'The request was declined locally. No payment was made.'}
function decision(x){
 const {a,r}=x,allowed=Engine.permitted(mode,r,a)
 const actionNames={request:'Request approval',approve:mode==='ops'?'Record approval':mode==='support'?'Approve reply':'Approve draft',reject:'Decline',route:mode==='ops'?'Refer for review':mode==='editorial'?'Refer to editor':'Escalate'}
 const trigger=allowed.includes('approve')?'approve':allowed.includes('request')?'request':'route'
 const buttons=x.done?btn('register','View log','log')+btn('next','Next open','arrow','primary'):(allowed.includes('reject')?btn('reject','Decline','','danger'):allowed.length>1?btn('route','Refer'):'')+btn(trigger,actionNames[trigger],trigger==='approve'?'pass':'arrow','primary')
 return '<div class="decision"><div><small class="fine">'+(x.done?'Recorded for':'Reviewer')+'</small><strong>'+esc(a.owner)+'</strong></div><div class="actions">'+buttons+'</div></div>'
}
function review(){
 const x=here()
 if(!x){by('review').innerHTML='<div class="blank">Select a record to see its checks and draft.</div>';return}
 const {r,a}=x,op=mode==='ops',ed=mode==='editorial'
 const tabs=[['checks','Review'],['source',d().src],['draft',mode==='support'&&!a.canApprove?'Handover':d().draft]]
 const title=ed?r.subject:op?a.title:r.subject
 const sub=ed?a.title:op?r.subject+' · '+a.subtitle:r.name+' · '+r.meta
 by('review').innerHTML='<div class="casehead"><button id="back" data-cmd="back">'+svg('back',15)+'Back to queue</button><div class="row"><div><span class="eyebrow">'+esc(ed?r.name:r.id)+'</span><div class="title">'+esc(title)+'</div><p class="subject">'+esc(sub)+'</p></div><div class="headPrice">'+(op?'<div>'+money(a.amount)+'</div>':'')+tag(x.status,x.tone)+'</div></div><div class="tabs" aria-label="Case details">'+tabs.map(([id,label])=>'<button class="'+(tab===id?'active':'')+'" data-tab="'+id+'" aria-pressed="'+(tab===id)+'">'+label+'</button>').join('')+'</div></div>'+
 '<div class="body">'+(tab==='checks'?checks(x):tab==='source'?sourceTab(x):draftTab(x))+'</div>'+decision(x)
}
function render(){refresh();header();metrics();finder();list();review()}
function resetView(){by('toast').classList.remove('live');filter='all';term='';selected='';tab='checks';document.body.classList.remove('reading');render();window.scrollTo(0,0)}
function read(id){
 by('toast').classList.remove('live')
 if(!document.body.classList.contains('reading'))scrollBefore=window.scrollY
 selected=id;tab='checks'
 document.querySelectorAll('.cell').forEach(el=>{const yes=el.dataset.case===id;el.classList.toggle('selected',yes);el.setAttribute('aria-pressed',String(yes))})
 if(mobile.matches){document.body.classList.add('reading');window.scrollTo(0,0)}
 review()
 if(mobile.matches)by('back').focus({preventScroll:true})
 else if(by('review').getBoundingClientRect().top<0)by('review').scrollIntoView({block:'start'})
}
function back(){document.body.classList.remove('reading');window.scrollTo(0,scrollBefore);document.querySelector('.cell.selected')?.focus({preventScroll:true})}
const dlg=by('dialog')
function modal(title,html,buttons='',wide=false){
 dlg.className=wide?'wide':''
 dlg.innerHTML='<div class="modalhead"><h2 id="dialogTitle">'+esc(title)+'</h2><button data-cmd="cancel" aria-label="Close">'+svg('close',19)+'</button></div><div class="contentarea">'+html+'<div id="err" role="alert"></div></div>'+(buttons?'<div class="modalfoot">'+buttons+'</div>':'')
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
}
function dismiss(){if(dlg.open)dlg.close()}
function error(s){if(dlg.open)by('err').textContent=s;else notify(s)}
const when=()=>new Date().toISOString()
function panel(){
 const info=mode==='ops'?'Ask “How much is over budget?” to find a £600 difference. Select INV-6231, request approval, then record a decision as the budget holder. Open the review log to inspect it. A repeat approval of the same order is blocked.':mode==='support'?'Open LC-241 and compare the draft with guide VID-01. Switch to LC-246 for a billing escalation. Add an unfamiliar ticket and see the model decline to make a confident match.':'Open Quayfern Ferries, inspect the figures and quotation, then recheck the suggested copy. This creates a separate draft, leaving the initial finding in place.'
 modal('How Daybook works','<h3>Try the '+esc(d().name.toLowerCase())+' demo</h3><p>'+esc(info)+'</p><h3>What the model does</h3><p>A compact text classifier learns from labelled examples inside this file. It suggests a work category, support intent or editorial desk. Open the category below the checks to see matching terms.</p><p>Rules compare records and apply the review policy. Drafts use trusted guides, templates or the supplied source text. There is no generative model or online service.</p><h3>What stays with you</h3><p>Every decision is a simulation. You act as both requester and reviewer. The app cannot pay, email or publish. The editorial comparison does not verify external facts.</p><p>Use fictional data only. '+(storeOK?'This tab keeps a session copy of your inputs and decisions. Reset a desk to remove its changes.':'Storage is unavailable. A refresh clears the current changes.')+' Export the review log to keep a separate record.</p><h3>Portfolio files</h3><p>The GitHub repository contains editable source, three n8n workflows and a separate Excel Office Script for Power Automate. They are independent examples and do not sync with this page.</p>',btn('cancel','Got it','','primary'))
}
function inputDialog(variant){
 if(data().records.length>=100)return notify('Export the log and reset the desk before adding more examples.')
 const help=mode==='ops'?'Use the invoice template. The demo checks the original intake, purchase order and receipt. New suppliers and changed amounts need manual verification.':mode==='support'?'Type an invented LumaClass question. Try captions, sign-in, invoicing or exporting a course. Keep any real contact details out.':'Keep the [Source] and [Draft] labels. Include the facts and approved byline. Use a fictional .example source link. Leave the draft blank to generate a suggestion.'
 modal(variant?'Edit a copy':d().new,'<p>'+esc(help)+'</p><label for="raw">Fictional '+d().noun+' text</label><textarea spellcheck="false" maxlength="10000" rows="11" id="raw"></textarea><div class="row" style="margin-top:10px"><button data-cmd="example" class="mini">Load example</button><span class="fine" style="margin:0">No uploads or external calls</span></div>',btn('cancel','Cancel')+btn('create','Analyse and add','plus','primary'))
 by('raw').value=variant?here().r.text:mode==='support'?'':template()
 by('raw').focus()
}
function template(){return Engine.pick(mode).cases[mode==='ops'?1:0].text}
function addRecord(text,from=''){
 text=text.trim()
 if(!text||text.length>10000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text))return error('Use 1 to 10,000 characters of plain fictional text.')
 if(data().records.length>=100)return error('The queue is full. Export and reset before adding another example.')
 const a=analyse(text)
 if((a.draft||'').length>8000)return error('Shorten the example before adding it to the review queue.')
 const id=({ops:'BILL',support:'CASE',editorial:'NEWS'})[mode]+'-'+String(++data().counter).padStart(3,'0')
 const name=mode==='ops'?a.title:mode==='support'?'Sample user':a.subtitle||'New source'
 const subject=mode==='ops'?(a.facts[0]?.value||'New invoice'):a.title
 const meta=mode==='ops'?a.subtitle:mode==='support'?'Added ticket':a.model.label
 data().records.unshift({id,text,name,subject,meta,status:'open'})
 data().log.push({mode,id,label:a.title,at:when(),status:'added',route:a.route,owner:a.owner,note:from?'Rechecked from '+from:'Manual example',amount:a.amount})
 save();dismiss();filter='all';term='';tab='checks';selected=id;render();by('list').scrollTop=0;read(id);notify('New '+d().noun+' checked. '+a.route+'.')
}
let pending=''
function ask(cmd){
 const x=here()
 if(!x||!Engine.permitted(mode,x.r,x.a).includes(cmd))return
 pending=cmd
 const a=x.a
 const name={route:'Refer to '+a.owner,request:'Request budget approval',reject:'Decline this request',approve:mode==='ops'?'Record budget holder approval':mode==='support'?'Approve this reply':'Approve this draft'}[cmd]
 const detail={route:'This logs a handover only. No message will be sent.',request:'This adds a local request for the budget holder. It does not grant approval.',reject:'This closes the request without approval.',approve:mode==='ops'?'You are now acting as the budget holder in this simulation. Confirm the evidence and amount. No payment will be made.':'You are the reviewer in this simulation. Nothing will be sent or published.'}[cmd]
 const confirmLabel={route:'Confirm referral',request:'Log request',reject:'Confirm decline',approve:'Confirm approval'}[cmd]
 modal(name,'<p>'+esc(detail)+'</p><h3>'+esc(a.title)+(mode==='ops'?' · '+money(a.amount):'')+'</h3><p class="muted">'+esc(x.r.id+' · '+a.owner)+'</p><div class="textbox plainText">'+esc(a.draft)+'</div><label for="note">Decision note '+(cmd==='reject'?'(required)':'(optional)')+'</label><textarea id="note" maxlength="400" rows="2" placeholder="Fictional details only"></textarea>',btn('cancel','Cancel')+btn('confirm',confirmLabel,'',cmd==='reject'?'danger':'primary'))
}
function confirm(){
 const x=here(),note=by('note').value.trim()
 if(pending==='reject'&&!note)return error('Add the reason for declining the request.')
 const result=Engine.step(mode,x.r,pending,ledger(),when(),note)
 x.r.status=result.status
 if(closed(x.r))x.r.final=x.a
 data().log.push(result.entry);save();dismiss()
 filter='all';term='';tab='checks';render();read(x.r.id)
 notify(result.status==='requested'?'Budget approval requested in this demo.':finalWord(result.status))
}
function packet(){
 return {version:1,items:rows.map(({r,a})=>({id:r.id,desk:mode,subject:a.title||r.subject||r.id,route:a.route,owner:a.owner,status:r.status,amountPence:a.amount??null,issue:a.summary,action:a.draft}))}
}
function register(){
 const note=mode==='ops'?'<div class="reason"><div><strong>'+money(ledger().reduce((s,e)=>s+e.amount,0))+' approved in this simulation</strong><p>'+ledger().length+' approval'+(ledger().length===1?'':'s')+' recorded. No payments have been made.</p></div></div>':''
 const entries=data().log.slice().reverse().map(e=>'<tr><td>'+esc(e.id)+'<span class="fine">'+esc(e.label)+'</span></td><td>'+esc(stateKeys[e.status]||'Added')+'<span class="fine">'+esc(e.owner)+'</span></td>'+(mode==='ops'?'<td>'+money(e.amount)+'</td>':'')+'<td>'+esc(e.note||'—')+'</td><td>'+esc(new Date(e.at).toLocaleString('en-GB'))+'</td></tr>').join('')
 const table=entries?'<div class="tablebox"><table><thead><tr><th>Record</th><th>Activity</th>'+(mode==='ops'?'<th>Value</th>':'')+'<th>Note</th><th>Local time</th></tr></thead><tbody>'+entries+'</tbody></table></div>':'<p class="blank">No decisions yet. Review a record to add the first entry.</p>'
 modal(d().name+' · Review log',note+table+'<p class="fine">The CSV records activity on this desk. Queue JSON exports all '+rows.length+' current records for the Excel script, including the proposed actions. Only use fictional data.</p>',(entries?btn('csv','Activity CSV','download'):'')+btn('packet','Queue JSON','download')+btn('cancel','Close','','primary'),true)
}
function download(name,string,mime){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([string],{type:mime}));a.download='Daybook-'+mode+'-'+name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function csv(){
 const cell=v=>{let t=String(v??'');if(/^[\s\u200B-\u200F\u202A-\u202E\u2060-\u206F]*[+=@'\-]/.test(t))t='[literal] '+t;return '"'+t.replace(/"/g,'""')+'"'}
 const keys=['at','id','mode','label','po','amount','route','status','owner','note']
 const header=['UTC time','ID','Desk','Title','PO','GBP pence','Original routing','Decision','Reviewer role','Note']
 const table=[header,...data().log.map(e=>keys.map(k=>e[k]))]
 download('log.csv','\uFEFF'+table.map(row=>row.map(cell).join(',')).join('\r\n'),'text/csv;charset=utf-8')
}
async function copy(){
 const node=by('draftText')
 try{await navigator.clipboard.writeText(node.textContent);notify('Copied to the clipboard.')}
 catch{const range=document.createRange();range.selectNodeContents(node);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);notify('Text selected. Use Copy to save it.')}
}
const examples={
 ops:['How much is over budget?','Which invoices are on hold?','Find duplicates','Any missing receipts?','What can I approve?','What is already approved?'],
 support:['Which tickets need escalation?','Which tickets concern privacy?','Show captions','Which replies are ready?'],
 editorial:['Which quotes are wrong?','What needs attention?','Which drafts are ready?','Show transport']
}
function askDesk(){
 modal('Ask Daybook','<p class="muted">Search the full '+esc(d().name.toLowerCase())+' queue. Ask about a status, category or reference.</p><div class="prompt"><input class="field" id="query" maxlength="220" aria-label="Question about this desk" placeholder="Ask about these records…">'+btn('runQuery','Ask','arrow','primary')+'</div><div class="chips">'+examples[mode].map((s,i)=>'<button data-prompt="'+i+'">'+esc(s)+'</button>').join('')+'</div><div aria-live="polite" id="answer"></div><p class="fine">Read-only. A local text model selects a lookup. The results come directly from the current queue, including any copies you add.</p>', '',false)
 by('query').focus()
 by('query').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();runQuery()}}
}
function runQuery(){
 const q=by('query').value
 const a=Lookup.ask(mode,q,rows)
 by('answer').innerHTML='<h3>'+esc(a.title)+'</h3><p>'+esc(a.detail)+'</p>'+a.items.map(x=>'<button class="answerRow" data-result="'+esc(x.r.id)+'"><span><strong>'+esc(x.r.id+' · '+x.a.title)+'</strong><span class="fine">'+esc(x.status)+' · '+esc(x.done?finalWord(x.r.status):x.a.summary)+'</span></span>'+svg('arrow')+'</button>').join('')+'<span class="fine">'+esc(a.method)+'</span>'
}

const commands={
 ask:askDesk,runQuery,
 cancel:dismiss,clear:resetView,back,copy,register,csv,packet:()=>download('queue.json',JSON.stringify(packet(),null,2),'application/json'),
 expand:()=>{const all=[...document.querySelectorAll('.check')],open=all.some(c=>!c.open);all.forEach(c=>c.open=open);by('expand').textContent=open?'Collapse all':'Expand all'},
 add:()=>inputDialog(false),variant:()=>inputDialog(true),example:()=>{by('raw').value=template();by('raw').focus()},create:()=>addRecord(by('raw').value),
 correct:()=>{const x=here();addRecord('[Source]\n'+x.a.source+'\n\n[Draft]\n'+x.a.draft,x.r.id)},
 request:()=>ask('request'),reject:()=>ask('reject'),approve:()=>ask('approve'),route:()=>ask('route'),confirm,
 next:()=>{const x=rows.find(y=>!y.done);if(x)read(x.r.id);else register()},
 reset:()=>{db[mode]=fresh(mode);save();dismiss();resetView();notify('Original cases restored for this desk.')}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 const {desk,case:id,tab:t,filter:f,cmd}=b.dataset
 try{
  if(b.dataset.prompt!==undefined){by('query').value=examples[mode][Number(b.dataset.prompt)];runQuery()}
  else if(b.dataset.result){dismiss();filter='all';term='';selected=b.dataset.result;render();read(selected);document.querySelector('.cell.selected')?.scrollIntoView({block:'nearest'})}
  else if(desk){mode=desk;resetView()}
  else if(f){filter=f;term='';tab='checks';by('search').value='';metrics();list();review();by('list').scrollTop=0}
  else if(id)read(id)
  else if(t){tab=t;review();document.querySelector('[data-tab="'+t+'"]').focus({preventScroll:true})}
  else if(cmd&&Object.hasOwn(commands,cmd))commands[cmd]()
  else if(b.id==='guide')panel()
  else if(b.id==='reset')modal('Reset this desk?','<p>This clears added examples, local decisions and notes for '+esc(d().name)+'. The other two desks are unchanged.</p>',btn('cancel','Keep changes')+btn('reset','Reset desk','','danger'))
 }catch(errorCaught){error(errorCaught.message||'Check the input and try again.')}
})
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!dlg.open&&document.body.classList.contains('reading'))back()})
render()
})()
