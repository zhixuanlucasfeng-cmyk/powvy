import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import worker from '../reach/worker.mjs';

const js = readFileSync('assets/reach.js','utf8');
const origin = 'https://powvy.org';
const link = '/en/projects/dryrun/?via=linkedin#trace';
function launch(url, storage=new Map(), nav={}, status='visible') {
  const got=[], events={}, stop={}, lang={}, window={};
  const document = {visibilityState:status, querySelector:sel=>sel.includes('lang') ? lang : {querySelector:()=>stop},
    addEventListener(name,fn){events[name]=fn}};
  const localStorage={getItem:k=>storage.get(k), setItem:(k,v)=>storage.set(k,v)};
  let timer;
  vm.runInNewContext(js,{self:window,top:window,document,navigator:nav,location:new URL(url,origin),URLSearchParams,localStorage,
    setTimeout:(f,t)=>{assert.equal(t,3000);timer=f},clearTimeout:()=>timer=null,
    fetch:async (target,opt)=>{assert.equal(opt.referrerPolicy,'no-referrer');assert.equal(opt.credentials,'omit');got.push(opt.body);return {ok:true}}});
  return {got,lang,stop,document,view:()=>timer?.(),events,click:(match,trusted=true)=>events.click?.({isTrusted:trusted,type:'click',
    target:{closest:s=>s===match?{parentElement:{open:false}}:null}})};
}
test('one browser, two languages, two projects, two channels and QA',()=>{
  const cache=new Map();
  const d=launch(link,cache);
  assert.equal(d.lang.search,'?via=linkedin');
  d.click('#trace summary',false);
  assert.deepEqual(d.got,[]);
  d.view();
  assert.deepEqual(d.got,['linkedin dryrun view 11']);
  d.click('#trace summary');
  d.click('#trace summary');
  assert.deepEqual(d.got.slice(1),['linkedin dryrun active 11','linkedin dryrun answer 11']);
  const translated=launch(link.replace('/en/','/'),cache);
  translated.click('#trace summary');
  translated.view();
  assert.deepEqual(translated.got,[]);
  const b=launch(link.replace('dryrun','badminton'),cache);
  b.click('.project-links a');
  assert.deepEqual(b.got,['linkedin badminton view 00','linkedin badminton active 00','linkedin badminton open 11']);
  const x=launch(link.replace('linkedin','x'),cache);
  x.click('.project-links a');
  assert.deepEqual(x.got,['x dryrun view 10','x dryrun active 10','x dryrun open 10']);
  const check=launch(link.replace('linkedin','check'),cache);
  check.click('.project-links a');
  assert.ok(check.got.length===3 && check.got.every(x=>x.endsWith(' 11')));
});
test('a background tab, unknown visits, automation, opt-out and storage failure are not engagement',()=>{
  const hidden=launch(link,new Map(),{},'hidden');
  hidden.view();
  hidden.click('.project-links a');
  assert.deepEqual(hidden.got,[]);
  const off=launch(link);off.stop.onclick();
  const broken=launch(link,{get(){throw Error('denied')}});
  for(const t of [off,broken,...[{doNotTrack:'1'},{globalPrivacyControl:true},{webdriver:true}].map(n=>launch(link,new Map(),n)),
    ...[link.replace('linkedin','other'),link.replace('dryrun','other'),link.split('?')[0],'http://localhost'+link].map(u=>launch(u))]){
    t.view();t.click('.project-links a');assert.deepEqual(t.got,[]);
  }
});
test('D1 stores aggregates only. Read attempts, bad inputs, bots and other origins are rejected',async()=>{
  const db=new DatabaseSync(':memory:');
  db.exec(readFileSync('reach/schema.sql','utf8'));
  const env={DB:{prepare:sql=>({bind:(...args)=>({run:()=>db.prepare(sql).run(...args)})})}};
  async function post(body,headers={}) {
    return (await worker.fetch(new Request('https://worker.example/v1',{method:'POST',body,headers:{
      'Content-Length':String(body.length),Origin:origin,...headers}}),env)).status;
  }
  const one='x dryrun active 11';
  for (const msg of ['github badminton answer 11',one+'!',one.replace('11','01'),'X dryrun view 11','x invalid view 11',one.repeat(6)]) assert.equal(await post(msg),400);
  for (const h of [{Origin:'https://example.org'},{DNT:'1'},{'Sec-GPC':'1'},{'User-Agent':'Twitterbot/1.0'}]) assert.equal(await post(one,h),403);
  assert.equal((await worker.fetch(new Request('https://worker.example/v1'),env)).status,404);
  for(const msg of [one,one.replace('11','10'),'check dryrun active 11']) assert.equal(await post(msg),204);
  const row=db.prepare("SELECT * FROM milestones WHERE source!='check'").get();
  assert.deepEqual([row.per_link,row.per_source,row.overall],[2,2,1]);
  db.close();
});
