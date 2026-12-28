// Keep the rendered language and detail dialog metadata in sync.
// Social crawlers receive the static metadata in / and /en/ without JavaScript.
function updatePowvySEO(language, detail) {
  const en = language === 'en';
  const defaults = en ? {
    title: 'Lucas Feng (Powvy) · AI Tools, A-Level Revision and Badminton',
    description: 'Explore AI tools by Lucas Feng, run Cambridge pseudocode, plan A-Level revision or find a Dubai badminton club. Try the projects and read how they were built.'
  } : {
    title: 'Powvy · Lucas Feng 的 AI 工具、学习产品与开源项目',
    description: '在线练习 Cambridge 伪代码、规划 A-Level 复习，或查找迪拜羽毛球馆。浏览 Lucas Feng 开发的 AI 工具、开源项目和制作笔记。'
  };
  const {title, description} = detail || defaults;
  document.title = title;
  for (const [selector, value] of [
    ['meta[name="description"]', description],
    ['meta[property="og:title"]', title], ['meta[name="twitter:title"]', title],
    ['meta[property="og:description"]', description], ['meta[name="twitter:description"]', description],
    ['meta[property="og:locale"]', en ? 'en_US' : 'zh_CN']
  ]) document.querySelector(selector)?.setAttribute('content', value);
}
