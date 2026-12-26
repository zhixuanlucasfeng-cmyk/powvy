// The links remain readable without JS. Only collapse them once the toggle works.
(() => {
  const nav = document.querySelector('.mast');
  const content = document.querySelector('main, .hero');
  let skip = document.querySelector('.skip-link');
  if (content && !skip) {
    content.id ||= 'content';
    content.tabIndex = -1;
    skip = document.createElement('a');
    skip.className = 'skip-link';
    skip.href = location.pathname + location.search + '#' + content.id;
    nav.before(skip);
  }
  const list = nav.querySelector('ul');
  const lang = nav.querySelector('.lang');
  const trend = nav.querySelector('[data-i18n="nav6"], [data-trend]');
  const shortcut = trend.cloneNode(true);
  shortcut.className = 'nav-trend';
  lang.before(shortcut);
  const menu = document.createElement('button');
  menu.className = 'menu-toggle';
  menu.type = 'button';
  list.id = 'site-links';
  menu.setAttribute('aria-controls', list.id);
  lang.after(menu);

  function toggle(open) {
    nav.classList.toggle('menu-open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  function localize() {
    const en = document.documentElement.lang === 'en';
    if (skip) skip.textContent = en ? 'Skip to content' : '跳到正文';
    nav.setAttribute('aria-label', en ? 'Main navigation' : '主导航');
    menu.setAttribute('aria-label', en ? 'Menu' : '菜单');
    if (trend.hasAttribute('aria-current')) shortcut.setAttribute('aria-current', 'page');
    // Trending and Credit share one URL per page in both languages.
    if (nav.hasAttribute('data-localize')) {
      const home = en ? '/en/' : '/';
      nav.querySelector('.mast-logo').href = home;
      const labels = {
        '#products': ['项目', 'Projects'], '#skills': ['开源', 'Open Source'],
        '#articles': ['文章', 'Writing'], '#about': ['关于我', 'About'], '#contact': ['联系', 'Contact']
      };
      for (const link of list.querySelectorAll('a[href*="#"]')) {
        link.href = home + link.hash;
        link.textContent = labels[link.hash][en ? 1 : 0];
      }
      trend.textContent = en ? 'Trending' : '热榜';
      const tools = list.querySelector('[data-tools]');
      tools.href = home + 'tools/';
      tools.textContent = en ? 'Tools' : '精选工具';
    }
    shortcut.textContent = trend.textContent;
  }
  localize();
  new MutationObserver(localize).observe(document.documentElement, {attributes:true,attributeFilter:['lang']});
  toggle(false);
  nav.classList.add('enhanced');
  menu.onclick = () => {
    const open = !nav.classList.contains('menu-open');
    toggle(open);
    if (open) list.querySelector('a').focus({preventScroll:true});
  };
  nav.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link || event.target.closest('.lang, .chat-launch')) toggle(false);
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link && link.origin === location.origin && (/\/(trending|credit)\/$/.test(link.pathname) || link.pathname.endsWith('/connection.html'))) {
      try { localStorage.setItem('powvy-lang', document.documentElement.lang === 'en' ? 'en' : 'zh'); } catch {}
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('menu-open')) {
      toggle(false);
      menu.focus();
    }
  });
  for (const event of ['pointerdown', 'focusin']) document.addEventListener(event, e => {
    if (!nav.contains(e.target)) toggle(false);
  });
  matchMedia('(max-width:1120px)').addEventListener('change', () => toggle(false));
})();
