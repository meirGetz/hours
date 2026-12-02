// App entry point: wires the controllers, the router and the timers.
import { $, initSheet } from './core/dom.js';
import { logger } from './core/logger.js';
import { icon } from './core/icons.js';
import { shiftMonth, todayKey } from './core/time.js';
import { state } from './core/state.js';
import { initRouter, go } from './routes/router.js';
import { registerRoutes } from './routes/routes.js';
import { render } from './views/appView.js';
import { renderHero, tickClock } from './views/todayView.js';
import { renderMonth } from './views/monthView.js';
import { initAuth } from './controllers/authController.js';
import { initClock } from './controllers/clockController.js';
import { initLook } from './controllers/lookController.js';
import { initWeather } from './controllers/weatherController.js';
import { initAdmin } from './controllers/adminController.js';
import { initBusiness } from './controllers/businessController.js';
import { initOwner } from './controllers/ownerController.js';
import { initSettings } from './controllers/settingsController.js';
import { captureJoinCode } from './entities/joinCode.js';

function initIcons(){
  document.querySelectorAll('#tabbar [data-icon]').forEach(b => b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon)));
  $('actIcon').outerHTML = icon('dots', 20);
}

function initMainScreen(){
  $('prevM').onclick = () => { state.viewMonth = shiftMonth(state.viewMonth, -1); renderMonth(); };
  $('nextM').onclick = () => { state.viewMonth = shiftMonth(state.viewMonth, 1); renderMonth(); };
  $('days').onclick = e => { const r = e.target.closest('.day'); if(r) go('day', r.dataset.dk); };
  $('editToday').onclick = () => go('day', todayKey());
  $('absToday').onclick = () => go('day', todayKey(), true);
  $('actBtn').onclick = () => go('actions');
}

logger('app').info('start', {url: location.pathname + location.search});
initLook();
initIcons();
initSheet();
registerRoutes();
initRouter();
initMainScreen();
initClock();
initAdmin();
initBusiness();
initOwner();
initSettings();
render();
captureJoinCode();   // stash ?join=CODE before sign-in, so it survives the Google redirect
initAuth();

tickClock(); setInterval(tickClock, 1000);
setInterval(renderHero, 15000);
document.addEventListener('visibilitychange', () => { if(!document.hidden) render(); });
initWeather();
if('serviceWorker' in navigator){
  // A new version was installed while the app is open: reload once, so all files come from the same version
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if(hadController && !window.__reloading){ window.__reloading = true; location.reload(); } });
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
