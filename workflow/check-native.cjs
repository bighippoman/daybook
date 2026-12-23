'use strict';
// Run from this package with Node 22 and n8n 1.123.111 on PATH, or set N8N_CLI.
// No persistent n8n profile is read or changed. Only run trusted sample workflows.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const {createHash} = require('node:crypto');
require('../qa/load.cjs');

const root = path.resolve(__dirname,'..');
const lab = path.join(root,'.lab');
const local = path.join(lab,'runtime','node_modules','.bin','n8n');
const cli = process.env.N8N_CLI ? path.resolve(process.env.N8N_CLI) : fs.existsSync(local) ? local : 'n8n';
fs.mkdirSync(lab,{recursive:true});
const scratch = fs.mkdtempSync(path.join(lab,'verify-'));
const env = {
  PATH: process.env.PATH, HOME: scratch, TMPDIR: scratch, N8N_USER_FOLDER: scratch,
  DB_TYPE:'sqlite', DB_SQLITE_DATABASE:'database.sqlite', N8N_LOG_LEVEL:'info',
  N8N_DIAGNOSTICS_ENABLED:'false', N8N_VERSION_NOTIFICATIONS_ENABLED:'false',
  N8N_TEMPLATES_ENABLED:'false', N8N_PERSONALIZATION_ENABLED:'false',
  N8N_COMMUNITY_PACKAGES_ENABLED:'false', N8N_LICENSE_AUTO_RENEW_ENABLED:'false',
  N8N_RUNNERS_ENABLED:'false', N8N_ENFORCE_SETTINGS_FILE_PERMISSIONS:'true',
  N8N_BLOCK_ENV_ACCESS_IN_NODE:'true', N8N_LISTEN_ADDRESS:'127.0.0.1'
};
function run(...args) {
  const child = spawnSync(cli,args,{cwd:scratch,env,encoding:'utf8',timeout:120000,maxBuffer:16*1024*1024});
  if(child.error) throw child.error;
  if(child.status!==0) throw Error('n8n '+args[0]+' failed ('+child.status+'): '+(child.stderr||child.stdout).slice(-1000));
  return child.stdout.trim();
}
function verify(mode,workflow) {
  const raw=run('execute','--id='+workflow.id,'--rawOutput');
  const start=raw.search(/^\{\s*$/m);
  assert.ok(start>=0,'No execution JSON: '+raw.slice(-300));
  const execution=JSON.parse(raw.slice(start,raw.lastIndexOf('}')+1));
  assert.equal(execution.finished,true, mode+' did not finish');
  const {runData,lastNodeExecuted,error}=execution.data.resultData;
  assert.ok(!error,mode+' execution failed');
  assert.equal(lastNodeExecuted,'Prepare review queue');
  const rows=name=>{
    assert.equal(runData[name]?.length,1,mode+' node missing or repeated: '+name);
    const node=runData[name][0];
    assert.equal(node.executionStatus,'success',name);
    return node.data.main[0].map(item=>item.json);
  };
  const samples=Engine.pick(mode).cases;
  const expected=samples.map(({text})=>Engine.analyse(mode,text));
  const input=samples.map(({id,text})=>({id,text}));
  assert.deepEqual(rows('Load fictional records'),input,mode+' sample input');
  assert.deepEqual(rows('Classify each record'),input.map((r,i)=>({...r,intent:expected[i].model})),mode+' predictions');
  const queue=expected.map((r,i)=>({
    id:samples[i].id,desk:mode,subject:r.title,route:r.route,owner:r.owner,status:'open',
    amountPence:r.amount??null,issue:r.summary,action:r.draft
  }));
  const diagnostics=expected.map((r,i)=>({
    id:samples[i].id,category:r.model.label,checks:r.checks,eligibleForReview:r.canApprove
  }));
  const outputs=rows(lastNodeExecuted);
  assert.equal(outputs.length,1);
  assert.deepEqual(outputs[0].queue,queue,mode+' review queue');
  assert.deepEqual(outputs[0].diagnostics,diagnostics,mode+' diagnostics');
  assert.deepEqual(JSON.parse(outputs[0].packetJson),{version:1,items:queue},mode+' Excel packet');
  const routes={};
  for(const {route} of queue) routes[route]=(routes[route]||0)+1;
  return {desk:mode,active:workflow.active,nodesExecuted:Object.keys(runData).length,
    records:samples.length,predictionsMatched:samples.length,queueRowsMatched:queue.length,
    diagnosticsMatched:diagnostics.length,packetMatched:true,routes};
}
function main(){
  const version=run('--version');
  assert.match(version,/^\d+\.\d+\.\d+$/);
  const input=path.join(scratch,'input');
  fs.mkdirSync(input);
  const modes=['ops','support','editorial'];
  const files=modes.map(mode=>{
    const file=path.join(root,'n8n',mode+'.json');
    const bytes=fs.readFileSync(file);
    const flow=JSON.parse(bytes);
    assert.equal(flow.active,false,mode+' must be inactive');
    for(const node of flow.nodes) {
      assert.ok(['n8n-nodes-base.manualTrigger','n8n-nodes-base.code','n8n-nodes-base.stickyNote'].includes(node.type));
      assert.ok(!node.credentials);
    }
    fs.writeFileSync(path.join(input,mode+'.json'),bytes);
    return {mode,name:flow.name,sha256:createHash('sha256').update(bytes).digest('hex')};
  });
  run('import:workflow','--separate','--input='+input);
  const exported=path.join(scratch,'export.json');
  run('export:workflow','--all','--output='+exported);
  const flows=JSON.parse(fs.readFileSync(exported,'utf8'));
  assert.equal(flows.length,files.length);
  const workflows=files.map(({mode,name,sha256})=>{
    const flow=flows.find(f=>f.name===name);
    assert.ok(flow?.id,mode+' not imported');
    assert.equal(flow.active,false,mode+' imported as active');
    const result=verify(mode,flow);
    console.log(mode+' — '+result.records+' records matched');
    return {...result,sha256};
  });
  const result={status:'pass',runtime:{n8n:version,node:process.versions.node,database:'isolated SQLite',execution:'CLI'},
    workflowsImported:flows.length,workflowsExecuted:workflows.length,
    recordsVerified:workflows.reduce((sum,w)=>sum+w.records,0),workflows};
  fs.writeFileSync(path.join(root,'qa','native-results.json'),JSON.stringify(result,null,2)+'\n');
}
try { main(); } finally { fs.rmSync(scratch,{recursive:true,force:true}); }
