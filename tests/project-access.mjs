import{chromium}from'playwright-core';import assert from'node:assert/strict';
const b=await chromium.launch({channel:'chrome'});
try{
 const p=await b.newPage({viewport:{width:390,height:844}});let total=0;
 for(const language of ['zh','en']){
  await p.goto('http://127.0.0.1:8778/'+(language==='en'?'en/':''),{waitUntil:'domcontentloaded'});
  const entries=await p.locator('[data-product]').evaluateAll(a=>a.map(x=>({id:x.dataset.product,href:x.href})));
  assert.ok(entries.length>=16);
  for(const {id,href} of entries){
   await p.goto(href,{waitUntil:'domcontentloaded'});assert.ok((await p.locator('h1').innerText()).length>0);
   assert.equal(await p.locator('html').getAttribute('lang'),language==='zh'?'zh-CN':'en');
   const links=await p.locator('.project-links a').evaluateAll(a=>a.map(x=>x.href));assert.ok(links.length>0&&links.every(h=>(h.startsWith('https://')||h.startsWith('http://127.0.0.1:8778/'))&&!h.includes('undefined')));
   if(['power','powvynote'].includes(id))assert.match(await p.locator('.notice').innerText(),language==='zh'?/安装/:/installation/);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);total++;
  }
 }
 console.log('PASS '+total+' bilingual standalone project pages, real entry links, setup notices and mobile overflow');
}finally{await b.close()}
