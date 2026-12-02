import test from'node:test';import assert from'node:assert/strict';import{proxy}from'../project-gateway/worker.mjs';
test('fixed origin; preserve auth/CSRF origin; rewrite only own redirects',async()=>{
 const req=new Request('https://jc.powvy.org/login?target=https://evil.example',{method:'POST',headers:{Cookie:'session=test',Origin:'https://evil.example','X-Forwarded-Host':'attacker.example',Forwarded:'host=attacker.example'},body:'test'});
 const response=await proxy(req,'jc-sports-day-scoring.vercel.app',async(url,init)=>{assert.equal(new URL(url).hostname,'jc-sports-day-scoring.vercel.app');assert.equal(init.headers.get('host'),'jc-sports-day-scoring.vercel.app');assert.equal(init.headers.get('origin'),'https://evil.example');assert.equal(init.headers.get('cookie'),'session=test');assert.equal(init.headers.get('x-forwarded-host'),'jc.powvy.org');assert.equal(init.headers.has('forwarded'),false);assert.equal(init.redirect,'manual');return new Response(null,{status:303,headers:{Location:'https://jc-sports-day-scoring.vercel.app/scoreboard','Set-Cookie':'session=test; Secure; HttpOnly; SameSite=Lax'}})});
 assert.equal(response.headers.get('Location'),'https://jc.powvy.org/scoreboard');assert.match(response.headers.get('set-cookie'),/HttpOnly/);
 const other=await proxy(new Request('https://jc.powvy.org/'),'jc-sports-day-scoring.vercel.app',async()=>new Response(null,{status:302,headers:{Location:'https://vercel.com/login'}}));assert.equal(other.headers.get('Location'),'https://vercel.com/login');
});
test('preserve upstream auth errors and streamed responses; give visible failure',async()=>{
 const req=new Request('https://solar-agent.powvy.org/api/chat');const denied=await proxy(req,'rest-solar-agent-cm.onrender.com',async()=>new Response('Sign in',{status:401}));assert.equal(denied.status,401);
 const stream=await proxy(req,'rest-solar-agent-cm.onrender.com',async()=>new Response('data: hello\n\n',{headers:{'Content-Type':'text/event-stream'}}));assert.equal(await stream.text(),'data: hello\n\n');assert.match(stream.headers.get('Content-Type'),/event-stream/);
 const down=await proxy(req,'rest-solar-agent-cm.onrender.com',async()=>{throw Error('private diagnostic')});assert.equal(down.status,503);assert.equal((await down.text()).includes('private diagnostic'),false);
});

test('translate only exact same-origin requests, never null or foreign origins',async()=>{
 for(const origin of ['https://jc.powvy.org','null','https://jc.powvy.org.evil.example','http://jc.powvy.org']){
 await proxy(new Request('https://jc.powvy.org/login',{method:'POST',headers:{Origin:origin}}),'jc-sports-day-scoring.vercel.app',async(_,init)=>{assert.equal(init.headers.get('origin'),origin==='https://jc.powvy.org'?'https://jc-sports-day-scoring.vercel.app':origin);return new Response('ok')});
 }
});
test('navigation errors stay errors with usable guidance; API and challenges unchanged',async()=>{
 const nav=new Request('https://solar-agent.powvy.org/chat',{headers:{Accept:'text/html'}});
 const busy=await proxy(nav,'rest-solar-agent-cm.onrender.com',async()=>new Response('Too Many Requests',{status:429}));assert.equal(busy.status,429);assert.match(await busy.text(),/Back to Powvy/);
 const challenge=await proxy(nav,'rest-solar-agent-cm.onrender.com',async()=>new Response('challenge',{status:429,headers:{'cf-mitigated':'challenge'}}));assert.equal(await challenge.text(),'challenge');
 const api=await proxy(new Request('https://solar-agent.powvy.org/api/chat',{method:'POST'}),'rest-solar-agent-cm.onrender.com',async()=>new Response('busy',{status:429}));assert.equal(await api.text(),'busy');
});

test('Solar serves assets and the stateful backend directly without Render',async(t)=>{
 const {default:worker}=await import('../project-gateway/worker.mjs');
 t.mock.method(globalThis,'fetch',async()=>new Response('legacy upstream'));
 const upgrade={status:101};let backendCalls=0;
 const env={GATEWAY_SECRET:'test-secret',
  ASSETS:{fetch:async()=>new Response('image')},
  SOLAR:{getByName(name){
   assert.equal(name,'rest-solar-staging');
   return {fetch:async req=>{
    backendCalls++;
    assert.equal(new URL(req.url).host,'solar-agent.powvy.org');
    return upgrade;
   }};
  }}
 };
 assert.equal(await (await worker.fetch(new Request('https://solar-agent.powvy.org/static/test.png'),env)).text(),'image');
 assert.equal(backendCalls,0);
 assert.equal(await worker.fetch(new Request('https://solar-agent.powvy.org/ws/1'),env),upgrade);
 assert.equal(backendCalls,1);
});

test('gateway replaces spoofed markers, preserves app auth and fills only absent headers',async()=>{
 const req=new Request('https://jc.powvy.org/',{headers:{'X-Powvy-Gateway':'attacker',Cookie:'session=test',Authorization:'Bearer app-token'}});
 const r=await proxy(req,'example.invalid',async(_,init)=>{assert.equal(init.headers.get('X-Powvy-Gateway'),'trusted-test-secret');assert.equal(init.headers.get('Cookie'),'session=test');assert.equal(init.headers.get('Authorization'),'Bearer app-token');return new Response('ok',{headers:{'X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'}});},45000,'trusted-test-secret');
 assert.equal(r.headers.get('X-Frame-Options'),'DENY');assert.equal(r.headers.get('Referrer-Policy'),'no-referrer');assert.equal(r.headers.get('X-Content-Type-Options'),'nosniff');assert.match(r.headers.get('Strict-Transport-Security'),/31536000/);
 const failed=await proxy(new Request('https://jc.powvy.org/',{headers:{Accept:'text/html'}}),'example.invalid',async()=>new Response('bad',{status:503}));assert.ok(!(await failed.text()).includes('example.invalid'));assert.equal(failed.headers.get('X-Frame-Options'),'SAMEORIGIN');
});
test('missing gateway secret refuses traffic without contacting the upstream',async t=>{
 const {default:worker}=await import('../project-gateway/worker.mjs');let called=false;t.mock.method(globalThis,'fetch',async()=>{called=true;return new Response('bad');});
 assert.equal((await worker.fetch(new Request('https://jc.powvy.org/'),{UPSTREAM_HOST:'example.invalid'})).status,503);assert.equal(called,false);
});
