(()=>{
 const endpoint='https://powvy-site-chat.zhixuanlucasfeng.workers.dev/chat';
 let conversationId=crypto.randomUUID(),session=null;
 const copy={zh:{title:'Powvy AI 助手',subtitle:'AI 回复 · 非 Lucas 本人',open:'和 AI 聊聊',disclosure:'回复依据公开资料，可能有误。消息会发送至 Cloudflare AI 处理，请勿填写密码或私人信息。',hello:'你好！我是 Powvy 的 AI 助手。我可以介绍 Lucas 的公开项目，或帮你找到合作联系入口。你想了解什么？',questions:['介绍一下 Power','Powvy Note 怎么用？','我想合作'],label:'你的消息',placeholder:'想了解哪个项目？',send:'发送',close:'关闭聊天',clear:'清空对话',human:'给 Lucas 留言',thinking:'正在回复…',error:'暂时无法回复，请重试，或给 Lucas 留言。',limit:'当前请求较多，请稍后再试，或给 Lucas 留言。',tooLong:'内容太长，请缩短后再试。',you:'你',privacy:'普通对话仅留在当前页面。想让 Lucas 看到，请使用「给 Lucas 留言」。'},en:{title:'Powvy AI',subtitle:'AI replies · Not Lucas',open:'Chat with AI',disclosure:'Answers use public information and may be wrong. Messages are sent to Cloudflare AI. Do not share passwords or private information.',hello:"Hi! I'm Powvy's AI assistant. I can introduce Lucas’s public projects or help you find the right contact for collaboration. What would you like to know?",questions:['Tell me about Power','How does Powvy Note work?','I want to collaborate'],label:'Your message',placeholder:'Which project are you curious about?',send:'Send',close:'Close chat',clear:'Clear chat',human:'Leave Lucas a message',thinking:'Replying…',error:'Unable to reply right now. Please retry or leave Lucas a message.',limit:'Too many requests right now. Please try later or leave Lucas a message.',tooLong:'Please shorten your message and try again.',you:'You',privacy:'Regular chat stays in this page. Use Leave Lucas a message to send something to him.'}};
 Object.assign(copy.zh,{verify:'请完成安全验证后重试。',leave:'给 Lucas 留言',back:'返回 AI 聊天',noteTitle:'给 Lucas 留言',noteInfo:'联系方式和留言会保存到 Cloudflare 的私有数据库，仅 Lucas 的受保护收件箱可读取，保留约 180 天。不发送给 AI。',nameLabel:'称呼（选填）',contactLabel:'邮箱 / WhatsApp / 其他联系方式',messageLabel:'想对 Lucas 说什么？',attachLabel:'附上当前对话（最近 20 条，最多 8,000 字）',consentLabel:'我同意将称呼、联系方式、留言及选附对话保存至私有数据库，保留 180 天（每日清理），仅 Lucas 经验证的收件箱可读取。可通过本表单请求删除。',submitNote:'提交留言',saving:'正在保存…',saved:'留言已保存，Lucas 可以在收件箱查看。回复将通过你填写的联系方式发送，时间不保证。',noteError:'没有保存成功，请重试。你的内容仍在表单中。',noteLimit:'提交过于频繁，请稍后再试。',required:'请填写联系方式、留言并勾选同意。'});
 Object.assign(copy.en,{verify:'Complete the security check and try again.',leave:'Leave Lucas a message',back:'Back to AI chat',noteTitle:'Leave Lucas a message',noteInfo:'Your contact details and message are stored in a private Cloudflare database, accessible through Lucas’s protected inbox, for about 180 days. They are not sent to AI.',nameLabel:'Name (optional)',contactLabel:'Email / WhatsApp / other contact',messageLabel:'What would you like to tell Lucas?',attachLabel:'Include this chat (last 20 messages, up to 8,000 characters)',consentLabel:'I agree to store my name, contact, message and optional transcript for 180 days (daily cleanup), accessible only through Lucas’s authenticated inbox. I can request deletion through this form.',submitNote:'Send message',saving:'Saving…',saved:'Message saved to Lucas’s inbox. He can reply using your contact details; response time is not guaranteed.',noteError:'Not saved. Please retry; your details are still in the form.',noteLimit:'Too many submissions. Please try again later.',required:'Enter your contact details and message, then tick the consent box.'});
 const lang=()=>document.documentElement.lang.startsWith('zh')?'zh':'en';const t=()=>copy[lang()];
 const el=(tag,cls)=>Object.assign(document.createElement(tag),{className:cls||''});
 const launch=el('button','chat-launch');launch.setAttribute('aria-haspopup','dialog');launch.setAttribute('aria-controls','powvy-chat');document.body.append(launch);
 const dialog=el('dialog');dialog.id='powvy-chat';dialog.setAttribute('aria-labelledby','chat-title');dialog.innerHTML=`<div class="chat-head"><span class="chat-icon" aria-hidden="true">AI</span><div><b id="chat-title"></b><small></small></div><button class="chat-close" type="button">×</button></div><p class="chat-disclosure"></p><div class="chat-log" role="log" aria-live="polite" aria-relevant="additions"></div><div class="chat-questions"></div><form class="chat-compose"><label for="chat-input"></label><div class="chat-input-row"><textarea id="chat-input" rows="2" maxlength="1200" required></textarea><button class="chat-send" type="submit"></button></div><p class="chat-status" role="status"></p><div class="chat-actions"><button type="button"></button><a target="_blank" rel="noopener noreferrer"></a></div></form>`;document.body.append(dialog);
 const q=s=>dialog.querySelector(s),input=q('textarea'),log=q('.chat-log'),status=q('.chat-status');let messages=[],busy=false,controller=null,op=0,statusKey='';
 q('.chat-actions a').href='#contact';q('.chat-actions a').onclick=e=>{e.preventDefault();open(true);};
 const leave=el('button','chat-leave');leave.type='button';q('.chat-actions').before(leave);
 const note=el('form','chat-note');note.hidden=true;note.innerHTML=`<button type="button" class="chat-back" data-note="back"></button><h2 data-note="noteTitle"></h2><p data-note="noteInfo"></p><label for="note-name" data-note="nameLabel"></label><input id="note-name" name="name" maxlength="80" autocomplete="name"><label for="note-contact" data-note="contactLabel"></label><input id="note-contact" name="contact" maxlength="200" required autocomplete="email"><label for="note-message" data-note="messageLabel"></label><textarea id="note-message" name="message" rows="4" maxlength="3000" required></textarea><label class="chat-check"><input type="checkbox" name="attach"><span data-note="attachLabel"></span></label><label class="chat-check"><input type="checkbox" name="consent" required><span data-note="consentLabel"></span></label><button class="chat-send" type="submit" data-note="submitNote"></button><p class="note-status" role="status"></p>`;dialog.append(note);
 let noteKey='',noteBusy=false,noteId=crypto.randomUUID();
 function showNote(show,focusInput=true){for(const selector of ['.chat-disclosure','.chat-log','.chat-questions','.chat-compose'])q(selector).hidden=show;note.hidden=!show;if(show)note.querySelector('input').focus();else if(focusInput)input.focus();}
 leave.onclick=()=>showNote(true);note.querySelector('.chat-back').onclick=()=>showNote(false);
 note.addEventListener('input',()=>{if(!noteBusy){noteId=crypto.randomUUID();noteKey='';note.querySelector('.note-status').textContent='';}});
 note.onsubmit=async e=>{e.preventDefault();if(noteBusy||!note.reportValidity())return;
 const f=note.elements;let transcript=f.attach.checked?messages.slice(-20):[];while(transcript.reduce((n,m)=>n+m.content.length,0)>8000)transcript.shift();if(transcript[0]?.role==='assistant')transcript.shift();
 const payload={conversationId,id:noteId,name:f.name.value,contact:f.contact.value,message:f.message.value,consent:f.consent.checked,transcript,lang:lang()};
 noteBusy=true;noteKey='saving';note.querySelector('.note-status').textContent=t()[noteKey];for(const field of note.elements)field.disabled=true;
 const cancel=new AbortController();let timer;
 try{payload.turnstileToken=await challenge('message');timer=setTimeout(()=>cancel.abort(),20000);const r=await fetch(endpoint.replace('/chat','/messages'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:cancel.signal});if(!r.ok)throw Object.assign(Error(),{status:r.status});const data=await r.json();if(!data.ok)throw Error();note.reset();noteId=crypto.randomUUID();noteKey='saved';}
 catch(e){noteKey=e.status===429?'noteLimit':'noteError';}
 finally{clearTimeout(timer);noteBusy=false;for(const field of note.elements)field.disabled=false;note.querySelector('.note-status').textContent=t()[noteKey];}
 };

 let configPromise,scriptPromise;
 async function challenge(action){
  const config=await (configPromise??=fetch(endpoint.replace('/chat','/config')).then(r=>{if(!r.ok)throw Error();return r.json();}).catch(e=>{configPromise=null;throw e;}));
  if(config.localDev===true)return '';
  if(!config.siteKey)throw Error('verification_required');
  if(!window.turnstile)await (scriptPromise??=new Promise((resolve,reject)=>{
   const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;
   const timer=setTimeout(()=>reject(Error('verification_required')),15000);
   script.onload=()=>{clearTimeout(timer);resolve();};script.onerror=()=>{clearTimeout(timer);reject(Error('verification_required'));};document.head.append(script);
  }).catch(e=>{scriptPromise=null;throw e;}));
  const mount=el('div','chat-verification');mount.setAttribute('aria-label',lang()==='zh'?'安全验证':'Security check');dialog.append(mount);let widget;
  try{return await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>finish(Error('verification_required')),120000);
   function finish(error,token){clearTimeout(timer);error?reject(error):resolve(token);}
   widget=window.turnstile.render(mount,{sitekey:config.siteKey,action,language:lang()==='zh'?'zh-CN':'en',callback:token=>finish(null,token),'error-callback':()=>finish(Error('verification_required')),'expired-callback':()=>finish(Error('verification_required'))});
  });}finally{if(widget!==undefined)window.turnstile.remove(widget);mount.remove();}
 }
 function add(role,text){const row=el('div','chat-message '+role),who=el('small');who.textContent=role==='user'?t().you:t().title;row.append(who);const body=el('span');body.textContent=text;row.append(body);log.append(row);log.scrollTop=log.scrollHeight;}
 function welcome(){log.replaceChildren();add('assistant',t().hello);}
 function setBusy(value){busy=value;q('.chat-compose .chat-send').disabled=value;dialog.querySelectorAll('.chat-questions button').forEach(b=>b.disabled=value);}
 function translate(){const c=t();leave.textContent=c.leave;note.querySelectorAll('[data-note]').forEach(n=>n.textContent=c[n.dataset.note]);note.querySelector('.note-status').textContent=noteKey?c[noteKey]:'';launch.textContent=c.open;q('#chat-title').textContent=c.title;q('.chat-head small').textContent=c.subtitle;q('.chat-close').ariaLabel=c.close;q('.chat-disclosure').textContent=c.disclosure+' '+c.privacy;q('label').textContent=c.label;input.placeholder=c.placeholder;q('.chat-compose .chat-send').textContent=c.send;q('.chat-actions button').textContent=c.clear;q('.chat-actions a').textContent=c.human;q('.chat-actions a').title=c.privacy;status.textContent=statusKey?c[statusKey]:'';q('.chat-questions').replaceChildren();for(const text of c.questions){const b=el('button');b.type='button';b.textContent=text;b.disabled=busy;b.onclick=()=>{input.value=text;send();};q('.chat-questions').append(b);}if(!messages.length&&!busy)welcome();}
 function open(showMessage = false){
   if (!dialog.open) dialog.showModal();
   const desktop = matchMedia('(min-width:700px)').matches;
   showNote(showMessage,desktop);
   if (!showMessage && !desktop) q('.chat-close').focus();
 }
 window.openMessageForm = () => open(true);
 document.querySelectorAll('[data-chat-open], [data-chat-note]').forEach(button => {
   button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);
   button.onclick=e=>{e.preventDefault();open(button.hasAttribute('data-chat-note'));};button.hidden=false;
 });
 launch.onclick=()=>open();
 const chatButton=document.querySelector('[data-chat-open]');
 if(chatButton)new IntersectionObserver(([entry])=>{launch.hidden=entry.isIntersecting&&document.activeElement!==launch;},{threshold:.6}).observe(chatButton);
 q('.chat-close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 q('.chat-actions button').onclick=()=>{op++;controller?.abort();setBusy(false);messages=[];conversationId=crypto.randomUUID();session=null;input.value='';statusKey='';status.textContent='';status.classList.remove('error');welcome();};
 async function send(){if(busy||!input.value.trim())return;const text=input.value.trim();if(text.length>1200)return;const previous=messages.slice();messages.push({role:'user',content:text});add('user',text);input.value='';setBusy(true);statusKey='thinking';status.textContent=t().thinking;status.classList.remove('error');const current=++op;const requestController=new AbortController();controller=requestController;let timeout;
  try{const turnstileToken=session?.expires>Date.now()?undefined:await challenge('chat');if(current!==op)return;timeout=setTimeout(()=>requestController.abort(),45000);let context=messages.slice(-7);while(context.reduce((n,m)=>n+m.content.length,0)>5000&&context.length>1)context.shift();if(context[0]?.role==='assistant')context.shift();const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:context,conversationId,session,turnstileToken}),signal:controller.signal});const data=await r.json();if(!r.ok)throw Object.assign(Error(data.error),{status:r.status});if(typeof data.reply!=='string'||!data.reply.trim())throw Error('empty');if(current!==op)return;session=data.session;messages.push({role:'assistant',content:data.reply.slice(0,1200),signature:data.signature});add('assistant',data.reply);statusKey='';status.textContent='';}
  catch(e){if(current!==op)return;if(e.message==='verification_required')session=null;messages=previous;input.value=text;statusKey=e.status===429?'limit':e.message==='too_long'?'tooLong':e.message==='verification_required'?'verify':'error';status.textContent=t()[statusKey];status.classList.add('error');}
  finally{clearTimeout(timeout);if(current===op){setBusy(false);controller=null;}}
 }
 q('form').onsubmit=e=>{e.preventDefault();send();};input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send();}});
 new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});translate();
})();
