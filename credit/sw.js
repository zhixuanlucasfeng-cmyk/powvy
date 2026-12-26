const CACHE='powvy-credit-v3';
const ASSETS=['/credit/','/credit/power.webp','/credit/manifest.webmanifest','/favicon.png','/assets/site.css','/assets/nav.js','/assets/pictures.js','/assets/chat.js','/assets/chat.css','/assets/pochita.webp','/assets/fonts/dela.woff2'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('powvy-credit-')&&key!==CACHE).map(key=>caches.delete(key))))));
self.addEventListener('fetch',event=>{if(event.request.method==='GET'&&new URL(event.request.url).origin===location.origin)event.respondWith(fetch(event.request).then(response=>{const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));return response}).catch(()=>caches.match(event.request)))});
