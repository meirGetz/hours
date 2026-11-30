// Clock in / clock out with one button, and choosing the project of the current or next session.
import { state } from '../core/state.js';
import { $, toast, openSheet, closeSheet, vibrate, sheetEl } from '../core/dom.js';
import { hhmm, todayKey } from '../core/time.js';
import { deepCopy } from '../core/format.js';
import { findOpen, emptyDay, currentSession } from '../entities/workDay.js';
import { keyOpt, optKey, optLabel, sessProj } from '../entities/project.js';
import { allOptions } from '../services/netsuiteService.js';
import { setDay, currentDay, dayCopy } from '../services/dayService.js';
import { savePendingProj, loadPendingProj } from '../infrastructure/repositories/localStore.js';
import { render } from '../views/appView.js';
import { renderProject, myDefault } from '../views/todayView.js';
import { projectSheet } from '../views/sheets/projectSheet.js';

import { logger } from '../core/logger.js';
const log = logger('clock');

function setPending(p){ state.pendingProj = p; savePendingProj(p); }

export function toggleClock(){
  if(!state.dataReady) return;
  // open session, or a clock-out entered ahead of time that has not arrived yet (→ record the earlier exit)
  const now = new Date(), t = hhmm(now), open = currentSession(state.months, now);
  log.info(open ? (open.planned ? 'early clock out' : 'clock out') : 'clock in', {t});
  if(open){
    const day = dayCopy(open.dk);
    day.s[open.idx].o = t;
    setDay(open.dk, day, 'out');
    vibrate([25, 60, 25]);
    toast('👋 יציאה נרשמה ב-' + t);
    renderProject();
  } else {
    const today = todayKey();
    const day = dayCopy(today) || emptyDay();
    day.s = day.s || [];
    const ss = {i: t, o: null};
    if(state.pendingProj){ ss.c = state.pendingProj.customer; ss.t = state.pendingProj.task; setPending(null); }
    day.s.push(ss);
    setDay(today, day, 'in');
    vibrate(35);
    toast('✅ כניסה נרשמה ב-' + t);
  }
  render();
}

export function openProjectPicker(){
  const open = findOpen(state.months), def = myDefault();
  const cur = open ? (sessProj(currentDay(open.dk).s[open.idx]) || def) : (state.pendingProj || def);
  openSheet(projectSheet({options: allOptions(state.nsCfg, state.settings), cur, def, forOpen: !!open}));
  sheetEl().querySelectorAll('#ppSeg button').forEach(b => b.onclick = () => {
    const p = keyOpt(b.dataset.k), isDef = b.dataset.k === optKey(def);
    if(open){
      const day = deepCopy(currentDay(open.dk)), s = day.s[open.idx];
      if(isDef){ delete s.c; delete s.t; } else { s.c = p.customer; s.t = p.task; }
      setDay(open.dk, day, 'project');
    } else setPending(isDef ? null : p);
    closeSheet(); render(); toast('📁 ' + optLabel(p));
  });
  $('ppX').onclick = closeSheet;
}

/* Home-screen shortcut "?action=toggle": clock in/out as soon as the data is ready */
let pendingToggle = false;
export function initClock(){
  state.pendingProj = loadPendingProj();
  pendingToggle = new URLSearchParams(location.search).get('action') === 'toggle';
  if(pendingToggle) history.replaceState(null, '', location.pathname + location.hash);
  $('mainBtn').onclick = toggleClock;
  $('projBtn').onclick = openProjectPicker;
}
export function runPendingToggle(){ if(pendingToggle && state.dataReady && state.uid){ pendingToggle = false; toggleClock(); } }
