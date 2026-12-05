import worker from '../../chat-api/worker.mjs';
const origin='https://powvy-site-chat.zhixuanlucasfeng.workers.dev';
export async function mockVerification(page){
 await page.route(origin+'/config',r=>r.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{siteKey:'public-test-key',localDev:false}}));
 await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',r=>r.fulfill({contentType:'text/javascript',body:`window.turnstile={render(mount,opts){const box=document.createElement('div');box.style.cssText='width:300px;height:65px';box.textContent='Test verification';mount.append(box);queueMicrotask(()=>opts.callback('test-'+opts.action));return 'widget';},remove(){}};`}));
}
export async function mockInboxAssets(page){
 await page.route(origin+'/inbox**',async route=>{const response=await worker.fetch(new Request(route.request().url()),{});await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()});});
}
