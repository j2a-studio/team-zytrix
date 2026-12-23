// J2A Ops: app ki file aur Firebase SDK device par rakhta hai, taake foran aur bina net ke khule.
// Sirf Ops ka page aur Firebase files chhuta hai. Purana system aur baqi sab seedha net se.
const PAGE = new URL(self.location).searchParams.get('p') || '/';
const CACHE = 'j2aops-' + PAGE;
const FB = 'https://www.gstatic.com/firebasejs/10.13.0/';
const SDK = ['app', 'auth', 'database'].map(n => FB + 'firebase-' + n + '-compat.js');

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all([
    c.addAll(SDK),
    fetch(PAGE, { cache: 'no-cache' }).then(r => { if (r.ok) return c.put(PAGE, r); })
  ])));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

async function refresh(old) {
  const r = await fetch(PAGE, { cache: 'no-cache' });
  if (!r.ok || r.redirected) return r;
  const text = await r.clone().text();
  if (!text.includes('<title>J2A Ops</title>')) return r;          // ghalat page kabhi save na ho
  await (await caches.open(CACHE)).put(PAGE, r.clone());
  if (old && (await old.text()) !== text)
    (await self.clients.matchAll({ includeUncontrolled: true })).filter(c => new URL(c.url).pathname === PAGE).forEach(c => c.postMessage('j2a-new'));
  return r;
}

self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET') return;
  if (u.href.startsWith(FB)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(u.href).then(h => h || fetch(u.href).then(r => { if (r.ok) c.put(u.href, r.clone()); return r; }))));
    return;
  }
  if (q.mode === 'navigate' && u.origin === self.location.origin && u.pathname === PAGE)
    e.respondWith(caches.open(CACHE).then(c => c.match(PAGE)).then(hit => {
      if (!hit) return refresh(null);
      // Pehle device wali file (foran), naya version peeche se
      e.waitUntil(new Promise(r => setTimeout(r, 1500)).then(() => refresh(hit.clone())).catch(() => {}));
      return hit.clone();
    }));
});
