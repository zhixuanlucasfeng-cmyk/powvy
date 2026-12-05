import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';

test('trending template renders text without HTML sinks and rejects unsafe links', () => {
  const template = readFileSync('.claude/skills/github-trending-analyzer/template.html', 'utf8');
  assert.doesNotMatch(template, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|srcdoc/);
  const document = {createElement: () => ({append() {}})};
  const context = vm.createContext({URL, document});
  const code = template.slice(template.indexOf('function element('), template.indexOf('const github ='));
  vm.runInContext(code + ';globalThis.text=element;globalThis.href=link;', context);
  const payload = '<img src=x onerror="bad">';
  assert.equal(context.text('p', '', payload).textContent, payload);
  const hosts = new Set(['github.com']);
  for (const url of ['javascript:alert(1)', 'data:text/html,hi', 'http://github.com/x',
    'https://evil.invalid/x', 'https://user:pass@github.com/x', 'https://github.com:8443/x']) {
    assert.equal(context.href(url, 'link', '', hosts).href, undefined);
  }
  const safe = context.href('https://github.com/example/repo', 'link', '', hosts);
  assert.equal(safe.href, 'https://github.com/example/repo');
  assert.equal(safe.rel, 'noopener noreferrer');
  assert.match(template, /fetch\(`data\/\$\{day\}\.json`/);
  const workflow = readFileSync('.github/workflows/trending-fetch.yml', 'utf8');
  assert.match(workflow, /permissions:\s*contents: write\s*jobs:/);
  assert.match(workflow, /actions\/checkout@[a-f0-9]{40}/);
});

test('validated trending builder cannot close the script with third-party content', () => {
  execFileSync('python3', ['-c', `
import json, runpy
fixture = runpy.run_path('tests/trending-sandbox.test.py')
t = fixture['WorkflowTest']()
t.setUp()
try:
    analysis = t.tmp / 'analysis.json'
    fixture['dump'](analysis, t.report)
    outputs = fixture['build'](t.raw, analysis, t.tmp / 'data', fixture['DAY'])
    page = outputs['index.html']
    assert '</script><img src=x' not in page
    for escaped in ('\\\\u003c', '\\\\u003e', '\\\\u0026', '\\\\u2028', '\\\\u2029'):
        assert escaped in page, escaped
    assert json.loads(outputs['report.json'])['projects'][0]['description'] == fixture['DESCRIPTION']
finally:
    t.doCleanups()
`], {stdio: 'pipe'});
});
