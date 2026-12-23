async page=>{
 const checks=[],ok=(name,condition)=>{if(!condition)throw Error(name);checks.push(name)}
 const errors=[]
 page.on('pageerror',err=>errors.push(String(err)))
 await page.goto('http://127.0.0.1:8481/Daybook.html')
 await page.evaluate(()=>sessionStorage.removeItem('daybook:workflow-demo:1'));await page.reload()
 const el=s=>page.locator(s)
 const click=s=>el(s).click({timeout:2000})
 const cmd=k=>click('[data-cmd="'+k+'"]'), getText=s=>el(s).innerText({timeout:1800}),select=id=>click('[data-case="'+id+'"]')
 const desk=k=>click('[data-desk="'+k+'"]')
 const dl=async (cmdId,name)=>{const p=page.waitForEvent('download',{timeout:2500}); await cmd(cmdId);const item=await p;await item.saveAs('qa/'+name)}
 const width=async(w,h=925)=>{await page.setViewportSize({width:w,height:h});ok('width '+w,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}
 await width(1420,1050)
 await page.screenshot({path:'qa/invoices.png'})
 ok('eight invoices',await el('.cell').count()===8)
 ok('hold blocks approval',await el('[data-cmd="request"]').count()===0)
 await cmd('ask');await click('[data-prompt="0"]')
 ok('over by £600',(await getText('#answer')).includes('£600.00'))
 await page.screenshot({path:'qa/ask.png'})
 await click('[data-result="INV-8042"]');await cmd('route');await el('#note').fill('Obtain variation');await cmd('confirm')
 ok('escalation',(await getText('.headPrice')).includes('Referred'))
 await click('[data-filter="ready"]');ok('three ready',await el('.cell').count()===3)
 await select('INV-6231');await cmd('request');await cmd('confirm')
 ok('pending',await el('[data-cmd="approve"]').count()===1)
 await cmd('approve');await el('#note').fill('=Formula guard');await cmd('confirm')
 await page.reload()
 ok('retains in tab',(await getText('[data-case="INV-6231"]')).includes('Approved'))
 await click('#hero [data-cmd="register"]')
 ok('review log records approval',(await getText('dialog')).includes('£1,440 approved'))
 await dl('csv','log.csv');await dl('packet','packet.json');await click('dialog .modalfoot [data-cmd="cancel"]')
 await cmd('add');await cmd('create')
 ok('copy blocked',(await getText('#review')).includes('Possible repeat charge'))
 await select('INV-1924');await cmd('request');await cmd('confirm');await cmd('reject');await cmd('confirm')
 ok('reason required',(await getText('#err')).includes('reason'))
 await el('#note').fill('Demo');await cmd('confirm');ok('record declined',(await getText('#review')).includes('Declined'))
 await click('#reset');await cmd('reset')
 ok('reset',await el('.cell').count()===8)
 await desk('support')
 await click('[data-tab="draft"]');ok('guide reply',(await getText('#draftText')).includes('Captions'))
 await cmd('approve');await cmd('confirm')
 await select('LC-246');ok('billing escalation',await el('[data-cmd="approve"]').count()===0)
 await cmd('add');await el('#raw').fill('How do I upload my .vtt captions file to the video?');await cmd('create')
 ok('new ticket',await el('.cell').count()===9)
 await cmd('add');await el('#raw').fill('Can I download another customer’s invoices?');await cmd('create')
 ok('another person blocked',await el('[data-cmd="approve"]').count()===0)
 await desk('editorial');await select('quayfern');await click('[data-tab="draft"]');await cmd('correct')
 ok('corrected draft',await el('[data-cmd="approve"]').count()===1)
 await cmd('approve');await cmd('confirm')
 await select('quayfern');ok('original held',await el('[data-cmd="approve"]').count()===0)
 await click('#reset');await cmd('reset');await desk('support');await click('#reset');await cmd('reset')
 for(const w of [1280,1024,800,760,390,320]){
  await width(w)
  for (const m of ['ops','support','editorial']){
   await desk(m);await el('.cell').first().click()
   if(w===390&&m==='ops')await page.screenshot({path:'qa/mobile.png'})
   for(const tab of ['checks','source','draft']){
    await click('[data-tab="'+tab+'"]')
    ok(w+' '+m+' '+tab,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   }
  }
 }
 await width(1420,1040)
 await page.waitForTimeout(800)
 await desk('support');await click('[data-tab="draft"]');await page.screenshot({path:'qa/support.png'})
 await desk('editorial');await page.screenshot({path:'qa/editorial.png'})
 await desk('ops');await page.evaluate(()=>sessionStorage.removeItem('daybook:workflow-demo:1'))
 ok('no page errors',!errors.length)
 return {count:checks.length,errors}
}
