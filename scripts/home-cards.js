// Evaluated by build-seo.py with the site's own bilingual data.
function homeCards(lang) {
  const prefix = lang === 'en' ? 'en/' : '';
  const t = k => UI[lang][k];
  const tr = (kind, key, item) => lang === 'en' ? { ...item, ...EN[kind][key] } : item;
  function launch(p) {
    if (p.url.startsWith('https://github.com/')) return `<small>${projectAccess(p, lang).badge}</small>`;
    const external = p.url.startsWith('https://');
    const label = lang === 'en' ? 'Open site' : '直接打开';
    return `<a class="launch" href="${p.url}"${external ? ' target="_blank" rel="noopener"' : ''} aria-label="${label} · ${p.name}">${label} ${external ? '↗' : '→'}</a>`;
  }
  const projectCards = products.map(x => tr('products', x.id, x)).map(p => `
    <article class="card reveal" id="project-${p.id}">
      ${productArt(p.id, {lang, featured:p.id === 'dryrun'})}
      <div class="body">
        <span class="tag red" style="align-self:flex-start">${p.tag}</span>
        <h3 class="title">${p.name}</h3>
        <p>${p.desc}</p>
        <div class="row"><a class="btn" href="${prefix}projects/${p.id}/" data-product="${p.id}" aria-label="${t('enter')} ${p.name}">${t('enter')}</a>${launch(p)}</div>
      </div>
    </article>`);
  const productList = projectCards.slice(0, FEATURED_PROJECT_COUNT).join('');
  const moreProjectList = projectCards.slice(FEATURED_PROJECT_COUNT).join('');

  const skillList = skills.map(x => tr('skills', x.name, x)).map(s => s.repos ? `
    <div class="card skill reveal">
      ${skillArt(s, lang)}
      <div class="body"><h3>${s.name}</h3><p>${s.desc}</p>
        <div class="repo-links">${s.repos.map(r => `<a href="https://github.com/${r.repo}" target="_blank" rel="noopener">${r.name}<span class="stars" data-repo="${r.repo}">☆ —</span></a>`).join('')}</div>
      </div>
    </div>` : `
    <article class="card skill reveal">
      ${skillArt(s, lang)}
      <a class="body" href="https://github.com/${s.repo}" target="_blank" rel="noopener"><h3>${s.name}</h3><p>${s.desc}</p>
        <div class="repo-meta"><span>GitHub ↗</span><span class="stars" data-repo="${s.repo}">☆ —</span></div>
      </a>
    </article>`).join('');

  const postList = posts.map(x => tr('posts', x.id, x)).map(p => `
    <article class="card post reveal" id="article-${p.id}">
      ${postArt(p.id, {lang})}
      <a class="body" href="${prefix}articles/${p.id}/" data-post="${p.id}">
        <div class="meta"><span>#${p.tag}</span><span>${p.date}</span></div>
        <h3 class="title">${p.title}</h3>
        <p>${p.summary}</p><span class="read-link">${lang === "en" ? "Read article" : "阅读全文"} →</span>
      </a>
    </article>`).join('');

  const jobList = jobs.map(x => tr('jobs', x.name, x)).map(j => `
    <div class="job reveal">
      <div><div class="when">${j.when} · ${j.role}</div><h4>${j.name}</h4><p>${j.desc}</p></div>
    </div>`).join('');

  const socialList = socials.map(x => tr('socials', x.name, x)).map(s => `
    <a href="${s.href}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true">${s.icon}</svg>${s.name}</a>`).join('');
  const covers = Object.fromEntries(products.map(p => [p.id, productArt(p.id, {lang, detail:true})]));
  const postCovers = Object.fromEntries(posts.map(p => [p.id, postArt(p.id, {lang, detail:true})]));
  return {productList, moreProjectList, skillList, postList, jobList, socialList, covers, postCovers};
}
