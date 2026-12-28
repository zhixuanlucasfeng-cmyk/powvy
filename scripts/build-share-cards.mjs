// Run after build-seo.py when project titles or screenshots change.
import { chromium } from 'playwright-core';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const browser = await chromium.launch({channel:'chrome',timeout:90000});
try {
  const page = await browser.newPage({viewport:{width:1200,height:630}});
  await page.route(/^https?:/, route => route.abort());
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>
    @font-face{font-family:Dela;src:url(data:font/woff2;base64,${readFileSync('assets/fonts/dela.woff2','base64')})}
    *{box-sizing:border-box;margin:0}body{--ink:#131210;--red:#d7281e;color:var(--ink);padding:38px 56px;
      background:radial-gradient(#28201618 1.1px,transparent 1.3px) 0 0/7px 7px,#f7f4eb;
      font:700 30px/1.25 -apple-system,system-ui,"PingFang SC",sans-serif}
    header{display:flex;align-items:center;gap:28px;font:38px Dela}header span{color:var(--red)}
    header::after{content:"";height:5px;background:var(--ink);flex:1}small{order:1;font:750 23px ui-monospace,monospace;letter-spacing:1px}
    main{display:grid;grid-template-columns:488px 550px;gap:50px;align-items:center;height:484px}
    h1{font:65px/1.1 Dela;letter-spacing:-.04em;text-wrap:balance}
    p{margin:22px 0 16px;padding-top:18px;border-top:7px solid var(--red);text-wrap:balance}
    [lang=zh]{font-size:26px;font-weight:600;color:#4b453d;text-wrap:balance}
    img{width:100%;display:block;border:6px solid var(--ink);box-shadow:11px 11px var(--red);transform:rotate(-2deg)}
    img.logo{height:420px;object-fit:contain;background:#101810;padding:12px}
    body::after{content:"";position:fixed;inset:auto 0 0;background:var(--ink);height:14px}
  </style><header><div>POWVY<span>!</span></div><small>POWVY.ORG</small></header>
  <main><section><h1></h1><p></p><div lang="zh"></div></section><img alt=""></main>`);
  const cards = new Set();
  for (const entry of readdirSync('projects',{withFileTypes:true})) {
    if (!entry.isDirectory()) continue;
    const id = entry.name;
    const head = prefix => readFileSync(prefix+'projects/'+id+'/index.html','utf8').split('</head>')[0];
    const en = head('en/'), zh = head('');
    const image = JSON.parse(en.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]).image;
    // At card size the full desktop chat hides the support and handoff controls.
    const src = id==='restsolar' ? 'assets/social/restsolar-mobile.png' : new URL(image).pathname.slice(1);
    const target = new URL(en.match(/property="og:image" content="([^"]+)"/)[1]).pathname.slice(1);
    assert.match(src,/^assets\/(projects\/(screenshots\/)?[\w-]+\.webp|social\/restsolar-mobile\.png)$/);
    assert.match(target,/^assets\/social\/[\w-]+\.jpg$/);
    assert(!cards.has(target));
    cards.add(target);
    const fits = await page.evaluate(async ({en,zh,art,logo})=>{
      const title = html => new DOMParser().parseFromString(html,'text/html').title.split(' · ');
      const [name,label] = title(en);
      const h = document.querySelector('h1'), s = document.querySelector('section');
      h.textContent = name;
      document.querySelector('p').textContent = label;
      document.querySelector('[lang=zh]').textContent = title(zh)[1];
      const img = document.querySelector('img');
      img.classList.toggle('logo',logo);
      img.src = art;
      h.style.fontSize = '';
      await Promise.all([img.decode(),document.fonts.load('65px Dela')]);
      for (let n=64; n>=40 && (s.scrollWidth>488 || s.offsetHeight>432); n--) h.style.fontSize=n+'px';
      return !!label && s.scrollWidth<=488 && s.offsetHeight<=432 && img.getBoundingClientRect().bottom<602;
    },{en,zh,art:'data:image/'+src.split('.').pop()+';base64,'+readFileSync(src,'base64'),logo:id==='badminton'});
    assert(fits, id+' does not fit on its card');
    await page.screenshot({path:target,quality:88,type:'jpeg',timeout:60000});
  }
  console.log('Built',cards.size,'bilingual 1200 × 630 project cards');
} finally {await browser.close();}
