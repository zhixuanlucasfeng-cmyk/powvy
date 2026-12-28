// Reading and language navigation work without JavaScript; sharing is optional.
const canonical = document.querySelector('link[rel="canonical"]').href;
const en = document.documentElement.lang === 'en';

function enableShare(id, data) {
  const button = document.getElementById(id);
  const status = document.getElementById(id+'-status');
  let clearStatus;
  function announce(text) {
    status.textContent = text;
    clearTimeout(clearStatus);
    clearStatus = setTimeout(() => { status.textContent = ''; }, 4000);
  }
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      if (navigator.share) await navigator.share({title:document.title,...data});
      else { await navigator.clipboard.writeText(data.url); announce(en?'Link copied':'链接已复制'); }
    } catch(error) {
      if (error.name!=='AbortError') announce((en?'Copy this link: ':'请复制链接：')+data.url);
    }
  });
}

enableShare('share', {url:canonical});
const challenge = document.getElementById('trace-question');
if (challenge) {
  enableShare('share-trace', {url:canonical+'#trace',text:challenge.textContent});
  if (location.hash === '#trace') document.querySelector('.mast .lang').hash = '#trace';
}
