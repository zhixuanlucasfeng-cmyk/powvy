import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {execFileSync} from 'node:child_process';import vm from 'node:vm';
test('trending template escapes text and rejects executable links',()=>{
 const template=readFileSync('.claude/skills/github-trending-analyzer/template.html','utf8');
 const code=template.split('\n').filter(l=>/^const (esc|safeHref) =/.test(l)).join('\n');const context=vm.createContext({URL});vm.runInContext(code+';globalThis.escapeText=esc;globalThis.href=safeHref;',context);
 assert.equal(context.escapeText('<img src=x onerror="bad">'), '&lt;img src=x onerror=&quot;bad&quot;&gt;');assert.equal(context.href('javascript:alert(1)'),'#');assert.equal(context.href('data:text/html,hi'),'#');assert.equal(context.href('https://example.com/'),'https://example.com/');
 assert.ok(template.includes('${esc(p.description)}'));assert.ok(template.includes('${esc(x("summary"))}'));
 const workflow=readFileSync('.github/workflows/trending-fetch.yml','utf8');assert.match(workflow,/permissions:\s*contents: write\s*jobs:/);assert.match(workflow,/actions\/checkout@[a-f0-9]{40}/);
});
test('trending builder cannot close the script with third-party content',()=>{
 const dir=mkdtempSync(join(tmpdir(),'powvy-trending-test-'));
 try{
  writeFileSync(join(dir,'raw.json'),'[]');writeFileSync(join(dir,'analysis.json'),JSON.stringify({date:'2026-12-02',passed:{},excluded:{'x/y':'</script><img src=x onerror=alert(1)>'}}));
  execFileSync('python3',['.claude/skills/github-trending-analyzer/scripts/build_page.py',join(dir,'raw.json'),join(dir,'analysis.json'),join(dir,'output')]);
  const html=readFileSync(join(dir,'output/index.html'),'utf8');assert.ok(!html.includes('</script><img src=x'));assert.ok(html.includes('<\\/script><img src=x'));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
