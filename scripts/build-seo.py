"""Build the English entry from the existing homepage translations.
Run python3 scripts/build-seo.py after changing index.html; no third-party packages.
"""
from base64 import b64encode
import json
import re
import subprocess
from html import escape
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
source = (ROOT / 'index.html').read_text()
# The site already owns these translations; don't maintain a second copy.
js = source[source.index('const GH ='):source.index('let lang = document.documentElement.lang')]
# Cards ship with a small image. Each detail page carries only its own original.
art = ROOT / 'assets/projects'
for original in [art / 'badminton-logo.webp', *sorted((art / 'screenshots').glob('*.webp'))]:
    if original.stem.endswith('-small'):
        continue
    key = 'badminton' if original.parent == art else original.stem
    small = original.with_name(original.stem + '-small.webp')
    for slot, path in [('card', small), ('detail', original)]:
        encoded = b64encode(path.read_bytes()).decode('ascii')
        js += f'PROJECT_COVERS[{json.dumps(key)}].{slot} = "data:image/webp;base64,{encoded}";\n'
js += (ROOT / 'scripts/home-cards.js').read_text()
js += """
({
  ui:EN.ui, EN, products, posts, featuredCount:FEATURED_PROJECT_COUNT,
  lists:{zh:homeCards('zh'),en:homeCards('en')}
})
"""
runner = """
const source = require("node:fs").readFileSync(0, "utf8");
const data = require("node:vm").runInNewContext(source, {}, {timeout:1000});
process.stdout.write(JSON.stringify(data));
"""
result = subprocess.run(['node','-e',runner],input=js,text=True,capture_output=True,check=True)
data = json.loads(result.stdout)
translations = data['ui']

class TranslatedContent(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=False)
        self.text, self.stack, self.targets, self.edits = text, [], [], []
        self.lines = [0]
        for line in text.splitlines(keepends=True): self.lines.append(self.lines[-1] + len(line))
    def position(self):
        row, col = self.getpos()
        return self.lines[row - 1] + col
    def handle_starttag(self, tag, attrs):
        if tag in {'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}: return
        self.stack.append(tag)
        key = dict(attrs).get('data-i18n')
        if key:
            assert key in translations, key
            self.targets.append((len(self.stack), tag, self.position()+len(self.get_starttag_text()), key))
    def handle_endtag(self, tag):
        if self.targets and self.targets[-1][:2] == (len(self.stack),tag):
            _,_,start,key = self.targets.pop()
            self.edits.append((start,self.position(),translations[key]))
        if self.stack and self.stack[-1] == tag: self.stack.pop()

parser = TranslatedContent(source); parser.feed(source)
assert not parser.targets
text = source
for start,end,replacement in sorted(parser.edits,reverse=True):text=text[:start]+replacement+text[end:]
title = 'Lucas Feng (Powvy) · AI Tools, A-Level Revision and Badminton'
desc = 'Explore AI tools by Lucas Feng, run Cambridge pseudocode, plan A-Level revision or find a Dubai badminton club. Try the projects and read how they were built.'
text=text.replace('<html lang="zh-CN">','<html lang="en">',1).replace('<head>','<head>\n<base href="../">',1)
text=text.replace('Powvy · Lucas Feng 的 AI 工具、学习产品与开源项目',title).replace('在线练习 Cambridge 伪代码、规划 A-Level 复习，或查找迪拜羽毛球馆。浏览 Lucas Feng 开发的 AI 工具、开源项目和制作笔记。',desc)
for attr in ['<link rel="canonical" href=', '<meta property="og:url" content=']:
 text=text.replace(attr+'"https://powvy.org/"',attr+'"https://powvy.org/en/"',1)
text=text.replace('property="og:locale" content="zh_CN"','property="og:locale" content="en_US"',1).replace('property="og:locale:alternate" content="en_US"','property="og:locale:alternate" content="zh_CN"',1)
# A base URL fixes assets, while hash links must remain on the English page.
text=text.replace('href="#','href="en/#')
text=text.replace('id="langBtn" href="en/" hreflang="en"', 'id="langBtn" href="./" hreflang="zh-Hans"',1)
text=text.replace('aria-label="切换语言 / Switch language">EN</a>', 'aria-label="切换语言 / Switch language">中</a>',1)
text=text.replace('href="tools/"','href="en/tools/"')
(ROOT/'en').mkdir(exist_ok=True)
(ROOT/'en/index.html').write_text(text)
# Standalone pages and crawlable homepage lists share the same project data.
from seo_pages import build_pages
build_pages(ROOT, source, text, data)
print('Built English homepage:',len(parser.edits),'translated elements')

from tools_pages import build_tools
build_tools(ROOT)
