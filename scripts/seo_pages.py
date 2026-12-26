"""Static project/article output using only the content already on the homepage."""
import json
import re
from html import escape
from pathlib import Path
from xml.etree.ElementTree import Element, SubElement, ElementTree, register_namespace

ORIGIN = 'https://powvy.org/'
S = 'http://www.sitemaps.org/schemas/sitemap/0.9'
X = 'http://www.w3.org/1999/xhtml'

def page_path(kind, key, language):
    return ('en/' if language == 'en' else '') + kind + '/' + key + '/'

def alternates(kind, key):
    zh = ORIGIN + page_path(kind, key, 'zh')
    en = ORIGIN + page_path(kind, key, 'en')
    return [('zh-Hans',zh),('en',en),('x-default',zh)]

def site_nav(en, other, section):
    home = 'en/' if en else './'
    links = [
        ('projects', home+'#products', '项目', 'Projects'),
        ('skills', home+'#skills', '开源', 'Open Source'),
        ('articles', home+'#articles', '文章', 'Writing'),
        ('about', home+'#about', '关于我', 'About'),
        ('contact', home+'#contact', '联系', 'Contact'),
        ('trending', 'trending/', '热榜', 'Trending'),
        ('tools', home+'tools/', '精选工具', 'Tools'),
        ('credit', 'credit/', 'Credit', 'Credit'),
    ]
    items = []
    for key, href, zh_label, en_label in links:
        attr = ' data-trend' if key == 'trending' else ''
        if key == section:
            attr += ' aria-current="page"' if section == 'tools' else ' aria-current="location"'
        items.append(f'<li><a href="{href}"{attr}>{en_label if en else zh_label}</a></li>')
    return f"""<nav class="mast" aria-label="{'Main navigation' if en else '主导航'}"><div class="mast-inner">
<a class="mast-logo" href="{home}">POWVY<span>!</span></a><div class="mast-actions">
<ul>{''.join(items)}</ul>
<a class="lang" href="{other}" hreflang="{'zh-Hans' if en else 'en'}" aria-label="切换语言 / Switch language">{'中' if en else 'EN'}</a>
</div></div></nav>"""

def build_pages(root, zh_home, en_home, data):
    register_namespace('', S);register_namespace('xhtml', X)
    sitemap = Element('{'+S+'}urlset')
    def add_url(path, languages=()):
        node=SubElement(sitemap,'{'+S+'}url');SubElement(node,'{'+S+'}loc').text=ORIGIN+path
        for language,url in languages:SubElement(node,'{'+X+'}link',{'rel':'alternate','hreflang':language,'href':url})
    home_alts=[('zh-Hans',ORIGIN),('en',ORIGIN+'en/'),('x-default',ORIGIN)]
    for path in ('','en/'):add_url(path,home_alts)
    for path in ('trending/','credit/'):add_url(path)
    tools_alts=[('zh-Hans',ORIGIN+'tools/'),('en',ORIGIN+'en/tools/'),('x-default',ORIGIN+'tools/')]
    for path in ('tools/','en/tools/'):add_url(path,tools_alts)
    for language,home in [('zh',zh_home),('en',en_home)]:
        english=language=='en';home_url=ORIGIN+('en/' if english else '')
        lists = data['lists'][language]
        for kind,source_key in [('projects','products'),('articles','posts')]:
            for original in data[source_key]:
                item={**original,**(data['EN'][source_key].get(original['id'],{}) if english else {})}
                key=item['id'];assert re.fullmatch(r'[\w-]+',key)
                path=page_path(kind,key,language);url=ORIGIN+path
                heading=item.get('title',item.get('name'))
                desc=item.get('summary',item.get('desc',''))
                title=heading+' · Powvy'
                cover=lists['postCovers' if kind=='articles' else 'covers'][key]
                lead=''
                if kind=='articles':
                    body=item['body'];stamp=f'<time datetime="{escape(item["date"])}">{escape(item["date"])}</time> · Lucas Feng'
                else:
                    links=item.get('links') or [{'name':item['name'],'url':item['url']}]
                    for link in links:assert not re.match(r'(?!https?:)[a-zA-Z]+:',link['url']),link['url']
                    actions=[]
                    for link in links:
                        target=escape(link['url'],quote=True)
                        name=escape(link['name'])
                        if target.startswith('https://github.com/') and len(links)==1:
                            label='View on GitHub' if english else '在 GitHub 查看'
                        else:
                            label=('Open ' if english else '打开 ')+name if len(links)==1 else name
                        actions.append(f'<a class="btn" href="{target}" target="_blank" rel="noopener">{label} ↗</a>')
                    lead='<p class="project-intro">'+escape(desc)+'</p><div class="project-links">'+''.join(actions)+'</div>'
                    if key == 'project-a':
                        lead+='<p class="notice">'+('The first load can take a little longer. Keep the tab open while the app starts.' if english else '首次打开可能需要多等一会儿，请保留标签页，等待应用启动。')+'</p>'
                    if all(link['url'].startswith('https://github.com/') for link in links):
                        lead+='<p class="notice">'+('This project needs to be installed locally. See GitHub for setup instructions.' if english else '这个项目需要在本机安装，安装方法见 GitHub。')+'</p>'
                    if key in ('alevel', 'jc-sports-day', 'restsolar'):
                        lead+='<p class="connection"><a href="connection.html" target="_blank" rel="noopener">'+('Page won’t load? Check your connection ↗' if english else '打不开或白屏？检查连接 ↗')+'</a></p>'
                    body='<h2>'+('Key features' if english else '核心功能')+'</h2><ul>'+''.join('<li>'+escape(f)+'</li>' for f in item['features'])+'</ul>'
                    stamp='Project' if english else '项目'
                schema={'@context':'https://schema.org','@type':'Article' if kind=='articles' else 'WebPage','name':heading,'headline':heading,'description':desc,'url':url,'inLanguage':'en' if english else 'zh-Hans','author':{'@type':'Person','name':'Lucas Feng'},'isPartOf':{'@type':'WebSite','name':'Powvy','url':ORIGIN}}
                if picture := re.search(r'<img [^>]*src="([^"]+)"',cover):
                    schema['image']=ORIGIN+picture.group(1)
                if kind=='articles':schema['datePublished']=item['date']
                alts=alternates(kind,key)
                other=page_path(kind,key,'zh' if english else 'en')
                image=ORIGIN+'assets/social/powvy.png'
                html=f'''<!doctype html>
<html lang="{'en' if english else 'zh-CN'}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#131210">
<base href="{'../' * len(path.strip('/').split('/'))}">
<title>{escape(title)}</title><meta name="description" content="{escape(desc,quote=True)}">
<link rel="canonical" href="{url}">
{''.join(f'<link rel="alternate" hreflang="{lang}" href="{href}">' for lang,href in alts)}
<link rel="icon" href="favicon.ico?v=2"><link rel="apple-touch-icon" href="favicon.png?v=2">
<link rel="stylesheet" href="assets/site.css"><link rel="stylesheet" href="assets/detail.css">
<script src="assets/nav.js" defer></script>
<script src="assets/analytics.js" defer></script>
<script src="assets/pictures.js" defer></script>
<link rel="stylesheet" href="assets/chat.css"><script src="assets/chat.js" defer></script>
<meta property="og:type" content="{'article' if kind=='articles' else 'website'}"><meta property="og:site_name" content="Powvy">
<meta property="og:title" content="{escape(title,quote=True)}"><meta property="og:description" content="{escape(desc,quote=True)}"><meta property="og:url" content="{url}">
<meta property="og:locale" content="{'en_US' if english else 'zh_CN'}"><meta property="og:locale:alternate" content="{'zh_CN' if english else 'en_US'}">
<meta property="og:image" content="{image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Powvy makes things.">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{escape(title,quote=True)}"><meta name="twitter:description" content="{escape(desc,quote=True)}"><meta name="twitter:image" content="{image}">
<script type="application/ld+json">{json.dumps(schema,ensure_ascii=False).replace('<',chr(92)+'u003c')}</script>
<script src="assets/detail.js" defer></script></head>
<body>{site_nav(english,other,kind)}
<main><div class="toolbar"><a href="{'en/' if english else './'}#{'article' if kind=='articles' else 'project'}-{key}">{('← All articles' if kind=='articles' else '← All projects') if english else ('← 返回文章' if kind=='articles' else '← 返回项目')}</a>
<button id="share" type="button" hidden>{'Share' if english else '分享'}</button></div>
<p id="share-status" role="status"></p>
<article><div class="article-title"><p class="eyebrow">{escape(item['tag'])} / {stamp}</p><h1>{escape(heading)}</h1>{lead}</div>{cover}<div class="prose">{body}</div></article>
<section class="related"><h2>{'Explore more' if english else '继续阅读'}</h2><ul>{''.join('<li><a href="'+page_path(kind,p['id'],language)+'">'+escape(({**p,**(data['EN'][source_key].get(p['id'],{}) if english else {})}).get('title',data['EN'][source_key].get(p['id'],{}).get('name',p.get('name','')) if english else p.get('name','')))+'</a></li>' for p in data[source_key] if p['id']!=key)}</ul></section>
</main><footer>Powvy · Lucas Feng / <a href="{'en/' if english else './'}">{'Home' if english else '首页'}</a></footer></body></html>'''
                target=root/path/'index.html';target.parent.mkdir(parents=True,exist_ok=True);target.write_text('\n'.join(line.rstrip() for line in html.split('\n')))
                add_url(path,alts)
        # Render the same cards and links even on a browser that blocks scripts.
        for container,css in [('productList','grid'),('postList','grid'),('skillList','grid'),('jobList','timeline'),('socialList','socials')]:
            content = f'<div class="{css}" id="{container}">{lists[container]}</div>'
            if container == 'productList':
                label = data['ui']['moreProjects'] if english else '更多项目'
                content += (f'\n<details class="more-projects"><summary>{escape(label)}</summary>'
                            f'<div class="grid" id="moreProjectList">{lists["moreProjectList"]}</div></details>')
            block = f'<!-- seo:{container} -->\n{content}\n<!-- /seo:{container} -->'
            pattern = f'<!-- seo:{container} -->.*?<!-- /seo:{container} -->'
            home, count = re.subn(pattern,lambda _:block,home,flags=re.S)
            assert count == 1, container
        (root/('en/index.html' if english else 'index.html')).write_text('\n'.join(line.rstrip() for line in home.split('\n')))
    ElementTree(sitemap).write(root/'sitemap.xml',encoding='UTF-8',xml_declaration=True)
    print('Built',len(data['products'])*2,'project pages and',len(data['posts'])*2,'article pages;',len(sitemap),'sitemap URLs')
