/* GSAP is local; all content remains visible if the library cannot load. */
(() => {
  const art = document.querySelector('#heroArt');
  if (!art) return;
  const image = art.querySelector('img');
  const en = document.documentElement.lang === 'en';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'motion-toggle';
  const controls = document.createElement('div');
  const hint = document.createElement('span');
  controls.className = 'saw-controls';
  controls.append(hint, button);
  document.querySelector('.art-actions').prepend(controls);
  const label = en ? 'Tap to rev' : '点击插画加速';
  function showRev(active) {
    controls.classList.toggle('boost', active);
    hint.textContent = active ? (en ? 'Revving ×4' : '正在加速 ×4') : label;
  }
  let paused = reduced.matches, visible = true, rev;
  const speed = {rate: 1};
  const animations = () => art.getAnimations({subtree:true});
  function sync() {
    const ready = image.complete && image.naturalWidth > 0;
    const retry = art.querySelector('.saw-art').dataset.failed;
    art.classList.toggle('ready', ready);
    const stopped = !ready || paused || !visible || document.hidden;
    if (stopped && rev) {
      rev.kill();
      rev = undefined;
      speed.rate = 1;
      updateSpeed();
    }
    animations().forEach(animation => stopped ? animation.pause() : animation.play());
    controls.hidden = !ready || reduced.matches;
    hint.hidden = paused;
    if (!rev) showRev(false);
    const action = retry || (ready && !paused ? label : '');
    art.setAttribute('aria-label', action ? image.alt + ' · ' + action : image.alt);
    button.dataset.paused = String(paused);
    art.disabled = !retry && (!ready || paused || reduced.matches);
    button.textContent = paused ? (en ? 'Play chainsaws' : '播放电锯') : (en ? 'Pause' : '暂停');
  }
  function updateSpeed() { animations().forEach(a => a.updatePlaybackRate(speed.rate)); }
  button.addEventListener('click', () => { paused = !paused; sync(); });
  reduced.addEventListener('change', () => { paused = reduced.matches; sync(); });
  image.addEventListener('load', sync);
  image.addEventListener('error', sync);
  document.addEventListener('visibilitychange', sync);
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
  observer.observe(art);
  art.addEventListener('click', () => {
    if (!art.classList.contains('ready') || paused || !visible || reduced.matches) return;
    rev?.kill();
    showRev(true);
    if (!window.gsap) {
      speed.rate = 4;
      updateSpeed();
      const timer = setTimeout(() => {
        rev = undefined;
        speed.rate = 1;
        updateSpeed();
        showRev(false);
      }, 1000);
      rev = {kill: () => clearTimeout(timer)};
      return;
    }
    rev = gsap.timeline({onComplete: () => { rev = undefined; showRev(false); }}).to(speed, {rate:4,duration:.18,ease:'power2.out',onUpdate:updateSpeed})
      .to(speed,{rate:1,duration:1.1,ease:'power2.inOut',onUpdate:updateSpeed},'+=.35');
  });
  sync();
  if (!window.gsap) return;
  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.from('.byline, .hero h1 > *, .hero-actions', {
      y:14, stagger:.045, duration:.42, ease:'power3.out', clearProps:'transform'
    });

    const chapters = new IntersectionObserver((entries) => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        chapters.unobserve(target);
        gsap.from(target, {scaleX:.14, duration:.55, ease:'power3.out', clearProps:'transform'});
      }
    }, {threshold:.75});
    document.querySelectorAll('[data-chapter-rule]').forEach(rule => chapters.observe(rule));
    return () => {
      chapters.disconnect();
      gsap.killTweensOf('[data-chapter-rule]');
      gsap.set('[data-chapter-rule]', {clearProps:'transform'});
    };
  });
  addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    rev?.kill();
    media.revert();
    observer.disconnect();
  });
  addEventListener('pageshow', () => { observer.observe(art); sync(); });
})();
