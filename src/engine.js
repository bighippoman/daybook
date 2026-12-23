// Shared by the offline page, test harness and n8n export.
;(function(root){
'use strict'
const pick=mode=>({ops:root.Ops,support:root.Support,editorial:root.Editorial})[mode]
function analyse(mode,text,ledger=[]) {
 if(!['ops','support','editorial'].includes(mode))throw Error('Unknown desk')
 text=String(text||'').trim()
 if(!text||text.length>10000)throw Error('Use 1 to 10,000 characters of fictional text.')
 const model=root.Classifier.predict(mode,text)
 const result=pick(mode).analyse(text,model)
 result.model=model
 if(mode==='ops'){
  if(result.canApprove && (!result.key||!result.po||!Number.isSafeInteger(result.amount)||result.amount<=0||result.checks.some(c=>c.state!=='pass'))){
   result.canApprove=false;result.route='Hold'
   result.summary='Approval blocked. This invoice needs a complete set of matching records.'
   result.draft='Please confirm the invoice, amount and matching receipt before requesting approval.'
  }
  if(ledger.some(e=>(e.key&&e.key===result.key)||(e.po&&e.po===result.po))){
   result.canApprove=false;result.route='Hold'
   result.checks.unshift({label:'Review register',state:'fail',detail:'A matching reference or order already has a local approval. Check the register before continuing.'})
   result.summary='Possible repeat charge. This supplier reference or purchase order is already approved.'
   result.draft='Please reconcile this invoice with the approved entries in the register. No further approval has been recorded.'
   result.owner='Accounts payable'
  }
 }
 if(mode==='support'&&!model.known){
  result.canApprove=false;result.route='Escalate'
 }
 return result
}
const permitted=(mode,record,report)=>{
 const state=record.status
 if(['approved','rejected','routed'].includes(state))return []
 if(state==='requested')return report.canApprove?['approve','reject']:['route','reject']
 if(!report.canApprove)return ['route']
 return mode==='ops'?['request','route']:['approve','route']
}
function step(mode,rec,event,ledger,now,note=''){
 const report=analyse(mode,rec.text,ledger)
 if(!permitted(mode,rec,report).includes(event))throw Error('This decision is not permitted. Recheck the current evidence.')
 const status={request:'requested',approve:'approved',reject:'rejected',route:'routed'}[event]
 const entry={id:rec.id,mode,status,at:now,owner:report.owner,note:String(note).slice(0,400),label:report.title,route:report.route}
 if(mode==='ops'){entry.key=report.key;entry.po=report.po;entry.amount=report.amount}
 return {status,entry}
}
root.Engine={pick,analyse,permitted,step}
})(globalThis)
