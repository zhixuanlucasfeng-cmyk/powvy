"""Check published archive copy against the validator and known accusation bypasses.
This is a lexical regression check, not an editorial approval gate.
"""
import json,pathlib,re,sys,unicodedata
ROOT=pathlib.Path(sys.argv[1]).resolve() if len(sys.argv)>1 else pathlib.Path(__file__).resolve().parents[1]
# Keep the validator's prohibited categories plus the independent review's bypass corpus.
PATTERN=re.compile(r'\b(?:star[- ]farm\w*|marketing shell|scam\w*|fake stars|bought stars|fraudulent project|s\s+c\s+a\s+m|sc4m)\b|刷星|营销壳|诈骗|骗局|营销号|水军刷量|买星|割韭菜项目',re.I)
def prohibited(value):return bool(PATTERN.search(unicodedata.normalize('NFKC',value)))
SAMPLES=['刷星','疑似营销壳','scam','star-farmed','诈骗','骗局','star farming','营销号','水军刷量','买星','fake stars','bought stars','fraudulent project','s c a m','ｓｃａｍ','sc4m','割韭菜项目']
assert all(prohibited(s) for s in SAMPLES)
def walk(o,path=()):
 if isinstance(o,dict):
  for k,v in o.items():yield from walk(v,path+(k,))
 elif isinstance(o,list):
  for i,v in enumerate(o):yield from walk(v,path+(i,))
 elif isinstance(o,str) and prohibited(o):yield path
hits=[];count=0
for f in sorted((ROOT/'trending/data').glob('*.json')):
 obj=json.loads(f.read_text());count+=1
 assert isinstance(obj,dict) and obj.get('date')==f.stem
 for path in walk(obj):
  entry=obj
  for key in path[:2]:entry=entry[key]
  hits.append({'file':f.relative_to(ROOT).as_posix(),'field':list(path),'entry':entry.get('name') if isinstance(entry,dict) else None})
print(json.dumps({'archives':count,'bypass_samples':len(SAMPLES),'hits':hits},ensure_ascii=False))
raise SystemExit(bool(hits))
