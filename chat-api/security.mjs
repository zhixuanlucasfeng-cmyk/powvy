const encoder=new TextEncoder();
export function fail(status,code){throw Object.assign(new Error(code),{status});}
export function normalizeIP(ip){
 if(!ip.includes(':'))return ip;
 let value=ip.toLowerCase();
 // IPv4-mapped IPv6 represents the same IPv4 client, not a shared IPv6 /64.
 if(value.includes('.')){const at=value.lastIndexOf(':');const v=value.slice(at+1).split('.').map(Number);value=value.slice(0,at+1)+((v[0]<<8)|v[1]).toString(16)+':'+((v[2]<<8)|v[3]).toString(16);}
 const halves=value.split('::'),left=halves[0]?halves[0].split(':'):[],right=halves[1]?halves[1].split(':'):[];
 const words=(halves.length===2?[...left,...Array(8-left.length-right.length).fill('0'),...right]:left).map(x=>parseInt(x,16));
 if(words.length!==8||words.some(n=>!Number.isInteger(n)||n<0||n>65535))fail(400,'invalid_request');
 if(words.slice(0,5).every(n=>n===0)&&words[5]===65535)return `${words[6]>>8}.${words[6]&255}.${words[7]>>8}.${words[7]&255}`;
 return words.slice(0,4).map(n=>n.toString(16).padStart(4,'0')).join(':')+'::/64';
}
async function key(env){if(!env.CHAT_SIGNING_KEY)fail(503,'unavailable');return crypto.subtle.importKey('raw',encoder.encode(env.CHAT_SIGNING_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);}
export async function sign(env,purpose,parts){const signature=await crypto.subtle.sign('HMAC',await key(env),encoder.encode(JSON.stringify([purpose,...parts])));return Array.from(new Uint8Array(signature),b=>b.toString(16).padStart(2,'0')).join('');}
export async function verify(env,purpose,parts,signature){if(typeof signature!=='string'||!/^[a-f0-9]{64}$/.test(signature))return false;return crypto.subtle.verify('HMAC',await key(env),Uint8Array.from(signature.match(/../g),x=>parseInt(x,16)),encoder.encode(JSON.stringify([purpose,...parts])));}
export async function sessionValid(env,session,cid,hash,now){return Number.isSafeInteger(session?.expires)&&session.expires>now&&session.expires<=now+30*60000&&await verify(env,'session',[cid,hash,session.expires],session.signature);}
export async function issueSession(env,cid,hash,now){const expires=now+30*60000;return {expires,signature:await sign(env,'session',[cid,hash,expires])};}
export async function turnstile(req,env,token,action,fetcher=fetch){
 if(env.LOCAL_DEV==='true')return;
 if(!env.TURNSTILE_SECRET)fail(503,'unavailable');
 if(typeof token!=='string'||!token||token.length>2048)fail(403,'verification_required');
 let result;
 try{const response=await fetcher('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret:env.TURNSTILE_SECRET,response:token,remoteip:req.headers.get('CF-Connecting-IP')}),signal:AbortSignal.timeout(10000)});if(!response.ok)fail(503,'unavailable');result=await response.json();}catch{fail(503,'unavailable');}
 if(result.success!==true||!['powvy.org','www.powvy.org'].includes(result.hostname)||result.action!==action)fail(403,'verification_required');
}
export function conversationId(data){if(typeof data?.conversationId!=='string'||!/^[0-9a-f-]{36}$/i.test(data.conversationId))fail(400,'invalid_request');return data.conversationId;}
