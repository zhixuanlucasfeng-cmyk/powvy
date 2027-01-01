// Only linked project pages participate. The flags stay in this browser. No user ID.
(() => {
  const source = new URLSearchParams(location.search).get('via');
  const project = location.pathname.match(/^\/(?:en\/)?projects\/(dryrun|badminton)\/$/)?.[1];
  const test = source === 'check';
  if (location.origin !== 'https://powvy.org' || self !== top || !project ||
      !['github','linkedin','x','check'].includes(source) || navigator.doNotTrack === '1' ||
      navigator.globalPrivacyControl || (navigator.webdriver && !test)) return;

  const prefix = test ? 'powvy.check.' : 'powvy.organic.v1.';
  const lang = document.querySelector('.mast .lang');
  if (lang) lang.search = '?via=' + source;
  const notice = document.querySelector('[data-reach]');
  function enabled() {
    try { return !localStorage.getItem('powvy.skipReach'); } catch { return false; }
  }
  if (!enabled()) return;
  if (notice) {
    notice.hidden = false;
    notice.querySelector('button').onclick = () => {
      try { localStorage.setItem('powvy.skipReach', '1'); } catch {}
      notice.hidden = true;
    };
  }
  function count(action) {
    if (!enabled() || document.visibilityState !== 'visible') return;
    const key = prefix + action;
    const entry = source + '/' + project;
    // An array of seen placements, bounded by the small fixed allowlist above.
    try {
      const seen = JSON.parse(localStorage.getItem(key) || '[]');
      if (!Array.isArray(seen) || seen.includes(entry)) return;
      const first = seen.some(s => s.startsWith(source + '/')) ? '00' : seen.length ? '10' : '11';
      localStorage.setItem(key, JSON.stringify([...seen,entry]));
      const cancel = () => {
        try {
          const current = JSON.parse(localStorage.getItem(key) || '[]');
          localStorage.setItem(key, JSON.stringify(current.filter(s => s !== entry)));
        } catch {}
      };
      fetch('https://powvy-organic.zhixuanlucasfeng.workers.dev/v1', {
        method:'POST', keepalive:true, credentials:'omit', referrerPolicy:'no-referrer',
        body:[source,project,action,first].join(' ')
      }).then(r => { if (!r.ok) cancel(); }, cancel);
    } catch {} // No persistent storage, no reliable deduplication. Leave it uncounted.
  }
  let timer, visible = false, input = false;
  function waitForView() {
    clearTimeout(timer);
    visible = false;
    if (document.visibilityState !== 'visible') return;
    timer = setTimeout(() => {
      visible = true;
      count('view');
      if (input) count('active');
    }, 3000);
  }
  document.addEventListener('visibilitychange', waitForView);
  waitForView();
  function interact(event) {
    if (!event.isTrusted || document.visibilityState !== 'visible' || event.target.closest?.('[data-reach]')) return;
    input = true;
    if (event.type === 'click' || event.type === 'auxclick') {
      const open = event.target.closest?.('.project-links a');
      const answer = event.target.closest?.('#trace summary');
      if (open || (answer && !answer.parentElement.open)) {
        count('view');
        count('active');
        count(open ? 'open' : 'answer');
        return;
      }
    }
    if (visible) count('active');
  }
  for (const type of ['wheel','touchmove','keydown','click','auxclick']) {
    document.addEventListener(type, interact, {passive:true});
  }
})();
