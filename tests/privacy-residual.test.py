"""Hash-only residual scan. Includes published trending archives; excludes third-party raw inputs.
Functional identity-bearing references require exact per-file hashed URL/identifier entries.
Run: python3 tests/privacy-residual.test.py [tree-root]
"""
import collections, hashlib, json, pathlib, re, sys
ROOT = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv)>1 else pathlib.Path(__file__).resolve().parents[1]
TERMS = [('name_handle', 'c62acded7488c2bafa2059c1b3ae797145fd76deb1d182dbfe8071ba894d1988', 'word'), ('name_first_last', '4d3c0fa4b08b4de2dd50807c830d5704faf1de5fa68ce3ef7fe15763f67e0dd1', 'word'), ('city', '22ff277b10da3a6fbabf7b4a7385855f24fe3bb04a4688bbf35d092a0740344c', 'word'), ('city', 'zh:6555034669361e0253da1ba4c8b781aed51eb5315ba3ba484b698430f28cd117', 'cjk'), ('country', 'f84a347034749ea1db6249ac32a33eeba554c3b9a391a3bbc05826bf4a243261', 'word'), ('country', 'ccce216a59d326e4558deaf23925163d8f4cad058dc6facf3758a8da5a32a83b', 'word'), ('country', 'zh:20e2113f5d9b94c30de9d2544f48e0370b770e2eadf01bae0c66687ac05b9755', 'cjk')]
ALLOW = json.loads((pathlib.Path(__file__).parent/'privacy-residual-allowlist.json').read_text())
def H(s): return hashlib.sha256(s.lower().encode()).hexdigest()
def candidates(text):
    words = re.findall(r'[a-z0-9]+', text.lower())
    for n in (1,2,3):
        for i in range(len(words)-n+1): yield H(' '.join(words[i:i+n]))
    for run in re.findall(r'[㐀-鿿]+', text):
        for n in (2,3,4):
            for i in range(len(run)-n+1): yield 'zh:'+H(run[i:i+n])
def in_scope(p):
    f=p.relative_to(ROOT).as_posix()
    return (p.is_file() and not p.is_symlink() and
      (f in ('scripts/seo_pages.py','scripts/build-seo.py','.claude/skills/github-trending-analyzer/scripts/publish.py','.claude/skills/github-trending-analyzer/template.html') or
       (not any(x.startswith('.') for x in p.relative_to(ROOT).parts) and
        p.relative_to(ROOT).parts[0] not in {'node_modules','tests','scripts','docs','tools','graphify-out'} and
        not f.startswith('trending/_raw/') and p.suffix in {'.html','.js','.mjs','.json','.xml','.txt'})))
def scan():
    hits=[]; scanned=0
    for p in sorted(ROOT.rglob('*')):
        # Avoid traversing symlink node_modules (Path.rglob does not follow it).
        if not in_scope(p): continue
        f=p.relative_to(ROOT).as_posix(); text=p.read_text(errors='replace'); scanned+=1
        counts=collections.Counter(candidates(text))
        for category,digest,kind in TERMS:
            if category != 'name_handle' and counts[digest]:
                hits.append({'file':f,'category':category,'count':counts[digest]})
        # Remove only exact allowlisted functional URLs or repo identifiers, then check for handles.
        allowed={x['sha256'] for x in ALLOW if x['file']==f}
        clean=re.sub(r'https?://[^\s"\'`<>\\]+|[a-z0-9-]+/[a-zA-Z0-9_.-]+',
                     lambda m: '' if H(m[0]) in allowed else m[0],text)
        remaining=collections.Counter(candidates(clean))
        for category,digest,kind in TERMS:
            if category=='name_handle' and remaining[digest]:
                hits.append({'file':f,'category':category,'count':remaining[digest]})
    print(json.dumps({'scanned_files':scanned,'hits':hits},ensure_ascii=False))
    return hits
if __name__=='__main__': raise SystemExit(bool(scan()))
