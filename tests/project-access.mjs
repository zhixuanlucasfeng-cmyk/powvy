import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';

const origin = process.env.POWVY_TEST_ORIGIN || 'http://127.0.0.1:8778';
const browser = await chromium.launch({channel:'chrome'});
try {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(() => {
    Object.defineProperty(navigator,'share',{value: async data => {window.shared = data;}});
  });
  for (const language of ['zh','en']) {
    const home = origin + (language === 'en' ? '/en/' : '/');
    await page.goto(home);
    const projects = await page.locator('[data-product]').evaluateAll(cards =>
      cards.map(card => [card.dataset.product,card.href,card.parentElement.querySelector('.launch')?.href]));
    assert.ok(projects.some(([, , launch]) => launch));
    for (const [id,href,launch] of projects) {
      assert.equal(href, home + 'projects/' + id + '/');
      await page.goto(href);
      assert.ok(await page.locator('h1').innerText());
      const links = await page.locator('.project-links a').evaluateAll(items =>
        items.map(a => ({href:a.href,text:a.innerText})));
      assert.ok(links.length && links.every(a =>
        (a.href.startsWith('https://') || a.href.startsWith(origin + '/')) && !a.href.includes('undefined')), id);
      const website = links.find(a => !a.href.startsWith('https://github.com/'));
      assert.equal(launch,website?.href,id);
      assert.equal(await page.locator('.toolbar a').getAttribute('href'), (language === 'en'?'en/':'./')+'#project-'+id);
      if (['power','powvynote'].includes(id))
        assert.match(await page.locator('.notice').innerText(), language==='zh'?/安装/:/installed/);
      if (id === 'powvynote') {
        assert.match(links.find(a => a.href.endsWith('Windows.zip')).text,/Windows/);
        assert.match(links.find(a => a.href.endsWith('PowvyNote.zip')).text,/Mac/);
      }
      if (['jc-sports-day','restsolar','alevel'].includes(id))
        assert.equal(await page.locator('.connection a').getAttribute('href'),'connection.html');
      if (id === 'dryrun') {
        const answer = page.locator('#trace table');
        assert.ok(!await answer.isVisible());
        await page.locator('#trace summary').click();
        assert.ok(await answer.isVisible());
        assert.deepEqual(await answer.locator('tbody td:last-child').allTextContents(),['3','8','19']);
        await page.locator('#share').click();
        assert.equal(await page.evaluate(() => window.shared.url),'https://powvy.org'+new URL(href).pathname);
        await page.locator('#share-trace').click();
        const shared = await page.evaluate(() => window.shared);
        assert.equal(shared.url,'https://powvy.org'+new URL(href).pathname+'#trace');
        assert.equal(shared.text,await page.locator('#trace-question').textContent());
      }
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth > innerWidth),false,id);
    }
    // Previously shared hash URLs must still resolve to the permanent reader.
    await page.goto(home+'#/product/power',{waitUntil:'commit'});
    await page.waitForURL(home+'projects/power/');
    console.log('PASS', language, projects.length, 'project pages, links, access notices and mobile layout');
  }
  assert.deepEqual(errors,[]);
} finally {await browser.close()}
