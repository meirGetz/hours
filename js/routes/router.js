// Routes: every screen and sheet of the app has a name. Controllers register their handlers here,
// and anything that wants to open a screen calls go(name, ...args) instead of importing the controller.
import { logger } from '../core/logger.js';
const log = logger('router');
const routes = new Map();
const TABS = ['today', 'month'];          // tab panes, in tab-bar order
const PANE = {today: 'paneToday', month: 'paneMonth'};

export function register(name, handler){ routes.set(name, handler); }

export function go(name, ...args){
  log.info('go ' + name, args.filter(a => typeof a !== 'function'));
  if(TABS.includes(name)) return showTab(name);
  const h = routes.get(name);
  if(!h) throw new Error('unknown route: ' + name);
  return h(...args);
}

function showTab(name){
  const cur = document.querySelector('.pane.on');
  const id = PANE[name];
  if(cur && cur.id === id) return;
  const back = cur && TABS.indexOf(name) < Object.values(PANE).indexOf(cur.id);
  document.querySelectorAll('.pane').forEach(p => p.classList.remove('on', 'back'));
  const p = document.getElementById(id); p.classList.add('on'); if(back) p.classList.add('back');
  document.querySelectorAll('#tabbar [data-route]').forEach(b => b.classList.toggle('on', b.dataset.route === name));
  window.scrollTo(0, 0);
}

/** Tab bar buttons route by their data-route; "#month" in the URL (home-screen shortcut) opens the month tab */
export function initRouter(){
  document.querySelectorAll('#tabbar [data-route]').forEach(b => b.onclick = () => go(b.dataset.route));
  if(location.hash === '#month') showTab('month');
}
