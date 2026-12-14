// Deixa a Esteira "instalável" no tablet e abre a tela mesmo com a rede
// oscilando. Sempre tenta a versão nova primeiro (atualização chega sozinha);
// a cópia guardada entra se a rede falhar ou demorar mais de 5 s (14/12/2026:
// com a internet "conectada mas morta" a tela ficava branca esperando). As
// chamadas ao Supabase nunca passam por aqui (são de outro endereço).
const CACHE = "esteira-v2", ESPERA = 5000;
self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", "icone-192.png"])));
});
// Apaga a cópia antiga: o versao.txt?t=... conferido a cada 5 min ficava
// guardado um por um, pra sempre.
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.endsWith("versao.txt")) return;
  const daRede = fetch(e.request).then((r) => {
    if (r.ok) {
      const copia = r.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copia)).catch(() => {});
    }
    return r;
  });
  const guardada = () => caches.match(e.request, {ignoreSearch: true});
  const demorou = new Promise((ok) => setTimeout(ok, ESPERA)).then(guardada).then((g) => g || daRede);
  e.respondWith(Promise.race([daRede, demorou]).catch(() => guardada().then((g) => g || Response.error())));
});
