// Offline-first service worker: the app opens from the device, without waiting for the network.
const CACHE = 'hours-v18';
const SHELL = [
  './',
  './index.html',
  './config.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './css/base.css',
  './css/components.css',
  './css/layout.css',
  './css/weather.css',
  './js/controllers/actionsController.js',
  './js/controllers/adminController.js',
  './js/controllers/attachmentController.js',
  './js/controllers/authController.js',
  './js/controllers/businessController.js',
  './js/controllers/calcController.js',
  './js/controllers/clockController.js',
  './js/controllers/csvController.js',
  './js/controllers/dayController.js',
  './js/controllers/exportController.js',
  './js/controllers/historyController.js',
  './js/controllers/lookController.js',
  './js/controllers/netsuiteController.js',
  './js/controllers/orgController.js',
  './js/controllers/ownerController.js',
  './js/controllers/settingsController.js',
  './js/controllers/weatherController.js',
  './js/core/dom.js',
  './js/core/files.js',
  './js/core/format.js',
  './js/core/icons.js',
  './js/core/logger.js',
  './js/core/state.js',
  './js/core/time.js',
  './js/entities/absence.js',
  './js/entities/audit.js',
  './js/entities/holiday.js',
  './js/entities/joinCode.js',
  './js/entities/look.js',
  './js/entities/netsuiteConfig.js',
  './js/entities/orgTree.js',
  './js/entities/project.js',
  './js/entities/settings.js',
  './js/entities/weatherScene.js',
  './js/entities/workDay.js',
  './js/infrastructure/firebase.js',
  './js/infrastructure/repositories/auditRepository.js',
  './js/infrastructure/repositories/businessRepository.js',
  './js/infrastructure/repositories/dayRepository.js',
  './js/infrastructure/repositories/fileRepository.js',
  './js/infrastructure/repositories/localStore.js',
  './js/infrastructure/repositories/memberRepository.js',
  './js/infrastructure/repositories/migrationRepository.js',
  './js/infrastructure/repositories/netsuiteRepository.js',
  './js/infrastructure/repositories/paths.js',
  './js/infrastructure/repositories/teamRepository.js',
  './js/infrastructure/weatherApi.js',
  './js/main.js',
  './js/routes/router.js',
  './js/routes/routes.js',
  './js/services/attachmentService.js',
  './js/services/csvService.js',
  './js/services/dayService.js',
  './js/services/exportLimitService.js',
  './js/services/messageService.js',
  './js/services/netsuiteService.js',
  './js/services/payrollService.js',
  './js/services/presenceService.js',
  './js/services/reportService.js',
  './js/services/statsService.js',
  './js/views/adminView.js',
  './js/views/appView.js',
  './js/views/holidayView.js',
  './js/views/monthView.js',
  './js/views/partials.js',
  './js/views/sheets/businessSheets.js',
  './js/views/sheets/calcSheet.js',
  './js/views/sheets/csvSheet.js',
  './js/views/sheets/daySheet.js',
  './js/views/sheets/exportSheets.js',
  './js/views/sheets/lookSheet.js',
  './js/views/sheets/netsuiteSheets.js',
  './js/views/sheets/orgSheet.js',
  './js/views/sheets/ownerSheets.js',
  './js/views/sheets/projectSheet.js',
  './js/views/sheets/settingsSheet.js',
  './js/views/statusView.js',
  './js/views/todayView.js',
  './js/views/weatherView.js'
];
// Install: download the whole version at once, so a version is never mixed with another one.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// The app's own files and the Firebase SDK (versioned URLs) are served from the cache: no network on start.
// A new version arrives as a new sw.js (CACHE name changes), which downloads the new set and replaces the old one.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const ours = u.origin === location.origin;
  const sdk = u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/');
  if (!ours && !sdk) return;
  e.respondWith(
    caches.match(e.request, {ignoreSearch: ours}).then(hit => hit || fetch(e.request).then(r => {
      if (r.ok && sdk) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
      return r;
    }).catch(() => ours ? caches.match('./index.html') : undefined))
  );
});
