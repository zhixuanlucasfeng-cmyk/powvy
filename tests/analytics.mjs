// Intercept every request, including the public hostname. Tests never report traffic.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright-core';

const host = 'https://powvy.org';
const urlList = Array.from(readFileSync('sitemap.xml','utf8').matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1]);
const loader = 'assets/analytics.js';
for (const url of urlList) {
  const file = new URL(url).pathname.slice(1) + 'index.html';
  const html = readFileSync(file,'utf8');
  assert.equal(html.split(loader).length - 1, 1, file);
  assert.ok(!html.includes('data-cf-beacon'), file);
}
for (const file of ['connection.html','inbox.html','404.html']) {
  assert.doesNotMatch(readFileSync(file,'utf8'), /analytics\.js|data-cf-beacon|cloudflareinsights/);
}
assert.ok(readFileSync('.claude/skills/github-trending-analyzer/template.html','utf8').includes(loader));

const browser = await chromium.launch({channel:'chrome'});
try {
  for (const [origin,privacy,expected] of [[host,'',1],['http://localhost:8778','',0],
    ['https://jc.powvy.org','',0],[host,'doNotTrack',0],[host,'globalPrivacyControl',0]]) {
    const page = await browser.newPage();
    const requests = [], errors = [];
    page.on('pageerror', e => errors.push(e.message));
    if (privacy) await page.addInitScript(key => Object.defineProperty(navigator, key, {
      value:key === 'doNotTrack' ? '1' : true
    }),privacy);
    await page.route('**/*', r => {
      if (r.request().isNavigationRequest()) return r.fulfill({contentType:'text/html',
        body:'<script defer src="/assets/analytics.js"></script><script defer src="/assets/analytics.js"></script><a href="#projects">Projects</a>'});
      if (r.request().url() === origin+'/'+loader) return r.fulfill({path:loader,contentType:'text/javascript'});
      requests.push(r.request().url());
      return r.abort();
    });
    await page.goto(origin+'/');
    await page.locator('a').click();
    const tags = page.locator('script[data-cf-beacon]');
    assert.equal(await tags.count(),expected,origin+' '+privacy);
    if (expected) {
      assert.match(JSON.parse(await tags.getAttribute('data-cf-beacon')).token,/^[a-f0-9]{32}$/);
      assert.deepEqual(requests,['https://static.cloudflareinsights.com/beacon.min.js']);
    } else assert.deepEqual(requests,[]);
    assert.deepEqual(errors,[]);
    await page.close();
  }
  console.log('PASS',urlList.length,'public pages, exclusions, privacy signals, duplicate loads, fragment navigation and blocked beacon');
} finally {await browser.close()}
