// Serve the repository locally on port 8778, or set POWVY_TEST_ORIGIN.
import {chromium, webkit} from 'playwright-core';
import assert from 'node:assert/strict';

const origin = process.env.POWVY_TEST_ORIGIN || 'http://127.0.0.1:8778';
const browser = process.env.WEBKIT_PATH
  ? await webkit.launch({executablePath:process.env.WEBKIT_PATH})
  : await chromium.launch({channel:'chrome'});
try {
  for (const width of [390, 1366]) {
    const mobile = width < 600;
    const p = await browser.newPage({
      viewport:{width, height:mobile ? 844 : 850}, locale:'zh-CN',
      isMobile:mobile, hasTouch:mobile, serviceWorkers:'block'
    });
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(() => {
      Object.defineProperty(navigator, 'share', {value:undefined});
      Object.defineProperty(navigator, 'clipboard', {value:{writeText:async text=>{window.copied=text;}}});
    });
    // Keep interaction tests independent of third-party services and the system clipboard.
    let offline = true;
    await p.route(/^https:\/\//, r => {
      if (r.request().url().includes('gist.githubusercontent.com') && !offline)
        return r.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{
          today:{claude:1700,codex:2400},week:[{d:'2026-12-08',claude:1700,codex:2400}]
        }});
      return r.fulfill({status:403,headers:{'Access-Control-Allow-Origin':'*'},body:'{}'});
    });
    const click = selector => mobile ? p.locator(selector).first().tap() : p.locator(selector).first().click();
    const go = async selector => {
      if (mobile) await click('.menu-toggle');
      await click('.mast ul '+selector);
    };
    const visible = selector => p.locator(selector).first().waitFor({state:'visible'});
    const chains = state => p.waitForFunction(expected => {
      const a = document.querySelector('#heroArt').getAnimations({subtree:true});
      return a.length === 3 && a.every(x => x.playState === expected);
    },state);
    const chapter = async (id, target = id) => {
      await p.waitForFunction(key =>
        document.querySelector('.mast ul a[aria-current="location"]')?.hash === '#'+key, id);
      await p.waitForFunction(key => {
        const y = document.getElementById(key).getBoundingClientRect().top;
        const gap = y - document.querySelector('.mast').offsetHeight;
        const atBottom = Math.ceil(window.scrollY + innerHeight) >= document.documentElement.scrollHeight;
        return gap >= -1 && (gap <= 24 || (atBottom && y < innerHeight * .6));
      }, target);
    };
    await p.goto(origin + '/');
    await chains('running');
    await click('#heroArt');
    await p.waitForFunction(()=>document.querySelector('.chain-tooth').getAnimations()[0].playbackRate>2);
    await visible('.saw-controls.boost');
    await click('.motion-toggle');
    await chains('paused');
    await click('.motion-toggle');
    await chains('running');
    if (mobile) {
      await click('.menu-toggle');
      await visible('.mast ul');
      await p.keyboard.press('Escape');
      assert.equal(await p.locator('.menu-toggle').getAttribute('aria-expanded'),'false');
    }
    await click('.service-cta');
    await chapter('products');
    await chains('paused');
    await click('.more-projects summary');
    await visible('#moreProjectList [data-product]');
    const target = await p.locator('#moreProjectList .card').first().getAttribute('id');
    await click('#'+target+' [data-product]');
    await visible('.project-links a');
    await click('#share');
    assert.equal(await p.evaluate(()=>window.copied), p.url().replace(origin,'https://powvy.org'));
    await click('.toolbar a');
    await p.waitForURL(origin+'/#'+target);
    await visible('#'+target);
    await p.waitForFunction(key=>Math.abs(document.getElementById(key).getBoundingClientRect().top - document.querySelector('.mast').offsetHeight) < 60,target);
    await click('.collapse-projects');
    assert.equal(await p.locator('.more-projects').getAttribute('open'),null);
    for (const key of ['skills','articles','about','contact']) {
      await go('a[href$="#'+key+'"]');
      await chapter(key);
    }
    await click('[data-chat-note]');
    await visible('.chat-note');
    await click('.chat-back');
    await visible('#chat-input');
    await p.keyboard.press('Escape');
    await click('[data-chat-open]');
    await visible('#chat-input');
    await click('.chat-close');
    await click('.back-top');
    await p.waitForFunction(()=>window.scrollY<3);
    await chains('running');
    await click('#langBtn');
    await p.waitForURL(origin+'/en/');
    await go('a[href$="#articles"]');
    await chapter('articles');
    await click('#article-power [data-post]');
    await p.waitForURL(origin+'/en/articles/power/');
    await click('.mast .lang');
    await p.waitForURL(origin+'/articles/power/');
    await click('.toolbar a');
    await p.waitForURL(origin+'/#article-power');
    await chapter('articles', 'article-power');
    await go('a[href$="tools/"]');
    await p.fill('#tool-search', 'everything');
    assert.equal(await p.locator('article.tool:visible').count(),1);
    await p.fill('#tool-search', 'qzx-no-such-tool');
    await visible('#tool-empty');
    await click('#clear-tools');
    assert.equal(await p.locator('article.tool:visible').count(),8);
    await p.selectOption('#tool-category','files');
    assert.equal(await p.locator('.tool:visible:not([data-category="files"])').count(),0);
    await click('.mast .lang');
    await p.waitForURL(origin+'/en/tools/');
    await click(mobile ? '.nav-trend' : '.mast [data-trend]');
    await visible('#modes');
    assert.equal(await p.getAttribute('html','lang'),'en');
    await click('[data-mode="gh"]');
    await click('#sort [data-k="stars_today"]');
    await click('#cats .chip:nth-child(2)');
    await click('#cats .chip:first-child');
    await p.fill('#q','qzx-no-such-repo');
    await visible('#list .empty');
    await p.fill('#q','');
    await click('[data-pick]');
    await click('#f-picked');
    assert.equal(await p.locator('#list .card').count(),1);
    await click('#f-picked');
    await click('#lang');
    assert.equal(await p.getAttribute('html','lang'),'zh-CN');
    await click('[data-mode="news"]');
    await click('#nsort [data-k="heat"]');
    const days = await p.locator('#day option').allTextContents();
    if (days.length > 1) {
      await p.selectOption('#day', days[1]);
      await p.waitForFunction(day => document.querySelector('#date').textContent === day, days[1]);
      await p.route('**/trending/data/*.json', r => r.fulfill({status:503,body:'offline'}));
      await p.selectOption('#day', days[0]);
      await visible('#day-status');
      await p.waitForFunction(()=>!document.querySelector('#day').disabled);
      assert.equal(await p.inputValue('#day'),days[1]);
      assert.equal(await p.innerText('#date'),days[1]);
    }
    await click('#copy');
    assert.ok(await p.evaluate(()=>JSON.parse(window.copied).projects.length));
    await p.evaluate(()=>{navigator.clipboard.writeText = async () => { throw Error('Denied'); };});
    await click('#copy');
    await click('#copy');
    assert.equal(await p.locator('#fallback:visible').count(),1);
    await go('a[href$="credit/"]');
    await visible('#retry');
    offline=false;
    await click('#retry');
    await visible('.week .day');
    assert.equal(await p.innerText('#total'),'4.1K');
    await click('#lang');
    assert.equal(await p.innerText('#today'),'tokens today');
    await click('.mast-logo');
    await p.waitForURL(origin+'/en/');
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.waitForFunction(()=>document.querySelector('#heroArt').disabled);
    assert.equal(await p.locator('.saw-controls').isVisible(),false);
    await p.emulateMedia({reducedMotion:'no-preference'});
    await chains('running');
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'chainsaws, chapters, return links, share, contact, language, tools, trending, credit and reduced motion');
    await p.close();
  }
} finally { await browser.close(); }
