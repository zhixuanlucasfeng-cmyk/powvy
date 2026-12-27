// Serve the static site locally. Hold actual image requests instead of disabling lazy loading.
import {chromium, webkit} from 'playwright-core';
import assert from 'node:assert/strict';

const origin = process.env.POWVY_TEST_ORIGIN || 'http://127.0.0.1:8778';
const browser = process.env.WEBKIT_PATH
  ? await webkit.launch({executablePath:process.env.WEBKIT_PATH})
  : await chromium.launch({channel:'chrome'});
try {
  for (const [width, height, path] of [[440,772,'/'], [390,664,'/en/']]) {
    const p = await browser.newPage({viewport:{width,height},deviceScaleFactor:3,
      hasTouch:true,isMobile:true,locale:'zh-CN',serviceWorkers:'block'});
    const errors = [], requests = [];
    p.on('pageerror', e => errors.push(e.message));
    p.setDefaultTimeout(10000);
    await p.route(/^https:/, r => r.abort());
    let release;
    const gate = new Promise(resolve => {release = resolve;});
    let failPortrait = true;
    await p.route('**/assets/**/*.webp*', async r => {
      const file = new URL(r.request().url()).pathname.split('/').pop();
      requests.push(file);
      if (file.startsWith('hero')) await gate;
      if (file.startsWith('portrait') && failPortrait) return r.abort();
      return r.continue();
    });
    await p.goto(origin + path, {waitUntil:'domcontentloaded'});
    const hero = p.locator('#heroArt'), logo = p.locator('#project-badminton .cover');
    const portrait = p.locator('.about-portrait');
    await p.evaluate(() => document.fonts.load('400 40px "Dela Gothic One"'));
    const artBox = await hero.boundingBox();
    assert.ok(artBox.height > 200);
    assert.ok(await hero.isDisabled(), 'do not rev before the artwork has loaded');
    assert.ok(!await p.locator('.saw-chains').isVisible(), 'the chains must not float over the loading preview');
    assert.ok(await p.locator('.art-actions').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight), 'controls below the fold');
    const preview = el => getComputedStyle(el,'::before').backgroundImage.includes('image/webp');
    assert.ok(await p.locator('.saw-art').evaluate(preview));
    await logo.scrollIntoViewIfNeeded();
    assert.ok(await logo.locator('img').evaluate(async i => {
      await i.decode();
      return i.naturalWidth === 720 && i.currentSrc.startsWith('data:image/webp');
    }), 'Badminton must not need an image request');
    release();
    const decoded = loc => loc.locator('img').evaluate(async i => {await i.decode();return i.currentSrc;});
    assert.ok((await decoded(hero)).endsWith('/hero-small.webp'));
    assert.equal(requests.filter(x => x==='hero-small.webp').length,1);
    assert.ok(!requests.includes('hero.webp'), 'mobile must not also fetch the full-size hero');
    await hero.scrollIntoViewIfNeeded();
    await p.locator('.saw-chains').waitFor();
    assert.equal((await hero.boundingBox()).height,artBox.height);
    await hero.tap();
    await p.locator('.saw-controls.boost').waitFor();
    await portrait.scrollIntoViewIfNeeded();
    await p.waitForFunction(() => document.querySelector('.about-portrait[data-failed]'));
    assert.ok(await portrait.evaluate(el => getComputedStyle(el).backgroundImage.includes('image/webp')));
    failPortrait = false;
    await p.evaluate(() => dispatchEvent(new Event('online')));
    await p.waitForFunction(() => !document.querySelector('.about-portrait[data-pending]'));
    assert.ok((await decoded(portrait)).includes('/portrait'));
    await portrait.tap();
    await p.locator('.picture-stage img').waitFor();
    await p.locator('.picture-close').tap();
    // A school Wi-Fi interruption can leave the browser online but break both sizes.
    let blocked = true;
    await p.route(/\/(?:hero|portrait)(?:-small)?\.webp(?:\?|$)/,
      r => blocked ? r.abort() : r.continue());
    await p.reload();
    await p.locator('.saw-art[data-failed]').waitFor();
    assert.ok(!await p.locator('.saw-chains').isVisible());
    await p.locator('.view-art').tap();
    const retry = p.locator('.picture-retry');
    await retry.waitFor();
    blocked = false;
    await retry.tap();
    await p.locator('.picture-stage img').waitFor();
    await p.locator('.picture-close').tap();
    blocked = true;
    await portrait.scrollIntoViewIfNeeded();
    await p.waitForFunction(() => document.querySelector('.about-portrait[data-failed]'));
    assert.ok(await portrait.evaluate(el => getComputedStyle(el,'::after').display !== 'none'));
    blocked = false;
    await portrait.tap();
    await p.waitForFunction(() => !document.querySelector('.about-portrait[data-pending]'));
    assert.ok((await decoded(portrait)).includes('/portrait'));
    assert.equal(await p.locator('dialog[open]').count(),0);
    await hero.tap();
    await p.locator('.saw-chains').waitFor();
    assert.ok(await hero.isEnabled());
    await p.setViewportSize({width:844, height:390});
    await p.waitForFunction(() => document.querySelector('.art-actions').getBoundingClientRect().bottom <= innerHeight);
    assert.ok(await p.locator('.hero-actions').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth === innerWidth));

    // Every project, open-source and article cover must work with the image host blocked.
    await p.route('**/assets/projects/**', r => r.abort());
    await p.setViewportSize({width,height});
    await p.goto(origin + path, {waitUntil:'domcontentloaded'});
    await p.locator('.more-projects summary').tap();
    const details = await p.locator('[data-product], [data-post]').evaluateAll(links => links.map(a => a.href));
    assert.equal(details.length, 22);
    for (const url of [p.url(), ...details]) {
      const home = url === origin + path;
      if (!home) await p.goto(url, {waitUntil:'domcontentloaded'});
      const covers = p.locator('main a.cover[data-picture]');
      assert.equal(await covers.count(), home ? 33 : 1, url);
      for (const cover of await covers.all()) {
        await cover.scrollIntoViewIfNeeded();
        const src = await decoded(cover);
        const original = await cover.evaluate(a => a.href);
        assert.ok(src.startsWith('data:image/webp;base64,'), original);
        assert.ok(await cover.locator('img').evaluate((i, home) =>
          i.naturalWidth >= (home ? 640 : Number(i.getAttribute('width'))) &&
          i.clientHeight >= (i.closest('.skill') ? 40 : 150) && getComputedStyle(i).opacity === '1', home), original);
        await cover.tap();
        const photo = p.locator('.picture-stage img');
        await photo.waitFor();
        assert.ok(await photo.evaluate((i, src) => i.currentSrc === src, src), original);
        assert.equal(await p.locator('.picture-bar a').evaluate(a => a.href), original);
        await p.locator('.picture-close').tap();
      }
    }
    // If a policy rejects inline images too, the labeled retry must not collapse in WebKit.
    const notePage = origin + path + 'projects/powvynote/';
    await p.route(notePage, async r => {
      const response = await r.fetch();
      await r.fulfill({response, headers:{...response.headers(), 'content-security-policy':"img-src 'self'"}});
    }, {times:1});
    await p.goto(notePage, {waitUntil:'domcontentloaded'});
    const failed = p.locator('.cover[data-failed]');
    await failed.waitFor();
    assert.ok((await failed.boundingBox()).height > 150);
    assert.equal(await failed.getAttribute('data-failed'), path === '/' ? '重试' : 'Retry');
    await p.route('**/powvynote.webp*', r => r.continue(), {times:1});
    await failed.tap();
    await p.locator('.cover:not([data-pending]) img').waitFor();
    assert.ok((await decoded(p.locator('main .cover'))).includes('powvynote.webp'));

    // A hanging request never fires "error". The preview must be usable before it finishes.
    let sendOriginal;
    const originalReady = new Promise(resolve => { sendOriginal = resolve; });
    await p.route('**/alevel.webp', async r => { await originalReady; await r.continue(); }, {times:1});
    await p.goto(origin + path + '#project-alevel', {waitUntil:'domcontentloaded'});
    await p.locator('#project-alevel .cover').tap();
    const previewPhoto = p.locator('.picture-stage img');
    await previewPhoto.waitFor({timeout:3000});
    assert.equal(await previewPhoto.evaluate(i => i.naturalWidth), 640);
    await p.locator('.picture-zoom').tap();
    await p.locator('.picture-stage.enlarged').waitFor();
    sendOriginal();
    await p.waitForFunction(() => document.querySelector('.picture-stage.enlarged img')?.naturalWidth === 1440);
    await p.locator('.picture-close').tap();
    assert.deepEqual(errors,[]);
    await p.close();
    console.log('PASS', width, path, 'slow start, cover failover, recovery, rev, rotation, 55 offline covers and slow original');
  }
} finally { await browser.close(); }
