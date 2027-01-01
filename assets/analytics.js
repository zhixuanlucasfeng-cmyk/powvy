// Public Cloudflare site identifier. No account credentials or custom events.
if (location.origin === 'https://powvy.org' && navigator.doNotTrack !== '1' &&
    !navigator.globalPrivacyControl && new URLSearchParams(location.search).get('via') !== 'check' &&
    !document.querySelector('script[data-cf-beacon]')) {
  const beacon = document.createElement('script');
  beacon.type = 'module';
  beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  beacon.dataset.cfBeacon = '{"token":"66b6cfa194ae426b94320636adda8bdc","spa":false}';
  document.head.append(beacon);
}
