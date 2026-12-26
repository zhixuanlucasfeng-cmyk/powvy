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
    let failNote = true;
    await p.route('**/assets/**/*.webp*', async r => {
      const file = new URL(r.request().url()).pathname.split('/').pop();
      requests.push(file);
      if (file.startsWith('hero') || file.startsWith('badminton-logo')) await gate;
      if (file.startsWith('powvynote') && failNote) return r.abort();
      if (file === 'badminton-logo-small.webp') return r.abort();
      return r.continue();
    });
    await p.goto(origin + path, {waitUntil:'domcontentloaded'});
    const hero = p.locator('#heroArt'), logo = p.locator('#project-badminton .cover');
    const note = p.locator('.skill .cover[href$="/powvynote.webp"]');
    await p.evaluate(() => document.fonts.load('400 40px "Dela Gothic One"'));
    const artBox = await hero.boundingBox();
    assert.ok(artBox.height > 200);
    assert.ok(await hero.isDisabled(), 'do not rev before the artwork has loaded');
    assert.ok(!await p.locator('.saw-chains').isVisible(), 'the chains must not float over the loading preview');
    assert.ok(await p.locator('.art-actions').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight), 'controls below the fold');
    const preview = el => getComputedStyle(el,'::before').backgroundImage.includes('image/webp');
    assert.ok(await p.locator('.saw-art').evaluate(preview));
    await logo.scrollIntoViewIfNeeded();
    assert.ok(await logo.evaluate(preview));
    release();
    const decoded = loc => loc.locator('img').evaluate(async i => {await i.decode();return i.currentSrc;});
    assert.ok((await decoded(hero)).endsWith('/hero-small.webp'));
    await logo.locator('img[src$="badminton-logo.webp"]:not([srcset])').waitFor();
    assert.ok((await decoded(logo)).endsWith('/badminton-logo.webp'));
    assert.equal(requests.filter(x => x==='hero-small.webp').length,1);
    assert.ok(!requests.includes('hero.webp'), 'mobile must not also fetch the full-size hero');
    await hero.scrollIntoViewIfNeeded();
    await p.locator('.saw-chains').waitFor();
    assert.equal((await hero.boundingBox()).height,artBox.height);
    await hero.tap();
    await p.locator('.saw-controls.boost').waitFor();
    await note.scrollIntoViewIfNeeded();
    await p.waitForFunction(() => document.querySelector('.skill .cover[href$="/powvynote.webp"][data-failed]'));
    assert.ok(await note.evaluate(preview));
    failNote = false;
    await p.evaluate(() => dispatchEvent(new Event('online')));
    await p.waitForFunction(() => !document.querySelector('.skill .cover[href$="/powvynote.webp"][data-pending]'));
    assert.ok((await decoded(note)).includes('/powvynote'));
    await note.tap();
    await p.locator('.picture-stage img').waitFor();
    await p.locator('.picture-close').tap();
    // A school Wi-Fi interruption can leave the browser online but break both sizes.
    let blocked = true;
    await p.route(/\/(?:hero|powvynote)(?:-small)?\.webp(?:\?|$)/,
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
    await note.scrollIntoViewIfNeeded();
    await p.waitForFunction(() => document.querySelector('.skill .cover[href$="/powvynote.webp"][data-failed]'));
    assert.ok(await note.evaluate(el => getComputedStyle(el,'::after').display !== 'none'));
    blocked = false;
    await note.tap();
    await p.waitForFunction(() => !document.querySelector('.skill .cover[href$="/powvynote.webp"][data-pending]'));
    assert.ok((await decoded(note)).includes('/powvynote'));
    assert.equal(await p.locator('dialog[open]').count(),0);
    await hero.tap();
    await p.locator('.saw-chains').waitFor();
    assert.ok(await hero.isEnabled());
    await p.setViewportSize({width:844, height:390});
    await p.waitForFunction(() => document.querySelector('.art-actions').getBoundingClientRect().bottom <= innerHeight);
    assert.ok(await p.locator('.hero-actions').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth === innerWidth));

    // The A-Level card starts inside closed <details>. Both image requests may fail on a phone.
    await p.route(/\/alevel(?:-small)?\.webp(?:\?|$)/, r => r.abort());
    await p.setViewportSize({width,height});
    for (const route of ['', 'projects/alevel/', 'articles/alevel/']) {
      await p.goto(origin + path + route, {waitUntil:'domcontentloaded'});
      if (!route) await p.locator('.more-projects summary').tap();
      const covers = p.locator('a.cover[href$="/alevel.webp"]');
      assert.equal(await covers.count(), route ? 1 : 2);
      for (const cover of await covers.all()) {
        await cover.scrollIntoViewIfNeeded();
        await decoded(cover);
        assert.ok(await cover.locator('img').evaluate(i =>
          i.naturalWidth >= 640 && i.clientHeight > 150 && getComputedStyle(i).opacity === '1'));
        await cover.tap();
        await p.locator('.picture-stage img').waitFor();
        assert.equal(await p.locator('.picture-bar a').evaluate(a => a.href), origin + '/assets/projects/screenshots/alevel.webp');
        await p.locator('.picture-close').tap();
      }
    }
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
    console.log('PASS', width, path, 'slow start, cover failover, manual and automatic recovery, rev, full-size Note, rotation, offline A-Level covers and slow original');
  }
} finally { await browser.close(); }
