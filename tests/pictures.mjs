// Serve the site locally. Exercise the same full-size links with a mouse and touch.
import {chromium, webkit} from 'playwright-core';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const origin = process.env.POWVY_TEST_ORIGIN || 'http://127.0.0.1:8778';
const routes = Array.from(readFileSync('sitemap.xml','utf8').matchAll(/<loc>https:\/\/powvy\.org([^<]*)<\/loc>/g), m => m[1]);
const browser = process.env.WEBKIT_PATH
  ? await webkit.launch({executablePath:process.env.WEBKIT_PATH})
  : await chromium.launch({channel:'chrome'});
try {
  for (const width of [390, 1366]) {
    const mobile = width < 600;
    const page = await browser.newPage({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile,
      locale:'zh-CN',serviceWorkers:'block'});
    page.setDefaultTimeout(6000);
    const errors = [], sources = new Set();
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => {if (r.url().startsWith(origin) && r.status() >= 400) errors.push(r.url());});
    await page.route(/^https:/, r => r.abort());
    const click = loc => mobile ? loc.tap() : loc.click();
    const viewer = page.locator('.picture-viewer[open]');
    let count = 0;
    for (const path of [...routes, '/connection.html']) {
      await page.goto(origin + path, {waitUntil:'domcontentloaded'});
      const home = path === '/' || path === '/en/';
      if (home) {
        await click(page.locator('.more-projects summary'));
        for (const sel of ['.art','.about-portrait']) {
          assert.equal(await page.locator(sel).evaluate(e => getComputedStyle(e,'::before').content), 'none');
        }
      }
      const links = page.locator('main a[data-picture]');
      const expected = home ? 36 : path === '/connection.html' || path === '/trending/' ? 0 : 1;
      assert.equal(await links.count(), expected, path);
      const orphan = await page.locator('main img:not(a[data-picture] img, #heroArt img)').count();
      assert.equal(orphan, 0, path);
      for (const link of await links.all()) {
        const url = await link.evaluate(e => e.href);
        assert.ok(url.startsWith(origin + '/') && !url.endsWith('-small.webp'),url);
        await click(link);
        const photo = viewer.locator('img');
        await photo.waitFor({state:'visible'});
        assert.equal(await photo.evaluate(e => e.src),url);
        const width = await link.evaluate(a => a.querySelector('img.project-art')?.getAttribute('width'));
        if (width) await page.waitForFunction(w => document.querySelector('.picture-stage img').naturalWidth === w, Number(width));
        assert.ok(await photo.evaluate(e => e.naturalWidth > 0 && e.clientWidth > 0 && e.clientHeight > 0));
        assert.equal(await viewer.locator('a').evaluate(e => e.href),url);
        if (path.startsWith('/en/')) assert.doesNotMatch(await viewer.innerText(), /[\u4e00-\u9fff]/);
        if (!sources.has(url)) {
          const rect = await photo.boundingBox();
          await click(viewer.locator('.picture-zoom'));
          assert.ok((await photo.boundingBox()).width > rect.width * 1.9);
          await click(photo);
          assert.ok(Math.abs((await photo.boundingBox()).width - rect.width) < 2);
        }
        if (count % 3 === 0) await page.keyboard.press('Escape');
        else if (count % 3 === 1) await click(viewer.locator('.picture-close'));
        else await page.mouse.click(2,100);
        await viewer.waitFor({state:'detached'});
        assert.equal(page.url(),origin + path);
        if (home) assert.ok(await link.evaluate(e => {
          const r = e.getBoundingClientRect();
          return r.bottom > 0 && r.top < innerHeight;
        }), 'Closing displaced the page: ' + url);
        sources.add(url);
        count++;
      }
      if (home || path === '/trending/' || path === '/credit/' || path === '/connection.html') {
        await click(page.locator('.chat-launch'));
        await click(page.locator('#powvy-chat .chat-icon'));
        await viewer.locator('img').waitFor({state:'visible'});
        assert.equal(await viewer.locator('img').evaluate(e => e.src), origin + '/assets/pochita.webp');
        await page.keyboard.press('Escape');
        await viewer.waitFor({state:'detached'});
        assert.ok(await page.locator('#powvy-chat').isVisible());
        await click(page.locator('.chat-close'));
        count++;
      }
    }
    assert.deepEqual(errors,[]);
    console.log('PASS', width, count, 'previews,', sources.size, 'full-size files, both languages, zoom and close');
    // An unavailable full-size asset must not discard a working thumbnail.
    if (mobile) {
      await page.goto(origin + '/');
      const cover = page.locator('#project-jc-sports-day .cover');
      await cover.scrollIntoViewIfNeeded();
      const small = await cover.locator('img').evaluate(async image => {await image.decode(); return image.currentSrc;});
      assert.ok(small.startsWith('data:image/webp;base64,'));
      await page.route('**/jc-sports-day.webp', r => r.abort());
      await click(cover);
      await viewer.locator('img').waitFor({state:'visible'});
      assert.ok(await viewer.locator('img').evaluate((e, small) => e.currentSrc === small, small));
      await click(viewer.locator('.picture-close'));
    }
    await page.close();
  }
} finally { await browser.close(); }
