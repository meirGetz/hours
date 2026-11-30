// Routes: every screen and sheet of the app has a name. Controllers register their handlers here,
// and anything that wants to open a screen calls go(name, ...args) instead of importing the controller.
//
// The four tabs (today, month, admin, settings) sit side by side in one track:
// tap the tab bar or swipe sideways to move between them. Admin is skipped when it is hidden.
import { logger } from '../core/logger.js';
import { closeSheet } from '../core/dom.js';
const log = logger('router');
const routes = new Map();
const TABS = ['today', 'month', 'admin', 'settings'];          // tab-bar order (right to left)
const PANE = {today: 'paneToday', month: 'paneMonth', admin: 'paneAdmin', settings: 'paneSettings'};
const tabHooks = {};                                           // name -> {enter, leave}
let current = 'today', enterTimer;

export function register(name, handler){ routes.set(name, handler); }
/** Called when a tab becomes visible / stops being visible (e.g. load data, stop live listeners) */
export function onTab(name, hooks){ tabHooks[name] = hooks; }

export function go(name, ...args){
  log.info('go ' + name, args.filter(a => typeof a !== 'function'));
  if(TABS.includes(name)){ closeSheet(); showTab(name); return; }
  const h = routes.get(name);
  if(!h) throw new Error('unknown route: ' + name);
  return h(...args);
}

const pane = name => document.getElementById(PANE[name]);
const visibleTabs = () => TABS.filter(t => pane(t).style.display !== 'none');
const slider = () => document.getElementById('slider');
const width = () => document.getElementById('track').clientWidth;

/** Position of the slider for a tab. RTL: the first tab is on the right, the next one to its left. */
function offsetOf(name){ return visibleTabs().indexOf(name) * width(); }
function place(px, animate){ const s = slider(); s.classList.toggle('anim', !!animate); s.style.transform = `translateX(${px}px)`; }

export function showTab(name, animate = true){
  const tabs = visibleTabs();
  if(!tabs.includes(name)) name = 'today';
  const prev = current;
  current = name;
  place(offsetOf(name), animate);
  document.querySelectorAll('#tabbar [data-route]').forEach(b => b.classList.toggle('on', b.dataset.route === name));
  document.getElementById('tabDots').innerHTML = tabs.map(t => `<i class="${t === name ? 'on' : ''}"></i>`).join('');
  if(prev !== name){
    tabHooks[prev] && tabHooks[prev].leave && tabHooks[prev].leave();
    // load the new tab after the slide finishes, so the animation stays smooth
    clearTimeout(enterTimer);
    const enter = () => current === name && tabHooks[name] && tabHooks[name].enter && tabHooks[name].enter();
    if(animate) enterTimer = setTimeout(enter, 340); else enter();
  }
}
export const currentTab = () => current;
/** After a tab is shown or hidden (e.g. admin rights changed) */
export function refreshTabs(){ showTab(current, false); }

/* ---- swipe between tabs ---- */
function initSwipe(){
  const track = document.getElementById('track');
  let d = null, swallowClick = false;
  const skip = el => el.closest('textarea, [contenteditable], input[type=range], .noswipe');   // a tap on a field still works; only a sideways drag swipes
  track.addEventListener('pointerdown', e => {
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    if(skip(e.target)) return;
    d = {x: e.clientX, y: e.clientY, t: Date.now(), axis: null, base: offsetOf(current)};
  });
  track.addEventListener('pointermove', e => {
    if(!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if(!d.axis){
      if(Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      d.axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'x' : 'y';      // clearly sideways, otherwise it is a scroll
      if(d.axis === 'x') try{ track.setPointerCapture(e.pointerId); }catch(x){}
    }
    if(d.axis !== 'x') return;
    d.lastX = e.clientX;
    const max = (visibleTabs().length - 1) * width();
    let px = d.base + dx;
    if(px < 0) px /= 3; if(px > max) px = max + (px - max) / 3;   // resist at the edges
    place(px, false);
  });
  const end = e => {
    if(!d) return;
    if(d.axis === 'x'){
      const dx = (e.type === 'pointercancel' ? (d.lastX ?? d.x) : e.clientX) - d.x, v = dx / Math.max(1, Date.now() - d.t), tabs = visibleTabs();
      let i = tabs.indexOf(current);
      if(Math.abs(dx) > width() * 0.25 || Math.abs(v) > 0.5) i += dx > 0 ? 1 : -1;   // drag right → next tab (RTL)
      showTab(tabs[Math.max(0, Math.min(tabs.length - 1, i))]);
      swallowClick = true; setTimeout(() => swallowClick = false, 0);
    }
    d = null;
  };
  track.addEventListener('pointerup', end);
  track.addEventListener('pointercancel', e => { if(d && d.axis === 'x') end(e); d = null; });   // the phone took the gesture: settle on a tab
  // a swipe must not also count as a tap on a day row or button
  track.addEventListener('click', e => { if(swallowClick){ e.stopPropagation(); e.preventDefault(); } }, true);
}

/** Tab bar buttons route by their data-route; "#month" in the URL (home-screen shortcut) opens the month tab */
export function initRouter(){
  // the track starts right under the header (its height changes with the font size setting)
  const header = document.querySelector('body > header');
  const setTop = () => {
    const zoom = parseFloat(getComputedStyle(document.body).zoom) || 1;
    document.documentElement.style.setProperty('--top', Math.ceil(header.getBoundingClientRect().bottom / zoom + 4) + 'px');
  };
  setTop();
  if(window.ResizeObserver) new ResizeObserver(setTop).observe(header);
  addEventListener('resize', () => { setTop(); showTab(current, false); });
  document.querySelectorAll('#tabbar [data-route]').forEach(b => b.onclick = () => go(b.dataset.route));
  initSwipe();
  showTab(location.hash === '#month' ? 'month' : 'today', false);
}
