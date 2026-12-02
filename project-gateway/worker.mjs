const SECURITY={'Strict-Transport-Security':'max-age=31536000','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'SAMEORIGIN'};
function secured(response){
 if(response.status===101)return response;
 const headers=new Headers(response.headers);for(const [key,value] of Object.entries(SECURITY))if(!headers.has(key))headers.set(key,value);
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
// Fixed upstream per deployment; never accepts a caller-supplied target.
export async function proxy(request, upstreamHost, fetcher=fetch, timeoutMs=45000,secret='') {
 const incoming=new URL(request.url),target=new URL(request.url);
 target.protocol='https:';target.hostname=upstreamHost;target.port='';
 const headers=new Headers(request.headers);
 headers.delete('X-Powvy-Gateway');if(secret)headers.set('X-Powvy-Gateway',secret);
 // Vercel overwrites X-Forwarded-Host. Translate only our exact same-origin
 // requests; foreign and null origins remain unchanged for upstream CSRF checks.
 if(headers.get('Origin')===incoming.origin)headers.set('Origin',target.origin);
 headers.set('Host',target.host);
 headers.delete('Forwarded');
 headers.set('X-Forwarded-Host',incoming.host);
 headers.set('X-Forwarded-Proto','https');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
 try{
  const response=await fetcher(target.href,{method:request.method,headers,body:['GET','HEAD'].includes(request.method)?undefined:request.body,redirect:'manual',signal:controller.signal});
  if(request.method==='GET' && headers.get('Accept')?.includes('text/html') && (response.status===429 || response.status>=500) && !response.headers.has('cf-mitigated')) {
   await response.body?.cancel();
   return secured(new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>暂时不可用 / Temporarily unavailable</title><main style="font:18px/1.6 system-ui;max-width:600px;margin:10vh auto;padding:24px"><h1>服务暂时繁忙 / Service temporarily unavailable</h1><p>请稍后刷新。</p><p>Please refresh shortly.</p><a href="https://powvy.org/">返回 Powvy / Back to Powvy</a></main>',{status:response.status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Retry-After':response.headers.get('Retry-After')||'30'}}));
  }
  if(response.status===101)return response; // WebSocket upgrade, unchanged.
  const output=new Headers(response.headers),location=output.get('Location');
  if(location){const redirect=new URL(location,target);if(redirect.hostname===upstreamHost){redirect.protocol=incoming.protocol;redirect.host=incoming.host;output.set('Location',redirect.href);}}
  return secured(new Response(response.body,{status:response.status,statusText:response.statusText,headers:output}));
 }catch{
  return secured(new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>暂时无法连接 / Temporarily unavailable</title><main style="font:18px/1.6 system-ui;max-width:600px;margin:10vh auto;padding:24px"><h1>暂时无法连接服务</h1><p>The application did not respond. Please try again shortly.</p><p>服务暂时没有响应，请稍后刷新。没有提交成功的消息请重新发送。</p><a href="https://powvy.org/">返回 Powvy / Back to Powvy</a></main>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Retry-After':'30'}}));
 }finally{clearTimeout(timer);}
}
export default {
 async fetch(request,env){
  if(!env.GATEWAY_SECRET)return secured(new Response('Service unavailable',{status:503}));
  const headers=new Headers(request.headers);headers.set('X-Powvy-Gateway',env.GATEWAY_SECRET);request=new Request(request,{headers});
  if(env.SOLAR){
   if(new URL(request.url).pathname.startsWith('/static/'))return secured(await env.ASSETS.fetch(request));
   // This name is scoped to the production backend's own object namespace.
   return secured(await env.SOLAR.getByName('rest-solar-staging',{locationHint:'enam'}).fetch(request));
  }
  return proxy(request,env.UPSTREAM_HOST,fetch,Number(env.UPSTREAM_TIMEOUT_MS)||45000,env.GATEWAY_SECRET);
 }
};
