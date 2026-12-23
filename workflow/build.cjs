const fs=require('node:fs')
const path=require('node:path')
process.chdir(path.join(__dirname,'..'))
require('./../qa/load.cjs')
const source=n=>fs.readFileSync('src/'+n+'.js','utf8').trim()
const names={ops:'Invoice review',support:'Customer support',editorial:'Editorial checks'}
const blurb={
 ops:['Check orders & receipts','Use the invoice register to match supplier, amounts and evidence. Human sign-off is always required.','First example • INV-8042 exceeds the order by £600. INV-6231 has a receipt and a matching total.'],
 support:['Retrieve policy & draft','A guide must support the predicted intent. Private information, payment changes and uncertain matches go to a person.','First example • LC-241 uses the captions guide. LC-246 requires a billing specialist.'],
 editorial:['Check sources & quotations','Compare the article to the supplied record, flag unsupported details and assemble suggested copy from the source.','First example • Quayfern changes a figure and extends a quote. Only the supplied notes are checked.']
}
function build(mode){
 const nodes=[],connections={}
 const uuid=()=>require('crypto').randomUUID()
 function step(name,jsCode=null){
  const prev=nodes.at(-1)
  nodes.push({id:uuid(),name,type:jsCode?'n8n-nodes-base.code':'n8n-nodes-base.manualTrigger',typeVersion:jsCode?2:1,position:[nodes.length*248,300],parameters:jsCode?{mode:'runOnceForAllItems',jsCode}:{}})
  if(prev)connections[prev.name]={main:[[{node:name,type:'main',index:0}]]}
 }
 step('Start sample')
 step('Load fictional records','// Replace this array with your own synthetic text to test another case.\nconst batch = '+JSON.stringify(Engine.pick(mode).cases.map(c=>({id:c.id,text:c.text})),null,2)+';\nreturn batch.map(json=>({json}));')
 const apiName={ops:'Ops',support:'Support',editorial:'Editorial'}[mode]
 const wrap=s=>s.replaceAll('globalThis','context')
 step('Classify each record','const context={};\n'+wrap(source('model'))+'\ncontext.'+apiName+'={training:'+JSON.stringify(Engine.pick(mode).training||{})+'};\nreturn $input.all().map(({json:r})=>({json:{...r,intent:context.Classifier.predict('+JSON.stringify(mode)+',r.text)}}));')
 step(blurb[mode][0],'const context={};\n'+wrap(source(mode))+'\n'+wrap(source('engine'))+'\nreturn $input.all().map(({json:r})=>{context.Classifier={predict:()=>r.intent};const report=context.Engine.analyse('+JSON.stringify(mode)+',r.text);return {json:{id:r.id,report}}});')
 step('Prepare review queue',`// Human hand-off only. No approval, publication, payment or message is sent.
const items=$input.all().map(({json:{id,report:r}})=>({
id,desk:'${mode}',subject:r.title,route:r.route,owner:r.owner,status:'open',amountPence:r.amount??null,issue:r.summary,action:r.draft}));
const packet={version:1,items};
return [{json:{packetJson:JSON.stringify(packet),queue:items,diagnostics:$input.all().map(({json:{id,report}})=>({id,category:report.model.label,checks:report.checks,eligibleForReview:report.canApprove}))}}];`)
 function note(content,position,width,height,color){
  nodes.push({id:uuid(),type:'n8n-nodes-base.stickyNote',typeVersion:1,position,name:'Guide '+nodes.length,parameters:{content,width,height,color}})
 }
 note('## Daybook   /   '+names[mode]+'\n\nManual run with '+Engine.pick(mode).cases.length+' fictional inputs. No accounts or connected services.\n\n'+blurb[mode][2],[-40,48],1150,166,4)
 note('### 01   Try a variation\n\nEdit a text field in **Load fictional records**. Use synthetic data only. Execute the entire workflow again.',[-36,490],343,203,5)
 note('### 02   Read the evidence\n\n'+blurb[mode][1]+' See **diagnostics** on the last step.',[331,490],358,203,6)
 note('### 03   Keep a human in charge\n\nReview the queue. The **packetJson** field is the hand-off for the optional Excel script. Decisions are recorded separately.',[713,490],396,203,7)
 const flow={name:'Daybook / '+names[mode],nodes,connections,active:false,settings:{executionOrder:'v1',saveDataErrorExecution:'none',saveDataSuccessExecution:'none',saveManualExecutions:false,saveExecutionProgress:false},pinData:{},tags:[]}
 fs.mkdirSync('n8n',{recursive:true})
 fs.writeFileSync('n8n/'+mode+'.json',JSON.stringify(flow,null,2)+'\n')
}
Object.keys(names).forEach(build)
