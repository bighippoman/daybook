async page=>{
 const documentHTML=await page.goto('http://127.0.0.1:8481/Daybook.html')
 const url=await page.evaluate(async content=>{const file=new Blob([content],{type:'text/html;charset=utf-8'});return await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(file)})},await documentHTML.text())
 const second=await page.context().newPage()
 try{
 await page.context().setOffline(true)
 await second.goto(url,{waitUntil:"domcontentloaded",timeout:5500})
 const result=[await second.title(),await second.locator('.cell').count()]
 await second.locator('[data-cmd="ask"]').click({timeout:1500})
 await second.locator('[data-prompt="0"]').click({timeout:1500})
 result.push((await second.locator('#answer').innerText()).includes("£600.00"))
 return result
 }finally{await page.context().setOffline(false);await second.close()}
}
