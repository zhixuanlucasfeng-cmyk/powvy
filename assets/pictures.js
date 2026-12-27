// WebKit can cache a failed request even after the connection returns.
function retryPictureURL(src) {
  const url = new URL(src);
  url.searchParams.set('retry', Date.now());
  return url.href;
}

// Keep the preview in place until the browser has a complete image.
(() => {
  const frames = '.saw-art, .cover[data-picture], .about-portrait, .contact-mascot';
  function watch(img) {
    const frame = img.closest(frames);
    const pending = () => { frame.dataset.pending = img.alt.split(' — ')[0]; };
    const loaded = () => {
      delete frame.dataset.pending;
      delete frame.dataset.failed;
    };
    const failed = () => {
      pending();
      const source = img.parentNode.querySelector('source');
      const small = (source?.srcset || img.srcset).split(' ')[0];
      if (small) {
        // Try the other size once. A failed full-size file won't discard a usable thumbnail.
        if (img.currentSrc === img.src) img.src = small;
        img.removeAttribute('srcset');
        source?.remove();
      } else {
        frame.dataset.failed = document.documentElement.lang === 'en' ? 'Retry' : '重试';
      }
    };
    img.addEventListener('load', loaded);
    img.addEventListener('error', failed);
    if (!img.complete) pending();
    else if (!img.naturalWidth) failed();
  }
  document.querySelectorAll(`:is(${frames}) img`).forEach(watch);

  function retry(frame) {
    delete frame.dataset.failed;
    const img = frame.querySelector('img');
    img.src = retryPictureURL(img.src);
  }
  window.addEventListener('online', () => document.querySelectorAll('[data-failed]').forEach(retry));
  document.addEventListener('click', event => {
    const frame = event.target.closest('a[data-failed]') || event.target.closest('#heroArt')?.querySelector('[data-failed]');
    if (!frame || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    retry(frame);
  });
})();

// Full-size image links also work when scripts or native dialogs are unavailable.
document.addEventListener('click', event => {
  const link = event.target.closest('a[data-picture]');
  if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey ||
      event.shiftKey || event.altKey || !window.HTMLDialogElement?.prototype.showModal) return;
  event.preventDefault();

  const en = document.documentElement.lang === 'en';
  const thumb = link.querySelector('img') || link.closest('.art')?.querySelector('img');
  const title = thumb?.alt.replace(/ — (界面截图|Interface screenshot)$/, '') || link.getAttribute('aria-label') || link.textContent;
  const viewer = document.createElement('dialog');
  viewer.className = 'picture-viewer';
  viewer.setAttribute('aria-label', title);
  viewer.innerHTML = `
    <div class="picture-bar">
      <b></b>
      <button type="button" class="picture-zoom" disabled></button>
      <a target="_blank" rel="noopener">${en ? 'Original' : '原图'} ↗</a>
      <button type="button" class="picture-close" aria-label="${en ? 'Close image' : '关闭大图'}" autofocus>×</button>
    </div>
    <div class="picture-stage"><img><span role="status"></span>
      <button class="picture-retry" type="button" hidden>${en ? 'Retry image' : '重新加载图片'}</button>
    </div>`;
  const stage = viewer.querySelector('.picture-stage');
  const photo = stage.querySelector('img');
  const status = stage.querySelector('[role=status]');
  const zoom = viewer.querySelector('.picture-zoom');
  const original = viewer.querySelector('a');
  const enlarge = en ? 'Zoom in' : '放大';
  viewer.querySelector('b').textContent = photo.alt = title;
  zoom.textContent = enlarge;
  original.href = link.href;
  const retry = stage.querySelector('.picture-retry');
  const loading = en ? 'Loading…' : '加载中…';
  status.textContent = loading;
  photo.hidden = true;
  // Embedded covers can be zoomed immediately, even if the original stalls.
  if (thumb?.srcset.startsWith('data:image/')) {
    photo.srcset = thumb.srcset;
  } else if (thumb?.naturalWidth && thumb.currentSrc !== link.href) {
    stage.style.backgroundImage = `url("${thumb.currentSrc}")`;
  }
  photo.onload = () => {
    stage.style.removeProperty('background-image');
    status.hidden = true;
    photo.hidden = false;
    zoom.disabled = false;
    // Keep the thumbnail selected until the full image is available.
    if (photo.srcset && photo.naturalWidth < Number(thumb.getAttribute('width'))) {
      const full = new Image();
      full.fetchPriority = 'high';
      full.onload = () => { if (viewer.open) photo.removeAttribute('srcset'); };
      full.src = link.href;
    }
  };
  photo.onerror = () => {
    if (thumb?.naturalWidth && photo.src !== thumb.currentSrc) {
      // Browsers can display embedded covers but block opening data URLs in a new tab.
      if (!thumb.currentSrc.startsWith('data:')) original.href = thumb.currentSrc;
      photo.src = thumb.currentSrc;
      return;
    }
    status.hidden = true;
    retry.hidden = false;
  };
  retry.onclick = () => {
    retry.hidden = true;
    status.hidden = false;
    original.href = photo.src = retryPictureURL(link.href);
  };
  photo.src = link.href;

  function toggleZoom(e) {
    const rect = photo.getBoundingClientRect();
    const x = e.target === photo ? (e.clientX - rect.left) / rect.width : .5;
    const y = e.target === photo ? (e.clientY - rect.top) / rect.height : .5;
    const enlarged = stage.classList.toggle('enlarged');
    zoom.textContent = enlarged ? (en ? 'Fit' : '还原') : enlarge;
    if (enlarged) {
      photo.style.width = Math.max(photo.naturalWidth, rect.width * 2) + 'px';
      stage.scrollLeft = photo.width * x - stage.clientWidth / 2;
      stage.scrollTop = photo.height * y - stage.clientHeight / 2;
    } else photo.style.removeProperty('width');
  }
  zoom.onclick = photo.onclick = toggleZoom;
  viewer.querySelector('.picture-close').onclick = () => viewer.close();
  viewer.onclick = e => { if (e.target === stage || e.target === viewer) viewer.close(); };
  viewer.onclose = () => viewer.remove();
  document.body.append(viewer);
  viewer.showModal();
});
