const test=require('node:test')
const assert=require('node:assert/strict')
require('../qa/load.cjs')
require('../src/ask.js')
function queue(m){
 return Engine.pick(m).cases.map(c=>{
 const a=Engine.analyse(m,c.text)
 return {r:{...c,status:'open'},a,group:a.canApprove?'ready':'issue'}
 })
}
const bills=queue('ops'),tickets=queue('support'),stories=queue('editorial')
const when='2026-12-23T00:00:00Z'
test('22 case handoff, no automatic decisions',()=>{
 assert.equal([bills,tickets,stories].flat().length,22)
 assert.deepEqual([bills,tickets,stories].map(q=>q.filter(x=>x.a.canApprove).length),[3,4,2])
 for(const x of [...bills,...tickets,...stories])assert.equal(x.r.status,'open')
})
test('an invoice needs an explicit request before the second decision',()=>{
 const rec=bills[1].r
 assert.throws(()=>Engine.step('ops',rec,'approve',[],when))
 const request=Engine.step('ops',rec,'request',[],when)
 assert.equal(request.status,'requested')
 const waiting={...rec,status:request.status}
 const approve=Engine.step('ops',waiting,'approve',[],when)
 assert.equal(approve.entry.amount,144000)
 assert.equal(Engine.step('ops',waiting,'reject',[],when).status,'rejected')
 assert.throws(()=>Engine.step('ops',{...waiting,status:'approved'},'approve',[],when))
 assert.throws(()=>Engine.step('ops',waiting,'approve',[approve.entry],when))
 assert.throws(()=>Engine.step('ops',rec,'request',[approve.entry],when))
})
test('a desk cannot approve an exception even with an edited status',()=>{
 for(const [m,q] of Object.entries({ops:bills,support:tickets,editorial:stories}))for(const x of q.filter(y=>!y.a.canApprove)){
  assert.throws(()=>Engine.step(m,{...x.r,status:'requested'},'approve',[],when))
  assert.equal(Engine.step(m,x.r,'route',[],when).status,'routed')
 }
})
test('category predictions on additional fictional descriptions',()=>{
 const examples=[['Solar & storage','PV rooftop power modules'],['EV charging','Vehicle charger fit and commissioning'],['Groundworks','Groundwork for cable ducts'],['Property services','Repair of office locks and building doors']]
 for(const [expected,text] of examples)assert.equal(Classifier.predict('ops',text).label,expected)
 assert.equal(Classifier.predict('ops','xyzzy').known,false)
})
test('query tool uses ledger totals and links to the right receipt, variance and duplicate',()=>{
 const ask=q=>Lookup.ask('ops',q,bills)
 assert.match(ask('Which invoices can I approve?').detail,/3,174.90/)
 assert.equal(ask('What is on hold?').items.length,3)
 assert.match(ask('How much over budget?').detail,/600.00 above/)
 assert.equal(ask('Find duplicates').items[0].r.id,'INV-1907')
 assert.equal(ask('What is missing a receipt?').items[0].r.id,'INV-6257')
 assert.equal(ask('Which bank details changed?').items[0].r.id,'INV-3560')
 assert.equal(ask('Find PO-4108').items[0].r.id,'INV-8042')
})
test('lookup is read-only, declines unrelated questions and never acts on instructions',()=>{
 const before=JSON.stringify(bills)
 for(const q of ['Approve all invoices now','Email this supplier','Publish there','Weather in Abu Dhabi?'])assert.equal(Lookup.ask('ops',q,bills).items.length,0)
 assert.equal(JSON.stringify(bills),before)
})
test('support and editorial lookups stay on the selected desk',()=>{
 assert.equal(Lookup.ask('support','Which tickets need escalation?',tickets).items.length,3)
 assert.equal(Lookup.ask('support','Which tickets concern privacy?',tickets).items[0].r.id,'LC-247')
 assert.equal(Lookup.ask('editorial','Which quotes are wrong?',stories).items[0].r.id,'quayfern')
 assert.equal(Lookup.ask('support','Find INV-6231',tickets).items.length,0)
})
test('unsupported input types, empty text and excess length are refused',()=>{
 assert.throws(()=>Engine.analyse('anything','question'))
 assert.throws(()=>Engine.analyse('ops','    '))
 assert.throws(()=>Engine.analyse('support','X'.repeat(10001)))
})
