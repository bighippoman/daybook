// A tiny supervised text classifier. Vectorise the training set once, then
// compare the input with each class centroid and its nearest example.
;(function(root) {
'use strict'
const trades = {
 'Solar & storage': [
 'Clean roof mounted photovoltaic modules and panels','Supply solar PV equipment for array','Sunlight generation meter inspection','Battery storage replacement power pack','Solar farm annual panel cleaning','Solar panels and inverter installation','Install photovoltaic solar generator','Replace solar power inverter on roof','Battery maintenance on solar energy storage system','PV module testing and commissioning','Energy generation and solar repairs','Battery protection inspection at solar site','PV inverter repair and inspection','Panel maintenance and rooftop system test'],
 'EV charging': [
 'New charge point installation','Electric vehicle bay signage','EV charger tests and cable repairs','Vehicle charging hub commissioning','Two EV chargers fitted for fleet','Maintain public charging station','Replace broken chargepoint cable','EV rapid charger replacement connector','Install electric car charging sockets','Charge point service and charging bay checks','Refit EV station chargers and infrastructure','EV charger maintenance visit','Wallbox installation for electric vehicles','Replace charging pedestal at car park'],
 'Groundworks':['Cable trench and excavation','Civil engineering drainage work','Resurface parking area and repair pavement','Road reinstatement after ducts fitted','Concrete foundation and earthworks','Repair asphalt paving','Trench repairs and cable ducts','Reinstate paths after digging','Kerb installation and utility pipes','Digging and trench safety checks'],
 'Property services':['Heat pump and boiler repairs','Domestic pump servicing and heating controls',
 'Lift maintenance and building services','Inspect commercial property and repair doors','Repair leaking roof at building','Routine facilities maintenance service','Fire alarm testing and safety check','Communal cleaning for office building','Boiler and heating service','Plumbing and leak inspection at apartment','Replace access control and locks','Drainage clearance for property','Air conditioning service at offices','Grounds and garden maintenance','Emergency lighting check in stairwell','Estate property repairs and management','Window cleaning on commercial premises','Refurbishment of reception area','Cleaning contract and caretaker services']
}
const skip = new Set(('be a an the are was it and can could i im our will you we of on only from do does need in to my me this how why have too when still at with or if so would into out has not for your please any hi is what help should that there they here as us but get using want today again thanks by where after without am some user all one two').split(' '))
function tokens(input) {
 const words=(input.toLowerCase().normalize('NFKD').replace(/['’]/g,'').match(/[a-z0-9]{2,}/g)||[])
 const clean=words.filter(t=>!skip.has(t)&&!/^\d+$/.test(t)).map(t=>t.length>4&&!t.endsWith('ss')?t.replace(/s$/,''):t)
 return [...clean,...clean.slice(1).map((t,i)=>clean[i]+' '+t)]
}
const add=(m,k,w=1)=>m.set(k,(m.get(k)||0)+w)
function norm(v) {
 let total=0
 for(const w of v.values()) total+=w*w
 const length=Math.sqrt(total)||1
 for(const [k,w] of v)v.set(k,w/length)
 return v
}
function dot(a,b){let r=0;for(const [k,w] of a)r+=w*(b.get(k)||0);return r}
function train(samples) {
 const df=new Map(),labels=Object.keys(samples),classes=[]
 let count=0
 for(const lines of Object.values(samples))for(const text of lines){
   count++;for(const word of new Set(tokens(text)))add(df,word)
 }
 const encode=text=>{
   const v=new Map()
   for(const t of tokens(text))if(df.has(t))add(v,t)
   for(const [t,f] of v)v.set(t,(1+Math.log(Math.min(f,3)))*(Math.log((count+1)/(1+df.get(t)))+1))
   return norm(v)
 }
 for(const label of labels) {
   const docs=samples[label].map(encode),centre=new Map()
   for(const v of docs)for(const [t,f] of v)add(centre,t,f)
   classes.push({label,docs,centre:norm(centre)})
 }
 return text=>{
   const v=encode(text), ranked=classes.map(({label,centre,docs})=>{
     const near=Math.max(...docs.map(x=>dot(v,x)))
     const similarity=.62*dot(v,centre)+.38*near
     const cues=Array.from(v.keys()).filter(t=>centre.has(t)&&!t.includes(' ')).sort((a,b)=>centre.get(b)*v.get(b)-centre.get(a)*v.get(a)).slice(0,5)
     return {label,similarity,cues}
   }).sort((a,b)=>b.similarity-a.similarity)
   const first=ranked[0],margin=first.similarity-ranked[1].similarity
   const known=first.similarity>.125 && margin>.042 && first.cues.length>0
   return {label:known?first.label:'unknown',score:first.similarity,margin,known,cues:known?first.cues:[],count}
 }
}
let models={}
function predict(mode,input) {
 const samples=mode==='ops'?trades:mode==='support'?root.Support.training:root.Editorial.training
 if(!models[mode])models[mode]=train(samples)
 let text=String(input).slice(0,10000)
 if(mode==='ops'){
   // Classify work described on the page, never infer money or identity from text similarity.
   const lines=text.split(/\r?\n/).filter(t=>/^(description|service|work|item|details|project|scope|supply)\b/i.test(t.trim()))
   text=lines.length?lines.join(' '):text
 }
 if(mode==='editorial')text=text.split(/\[draft\]/i)[0]
 return models[mode](text)
}
root.Classifier={predict,train,trades}
})(globalThis)
