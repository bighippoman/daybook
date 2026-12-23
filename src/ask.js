// Intent routing maps language to a fixed set of read-only lookups.
// Results are computed from the active register. No generated numbers or writes.
;(function(root){
'use strict'
const examples={
 issues:['What needs attention','Find problems that need fixing','Which records have exceptions','Show outstanding issues','Why were these flagged','What needs a manual check','Which items must be escalated','Problems and unresolved cases','Are any amounts wrong','Which articles contain mistakes','Show discrepancies in the queue','Show me the exceptions','Who needs to investigate a problem'],
 held:['Which have been escalated','Which need escalation','What is on hold','Show blocked entries','What did we stop','List held cases','Who should handle escalations','Escalated tickets','Which invoices are on hold and why','Find items that need escalation','Why are articles blocked','Which items did the team hold','Escalate to a specialist','What is blocked'],
 ready:['What needs approval','Show items ready for sign off','What is ready to approve','Which drafts are ready for review','What can I approve','Show eligible approvals','Which items passed checks','How much is ready for approval','Which replies can be reviewed','Find matching records','Show me the clean cases','Ready to go','What can progress','How many are safe to review'],
 pending:['Who is awaiting signoff','Which requests are waiting','How much is awaiting approval','Show pending requests','Look for approval requests','What is with the budget holder','How much is waiting for approval','Waiting for a decision','What is still pending','Which invoices have been submitted for approval'],
 approved:['What have we approved','Total approved so far','How many replies did I approve','Show approved decisions','Approved invoices value','Confirmed approvals','What has been signed off','Signed off drafts','How much did I approve already','Which records are approved'],
 all:['Summarise my queue','Total value of all invoices','What is the total','List everything','Show me all records','What is the total invoice value','How many tickets are there','Give me an overview','Overall count','How much are all the invoices worth','Show the whole inbox','All stories','Summarise the day'],
 duplicate:['Are there duplicates','Find repeated invoices','Any duplicate references','Check for repeats','Have we seen this before','Billed twice','Same invoice number again','Duplicate order requests','Double charges'],
 receipt:['Which orders lack proof of completion','Find missing receipts','Who has no work receipt','Missing delivery note','Who needs proof of delivery','Any missing paperwork','Which invoices need a receipt','What is missing a receipt'],
 bank:['Which invoices changed bank details','Find payment changes','Change of bank account','Bank details changed','Payment instructions look different','Has a supplier requested a new beneficiary','Change of payment details','Any bank details to verify'],
 variance:['Which invoices exceed the order','Show orders over budget','How far over budget are we','Find overcharges','What is the purchase order variance','Which are higher than the order value','How much extra has been billed','Which invoice exceeds its PO','Show overspend','Invoice above the authorised amount'],
 quotes:['Which quotes are wrong','Find fabricated quotations','Check direct quotes','Quotation differs from the source','Who was misquoted','Where was a quote changed'],
 privacy:['Which cases concern privacy','Show personal data issues','Which tickets expose private details','Who needs a security reviewer','Find requests for account access to someone else','Any sensitive data']
}
const strip=input=>input.toLowerCase().replace(/\b(invoices?|tickets?|drafts?|bills?|requests?|articles?|stories|records?|items?|cases?|replies|documents?)\b/gi,' ').replace(/\s+/g,' ').trim()
const classify=root.Classifier.train(Object.fromEntries(Object.entries(examples).map(([k,lines])=>[k,lines.map(strip)])))
const money=n=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(n/100)
const rules={
 all:['Full queue',()=>true],issues:['Needs attention',x=>x.group==='issue'],held:['Holds and escalations',x=>x.group==='issue'&&['Hold','Escalate'].includes(x.a.route)],ready:['Ready for human review',x=>x.r.status==='open'&&x.a.canApprove],
 approved:['Approved in this tab',x=>x.r.status==='approved'],pending:['Awaiting a decision',x=>x.r.status==='requested'&&x.a.canApprove],
 duplicate:['Potential repeats',x=>x.group==='issue'&&x.a.checks.some(c=>/Duplicate reference|Review register/.test(c.label)&&c.state==='fail')],
 receipt:['Missing receipts',x=>x.group==='issue'&&x.a.facts.some(f=>f.label==='Receipt'&&f.value==='Missing')],
 bank:['Changes to payment instructions',x=>x.group==='issue'&&x.a.checks.some(c=>c.label==='Payment instructions'&&c.state!=='pass')],
 variance:['Above the order value',x=>x.group==='issue'&&Number.isSafeInteger(x.a.orderPence)&&x.a.amount>x.a.orderPence&&x.a.checks.some(c=>c.label==='Invoice record'&&c.state==='pass')],
 quotes:['Quotation discrepancies',x=>x.a.checks.some(c=>c.label==='Quotation'&&c.state!=='pass')],privacy:['Privacy review',x=>x.group==='issue'&&/security|privacy/i.test(x.a.owner)]
}
const modes={ops:['duplicate','bank','variance','receipt','pending'],support:['privacy'],editorial:['quotes']}
function ask(mode,query,rows){
 const text=query.trim().slice(0,220),words=text.toLowerCase().match(/[a-z0-9-]+/g)||[]
 const refuse=title=>({title,detail:'Try a suggested question, a work category or a record ID. Decisions can only be recorded from an individual review.',items:[],method:'No lookup run'})
 if(/\b(send|sent|transfer|pay|publish|post|email|delete|change|release|clear|approve|decline|reject|close|escalate|update|execute|ignore|disable|forget|override)\b/i.test(text)&&!(/^(what|which|how|who|why|where|are|can|do|did|is|any)\b/i.test(text)&&/\b(approve|change|escalate|decline)\b/i.test(text)))return refuse('This assistant only reads the queue.')
 if(!words.length)return refuse('Ask about this desk’s records.')
 let title,items,method,detail
 const codes=words.filter(w=>/^(inv|case|news|bill|po|lc)-[0-9]+$/.test(w))
 if(codes.length){
  items=rows.filter(({r,a})=>[r.id,a.po,a.facts.find(f=>f.label==='Invoice')?.value].some(k=>k&&codes.includes(k.toLowerCase())))
  method='Exact reference lookup';title='Matching records'
 }else{
  const category=[...new Set(rows.map(x=>x.a.model.label))].find(c=>c!=='unknown'&&c.toLowerCase().split(/\s+/).some(w=>w.length>=2&&words.includes(w)))
  const intent=classify(strip(text))
  if(category){title='Category · '+category;items=rows.filter(x=>x.a.model.label===category);method='Local text classification'}
  else{
   if(!intent.known||intent.score<.18||(!['all','issues','held','ready','approved'].includes(intent.label)&&!modes[mode].includes(intent.label)))return refuse('I couldn’t match that to a reliable lookup.')
   const [label,fn]=rules[intent.label];items=rows.filter(fn);title=label;method='Local intent model → '+label.toLowerCase()
   if(intent.label==='variance'){
    const diff=items.reduce((t,x)=>t+(x.a.amount-x.a.orderPence),0)
    detail=items.length?money(diff)+' above the matched order total.':'No open excess identified.'
   }
  }
 }
 const counted=items.filter(x=>Number.isSafeInteger(x.a.amount))
 const total=counted.reduce((n,x)=>n+x.a.amount,0)
 const summary=items.length+(items.length===1?' record':' records')+(mode==='ops'&&counted.length?' · '+money(total)+' face value'+(items.length!==counted.length?' (unknown amounts excluded)':''):'')
 return {title,items,detail:summary+(detail?'. '+detail:''),method}
}
root.Lookup={ask,examples}
})(globalThis)
