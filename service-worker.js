const CACHE_NAME = 'fr-pwa-cache-v3';
const urlsToCache = [
    './',
    './index.html',
    './styles.css',
    './manifest.json',
    './js/main.js',
    './js/state.js',
    './js/audio.js',
    './js/shopping-parser.js',
    './js/speech.js'
];

// O Service Worker intercepta requisições de rede para permitir funcionamento offline.
// No evento de instalação, abrimos o cache e adicionamos os arquivos essenciais.
self.addEventListener('install', event => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                return cache.addAll(urlsToCache);
            })
    );
});

// Interceptamos as requisições. Retornamos a versão do cache se disponível,
// caso contrário, fazemos a requisição para a rede.
self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    event.respondWith(
        caches.match(event.request)
            .then(response => {
                if (response) {
                    return response;
                }
                return fetch(event.request);
            })
    );
});

// No evento de ativação, removemos caches antigos se houver mudança na versão do app.
self.addEventListener('activate', event => {
    const cacheWhitelist = [CACHE_NAME];
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheWhitelist.indexOf(cacheName) === -1) {
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});
