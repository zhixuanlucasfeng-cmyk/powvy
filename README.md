# Powvy

[访问网站 / Visit the website](https://powvy.org/)

| 直接试试 | Try it |
| --- | --- |
| [x 从 1 开始，每轮乘 2 再加 i，三轮后是多少？](https://powvy.org/projects/dryrun/?via=github#trace) | [Trace three passes of x ← 2x + i, then check your answer](https://powvy.org/en/projects/dryrun/?via=github#trace) |
| [安排 A-Level 复习](https://powvy.org/projects/alevel/) | [Plan your A-Level revision](https://powvy.org/en/projects/alevel/) |
| [查迪拜羽毛球馆的地址和联系方式](https://powvy.org/projects/badminton/?via=github) | [Find court contacts in Deira and International City](https://powvy.org/en/projects/badminton/?via=github) |
| [浏览 GitHub 热榜和 AI 新闻](https://powvy.org/trending/) | [Explore GitHub Trending and AI news](https://powvy.org/trending/) |

## Multilingual AI customer service

I deploy AI support for product businesses: it answers product questions, captures leads, follows price and inventory rules, and hands conversations to a human when needed. English, French and Chinese; a usable first version in seven days.

[Ask about a deployment on WhatsApp](https://wa.me/8618707737002?text=Hi%20Lucas%2C%20I%27m%20interested%20in%20an%20AI%20customer%20service%20deployment.)

![AI customer service deployment](assets/social/ai-customer-service.png)

## 中文

Lucas（Powvy）的中英双语个人网站，采用漫画墨线、网点纸和黑红配色。

- **产品与开源**：AI 工具、学习应用、企业网站及公开 GitHub 仓库。
- **项目文章**：Power、Powvy Habit、Restar Solar 和 A-Level Survival Bureau 的介绍。
- **关于我**：个人简介、学习与项目经历；社交入口目前仅保留 GitHub。
- 支持中英切换、项目与文章详情、保存和分享；星标请求失败时显示兜底状态。

### 本地预览

需要 Git 和 Python 3，无需安装前端依赖或执行构建。

```sh
git clone https://github.com/zhixuanlucasfeng-cmyk/powvy.git
cd powvy
python3 -m http.server 8765 --bind 127.0.0.1
```

打开 [本地页面](http://127.0.0.1:8765/)，按 `Ctrl+C` 停止服务。

### 文件与部署

- `index.html` 保存中英文内容，`scripts/home-cards.js` 生成首页卡片。修改后按下文的构建步骤更新静态页面。
- `assets/site.css` 与 `assets/nav.js` 管理全站导航、配色和本地字体。
- `assets/hero.webp`、`assets/portrait.webp`、`assets/pochita.webp` 分别用于首屏、关于我和联系区。Credit 插画位于 `credit/power.webp`。

GitHub Pages 从 `main` 分支根目录发布。字体随网站提供，GitHub 星标需要联网，前端不包含 GitHub token。

## English

Lucas (Powvy)'s bilingual personal website, with manga-inspired ink lines, halftone textures and a black-and-red palette.

- **Products and open source:** AI tools, study apps, company websites and public GitHub repositories.
- **Project articles:** introductions to Power, Powvy Habit, Restar Solar and A-Level Survival Bureau.
- **About:** a short biography, education and project experience. GitHub is currently the only social link.
- Chinese/English switching, product and article details, saving and sharing, and a fallback when GitHub star counts are unavailable.

### Local preview

Requires Git and Python 3. No frontend dependencies or build step are needed.

```sh
git clone https://github.com/zhixuanlucasfeng-cmyk/powvy.git
cd powvy
python3 -m http.server 8765 --bind 127.0.0.1
```

Open [the local page](http://127.0.0.1:8765/). Press `Ctrl+C` to stop the server.

### Files and deployment

- `index.html` holds the bilingual content. After editing, run the build below to regenerate the cards from `scripts/home-cards.js` and the static pages.
- `assets/site.css` and `assets/nav.js` provide the shared navigation, colors and local fonts.
- `assets/hero.webp`, `assets/portrait.webp` and `assets/pochita.webp` appear on the cover, About and Contact sections. The Credit illustration lives in `credit/power.webp`.

GitHub Pages publishes from the root of `main`. GitHub star counts require an internet connection. The browser uses no GitHub token.

## Website AI chat / 网站 AI 聊天

The Contact section and the chat button in the navigation bar open a bilingual AI assistant using public project information. It follows the site language and links to the existing WhatsApp contact for a human reply. It does not send messages on Lucas’s behalf.

「联系」和导航栏里的聊天按钮已接入中英双语 AI 助手，只使用公开项目资料；需要本人回复时引导至 WhatsApp，不自动转发聊天。服务配置、限流和测试方法见 [chat-api/README.md](chat-api/README.md)。

### 访客留言 / Visitor messages

聊天窗口的「给 Lucas 留言」可保存联系方式和留言，访客可选择附上对话；需主动同意提交。普通聊天不自动保存。管理员在 `/inbox.html` 输入私人密码查看和删除，密码不在仓库中。留言保留约 180 天，不自动发送回复。

Use **Leave Lucas a message** in the chat to submit contact details and a message, with an optional conversation attachment and explicit consent. Regular chats are not saved. The password-protected `/inbox.html` lets the owner read and delete submissions. Messages are retained for about 180 days; no automatic replies are sent.

## 搜索与分享 / Search and sharing

中文首页是 `/`，英文首页是 `/en/`；两者有独立标题、简介、canonical 和互相对应的 hreflang。`sitemap.xml` 只列真实页面，不包含详情弹窗的 `#` 地址。`robots.txt` 公布地图地址；留言后台和连接检查保留 `noindex`。

The Chinese homepage lives at `/`, and the English homepage at `/en/`. Both have static metadata, canonical URLs and reciprocal hreflang links. The sitemap lists real pages, not hash-based dialogs. Private inbox and connection diagnostics remain excluded from indexing.

修改首页后 / After editing the homepage:

```sh
python3 scripts/build-seo.py
python3 tests/seo_test.py
node --test tests/seo-metadata.test.mjs
```

`en/index.html` 从首页已有英文翻译生成，请勿单独编辑。请保留首页的 `google-site-verification` 标签。Search Console 使用 `https://powvy.org/` 资源，提交 `https://powvy.org/sitemap.xml`；所有权验证成功与实际收录是两个不同状态，收录和排名由 Google 决定。

`en/index.html` is generated from the existing translations. Keep the Google verification tag in the homepage. Submit the sitemap in the `https://powvy.org/` Search Console property; verification does not guarantee indexing or rankings.

项目与文章静态页面 / Static detail pages

`python3 scripts/build-seo.py` 从首页数据生成项目和文章的中英文独立页面，同时更新网站地图。修改内容后请重新运行。

The build generates bilingual static project and article pages from the homepage data, including canonical URLs, language alternatives and sharing metadata. Run it after content changes.

精选工具 / Useful tools: `/tools/` and `/en/tools/`. Edit the bilingual entries in `scripts/tools_pages.py`, then run `python3 scripts/build-seo.py`. Each entry links to its official site; descriptions do not claim personal testing. The sitemap now includes 46 URLs.

### 界面测试 / UI tests

安装项目依赖后，保持本地预览运行。在另一个终端使用相同的端口。测试在独立浏览器中运行，模拟剪贴板和用量接口，不发送真实消息。

With the dependencies installed and the preview running, use the same port in a second terminal. Tests use an isolated browser with a simulated clipboard and usage feed. No messages are sent.

```sh
export POWVY_TEST_ORIGIN=http://127.0.0.1:8765
node tests/project-access.mjs
node tests/site-ui.mjs
node tests/pictures.mjs
node tests/mobile-images.mjs
```

更换插画或项目截图后，先运行 `node scripts/build-mobile-images.mjs`（需要 `cwebp`），再运行 `python3 scripts/build-seo.py`。中英文首页内嵌缩略图，项目和文章详情页内嵌原图。日常预览不需要重新生成。

After replacing artwork or screenshots, run `node scripts/build-mobile-images.mjs` with `cwebp` installed, then `python3 scripts/build-seo.py`. Both homepages embed thumbnails. Project and article pages embed the originals. Regular local previews use the checked-in files.

项目标题或截图有变时，在生成静态页面后运行 `node scripts/build-share-cards.mjs` 更新分享图。需要本地 Chrome 和项目的 `playwright-core`。

When a project title or screenshot changes, run `node scripts/build-share-cards.mjs` after the SEO build to refresh link previews. It uses local Chrome and the project's `playwright-core`.

## 访问统计 / Web Analytics

[Cloudflare Web Analytics](https://dash.cloudflare.com/?to=/:account/web-analytics) → `powvy.org` → 选择日期范围，按天查看 Visits 和 Page views。Visits 统计直接进入或从其他网站进入的访问次数，无法按真人去重。仪表盘需要站点管理权限。

The public pages use a manual Cloudflare beacon on `https://powvy.org` only. Visits count entries from direct links and other sites. Page views count page loads. A returning reader can make multiple visits. The dashboard is private.

`assets/analytics.js` 只包含网页公开标识。预览站点、留言后台、连接诊断页和声明拒绝跟踪的浏览器不发送统计请求。勿同时启用自动注入。运行 `node tests/analytics.mjs` 可离线检查接入。

The loader uses only the public site ID. Local previews, the inbox, connection diagnostics and browsers sending Do Not Track or Global Privacy Control are excluded. Keep automatic injection off. Run `node tests/analytics.mjs` to check coverage without sending traffic.

### 推广链接 / Campaign links

DryRun 和 Powvy Badminton 仅对带有指定 `via` 参数的项目页单独统计。页面连续可见 3 秒或有人点开答案、进入产品时计一次到达。有操作的浏览器另计，点进产品不能证明实际使用。首次访问标记仅存于本浏览器，清除本地数据、换浏览器会重新计数。链接转发后仍属于原渠道。

Only these two project pages use first-party link counters. They honor Do Not Track, Global Privacy Control and the link opt-out. The browser retains flags per placement, without a visitor ID. The separate counter stores daily totals in Dubai time. Only the owner can read the database. Exclude the `check` channel from reports. To test offline, run `node --test tests/reach.test.mjs` with Node 22.13 or newer.
