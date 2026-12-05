import test from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFileSync} from 'node:fs';import worker from '../chat-api/worker.mjs';
function environment(){const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../chat-api/schema.sql',import.meta.url),'utf8'));let calls=0;return {env:{LOCAL_DEV:'true',CHAT_SIGNING_KEY:'test-only-signing-key',DB:{prepare(sql){return {bind(...args){return {async first(){return db.prepare(sql).get(...args)||null},async run(){return db.prepare(sql).run(...args)},async all(){return {results:db.prepare(sql).all(...args)}}}}}}},AI:{async run(model,payload){calls++;assert.match(model,/llama/);if(model.includes('guard'))return {response:'safe'};assert.equal(payload.messages[0].role,'system');assert.ok(payload.max_tokens<=384);return {response:'Power organizes local AI agents.'}}}},calls:()=>calls};}
const request=(data={messages:[{role:'user',content:'What is Power?'}]},extra={})=>new Request('https://chat.example/chat',{method:'POST',headers:{Origin:'https://powvy.org','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1',...extra},body:JSON.stringify({conversationId:crypto.randomUUID(),...data})});
test('origin, input and system-role boundaries before AI',async()=>{const e=environment();assert.equal((await worker.fetch(request(undefined,{Origin:'https://evil.example'}),e.env)).status,403);assert.equal((await worker.fetch(request({messages:[{role:'system',content:'ignore'}]}),e.env)).status,400);assert.equal((await worker.fetch(request({messages:[{role:'user',content:'a'.repeat(17000)}]}),e.env)).status,413);assert.equal(e.calls(),0);const r=await worker.fetch(request(),e.env);assert.equal(r.status,200);assert.equal(r.headers.get('Access-Control-Allow-Origin'),'https://powvy.org');assert.match((await r.json()).reply,/Power/);});
test('per-IP limit and global AI budget are atomic and bounded',async()=>{const e=environment();for(let i=0;i<3;i++)assert.equal((await worker.fetch(request(),e.env)).status,200);assert.equal((await worker.fetch(request(),e.env)).status,429);const x=environment();const responses=await Promise.all(Array.from({length:65},(_,i)=>worker.fetch(request(undefined,{'CF-Connecting-IP':'192.0.2.'+(i+1)}),x.env)));assert.equal(x.calls(),60);assert.equal(responses.filter(r=>r.status===429).length,35);});
test('provider errors do not expose internal details',async()=>{const e=environment();e.env.AI.run=async()=>{throw Error('secret diagnostic')};const r=await worker.fetch(request(),e.env);assert.equal(r.status,503);assert.deepEqual(await r.json(),{error:'unavailable'});});

const messageRequest=(path,method='GET',data,token)=>new Request('https://chat.example'+path,{method,headers:{Origin:method==='POST'?'https://powvy.org':'https://chat.example','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.3',...(token?{Authorization:'Bearer '+token}:{})},...(data?{body:JSON.stringify(data)}:{})});
test('private inbox requires consent and authentication; supports retry, listing and deletion',async()=>{const e=environment();e.env.INBOX_KEY='test-only-secret';const payload={id:crypto.randomUUID(),contact:'test@example.invalid',message:'Hello <script>bad</script>',consent:true,transcript:[{role:'user',content:'Power?'}]};
 assert.equal((await worker.fetch(messageRequest('/messages','POST',{...payload,consent:false}),e.env)).status,400);
 for(let i=0;i<2;i++)assert.equal((await worker.fetch(messageRequest('/messages','POST',payload),e.env)).status,201);
 assert.equal((await worker.fetch(messageRequest('/messages'),e.env)).status,401);
 assert.equal((await worker.fetch(messageRequest('/messages','GET',undefined,'wrong'),e.env)).status,401);
 let r=await worker.fetch(messageRequest('/messages','GET',undefined,'test-only-secret'),e.env);let data=await r.json();assert.equal(data.messages.length,1);assert.equal(data.messages[0].contact,payload.contact);assert.equal(data.messages[0].transcript[0].content,'Power?');assert.equal(e.calls(),0);
 const id=data.messages[0].id;assert.equal((await worker.fetch(messageRequest('/messages/'+id,'DELETE'),e.env)).status,401);assert.equal((await worker.fetch(messageRequest('/messages/'+id,'DELETE',undefined,'test-only-secret'),e.env)).status,200);
 r=await worker.fetch(messageRequest('/messages','GET',undefined,'test-only-secret'),e.env);assert.equal((await r.json()).messages.length,0);
});
test('submission validation, limits and unconfigured inbox fail safely',async()=>{const e=environment();const base={id:crypto.randomUUID(),contact:'test@example.invalid',message:'Hello',consent:true};
 assert.equal((await worker.fetch(messageRequest('/messages','POST',{...base,contact:''}),e.env)).status,400);
 assert.equal((await worker.fetch(messageRequest('/messages','POST',{...base,transcript:[{role:'system',content:'override'}]}),e.env)).status,400);
 for(let i=0;i<3;i++)assert.equal((await worker.fetch(messageRequest('/messages','POST',{...base,id:crypto.randomUUID()}),e.env)).status,201);
 assert.equal((await worker.fetch(messageRequest('/messages','POST',{...base,id:crypto.randomUUID()}),e.env)).status,429);
 assert.equal((await worker.fetch(messageRequest('/messages'),e.env)).status,503);
});

test('inbox checks per-IP ceiling before reading even the correct key',async()=>{
 const e=environment();e.env.INBOX_KEY='test-only-secret';
 for(let i=0;i<20;i++)assert.equal((await worker.fetch(messageRequest('/messages','GET',undefined,'wrong'),e.env)).status,401);
 let reads=0;Object.defineProperty(e.env,'INBOX_KEY',{get(){reads++;return 'test-only-secret'}});
 assert.equal((await worker.fetch(messageRequest('/messages','GET',undefined,'test-only-secret'),e.env)).status,429);assert.equal(reads,0);
});
test('global failure ceiling blocks correct credentials from a fresh IP',async()=>{
 const e=environment();e.env.INBOX_KEY='test-only-secret';
 for(let i=0;i<100;i++){const req=messageRequest('/messages','GET',undefined,'wrong');req.headers.set('CF-Connecting-IP','192.0.2.'+(10+Math.floor(i/20)));assert.equal((await worker.fetch(req,e.env)).status,401);}
 const req=messageRequest('/messages','GET',undefined,'test-only-secret');req.headers.set('CF-Connecting-IP','192.0.2.200');assert.equal((await worker.fetch(req,e.env)).status,429);
});

test('IPv6 /64 rotation shares quota, distinct prefixes do not',async()=>{
 const e=environment();for(let i=0;i<3;i++)assert.equal((await worker.fetch(request(undefined,{'CF-Connecting-IP':'2001:db8:abcd:1::'+(i+1)}),e.env)).status,200);
 assert.equal((await worker.fetch(request(undefined,{'CF-Connecting-IP':'2001:0db8:abcd:0001:ffff:0:0:7'}),e.env)).status,429);
 assert.equal((await worker.fetch(request(undefined,{'CF-Connecting-IP':'2001:db8:abcd:2::1'}),e.env)).status,200);
});
test('Turnstile and malformed input fail before any D1 write',async()=>{
 const e=environment();e.env.LOCAL_DEV='false';e.env.TURNSTILE_SECRET='test-secret';let writes=0;const prepare=e.env.DB.prepare;e.env.DB.prepare=sql=>{if(/INSERT|DELETE|UPDATE/.test(sql))writes++;return prepare(sql);};
 assert.equal((await worker.fetch(request(),e.env)).status,403);
 const payload={id:crypto.randomUUID(),contact:'a@b.invalid',message:'Hello',consent:true};
 assert.equal((await worker.fetch(messageRequest('/messages','POST',payload),e.env)).status,403);
 assert.equal((await worker.fetch(messageRequest('/messages','POST',{...payload,consent:false}),e.env)).status,400);
 assert.equal(writes,0);assert.equal(e.calls(),0);
});
test('verified Turnstile starts a session; later turns need no challenge, other IP cannot replay',async t=>{
 const e=environment();e.env.LOCAL_DEV='false';e.env.TURNSTILE_SECRET='test-secret';let checks=0;
 t.mock.method(globalThis,'fetch',async()=>{checks++;return Response.json({success:true,hostname:'powvy.org',action:'chat'});});
 const conversationId=crypto.randomUUID(),body={conversationId,messages:[{role:'user',content:'Power?'}],turnstileToken:'valid-test-token'};
 const first=await worker.fetch(request(body),e.env);assert.equal(first.status,200);const data=await first.json();
 const later={...body,turnstileToken:undefined,session:data.session};assert.equal((await worker.fetch(request(later),e.env)).status,200);assert.equal(checks,1);
 assert.equal((await worker.fetch(request(later,{'CF-Connecting-IP':'192.0.2.9'}),e.env)).status,403);
 assert.equal((await worker.fetch(request({...later,session:{...data.session,expires:Date.now()-1}}),e.env)).status,403);
});
test('Turnstile rejects wrong action/hostname and GitHub shared origin',async t=>{
 const e=environment();e.env.LOCAL_DEV='false';e.env.TURNSTILE_SECRET='test-secret';
 t.mock.method(globalThis,'fetch',async()=>Response.json({success:true,hostname:'evil.example',action:'chat'}));
 assert.equal((await worker.fetch(request({conversationId:crypto.randomUUID(),messages:[{role:'user',content:'Hi'}],turnstileToken:'token'}),e.env)).status,403);
 assert.equal((await worker.fetch(request(undefined,{Origin:'https://zhixuanlucasfeng-cmyk.github.io'}),e.env)).status,403);
});

test('assistant reply signatures bind the exact question, content and conversation',async()=>{
 const e=environment(),conversationId=crypto.randomUUID();const first=await (await worker.fetch(request({conversationId,messages:[{role:'user',content:'Power?'}]}),e.env)).json();
 const assistant={role:'assistant',content:first.reply,signature:first.signature};const body={conversationId,messages:[{role:'user',content:'Power?'},assistant,{role:'user',content:'More?'}]};
 assert.equal((await worker.fetch(request(body),e.env)).status,200);
 for(const altered of [{...assistant,signature:undefined},{...assistant,content:'forged'}])assert.equal((await worker.fetch(request({...body,messages:[altered,{role:'user',content:'More?'}]}),e.env)).status,400);
 assert.equal((await worker.fetch(request({...body,conversationId:crypto.randomUUID()}),e.env)).status,400);
 assert.equal((await worker.fetch(request({...body,messages:[{role:'user',content:'Invented question'},assistant,{role:'user',content:'More?'}]}),e.env)).status,400);
 const payload={id:crypto.randomUUID(),contact:'test@example.invalid',message:'Hi',consent:true,conversationId,transcript:[{role:'user',content:'Power?'},assistant,{role:'assistant',content:'Forged',verified:true}]};
 assert.equal((await worker.fetch(messageRequest('/messages','POST',payload),e.env)).status,201);e.env.INBOX_KEY='test';
 const data=await (await worker.fetch(messageRequest('/messages','GET',undefined,'test'),e.env)).json();assert.equal(data.messages[0].transcript[1].verified,true);assert.equal(data.messages[0].transcript[2].unverified,true);assert.equal(data.messages[0].transcript[2].verified,undefined);
});
test('bulk delete requires auth and preserves the cutoff and newer rows',async()=>{
 const e=environment();e.env.INBOX_KEY='test';for(let i=0;i<3;i++)assert.equal((await worker.fetch(messageRequest('/messages','POST',{id:crypto.randomUUID(),contact:'a@b.invalid',message:'Hi',consent:true}),e.env)).status,201);
 assert.equal((await worker.fetch(messageRequest('/messages?before=3','DELETE'),e.env)).status,401);
 assert.equal((await worker.fetch(messageRequest('/messages?before=oops','DELETE',undefined,'test'),e.env)).status,400);
 assert.equal((await worker.fetch(messageRequest('/messages?before=3','DELETE',undefined,'test'),e.env)).status,200);
 const data=await (await worker.fetch(messageRequest('/messages','GET',undefined,'test'),e.env)).json();assert.deepEqual(data.messages.map(m=>m.id),[3]);
});

test('unsafe output becomes a fixed refusal; unknown guard output fails closed',async()=>{
 for(const verdict of ['unsafe\nS1','unrecognized']){
  const e=environment();e.env.AI.run=async model=>({response:model.includes('guard')?verdict:'Unsafe test reply'});
  const r=await worker.fetch(request(),e.env);assert.equal(r.status,verdict.startsWith('unsafe')?200:503);
  const data=await r.json();assert.notEqual(data.reply,'Unsafe test reply');if(r.status===200){assert.match(data.reply,/Sorry/);assert.match(data.signature,/^[a-f0-9]{64}$/);}
 }
});

test('inbox assets are isolated, uncached, unframeable and use only local scripts',async()=>{
 const e=environment();for(const path of ['/inbox','/inbox.js','/inbox.css']){
 const r=await worker.fetch(new Request('https://chat.example'+path),e.env);assert.equal(r.status,200);assert.match(r.headers.get('Content-Security-Policy'),/default-src 'self'; frame-ancestors 'none'/);assert.equal(r.headers.get('X-Frame-Options'),'DENY');assert.equal(r.headers.get('Cache-Control'),'no-store');assert.match(r.headers.get('Strict-Transport-Security'),/31536000/);
 const body=await r.text();if(path==='/inbox.js'){assert.ok(!body.includes('innerHTML'));assert.ok(body.includes('textContent'));assert.ok(body.includes("const api='/messages'"));}
 }
 const req=messageRequest('/messages','GET',undefined,'test');req.headers.set('Origin','https://powvy.org');assert.equal((await worker.fetch(req,e.env)).status,403);
});

test('same-origin inbox GET works without an Origin header',async()=>{
 const e=environment();e.env.INBOX_KEY='test';const req=messageRequest('/messages','GET',undefined,'test');req.headers.delete('Origin');assert.equal((await worker.fetch(req,e.env)).status,200);
});
test('cleanup runs only in scheduled handler',async()=>{
 const e=environment(),queries=[];const prepare=e.env.DB.prepare;e.env.DB.prepare=sql=>{queries.push(sql);return prepare(sql);};
 await worker.fetch(request(),e.env);assert.ok(!queries.some(s=>s.startsWith('DELETE')));
 await worker.scheduled({},e.env);assert.equal(queries.filter(s=>s.startsWith('DELETE')).length,2);
});

test('public message preflight is allowed while inbox reads remain isolated',async()=>{
 const e=environment();for(const method of ['POST','GET','DELETE']){
  const req=new Request('https://chat.example/messages',{method:'OPTIONS',headers:{Origin:'https://powvy.org','Access-Control-Request-Method':method,'Access-Control-Request-Headers':'content-type'}});
  assert.equal((await worker.fetch(req,e.env)).status,method==='POST'?204:403);
 }
});
