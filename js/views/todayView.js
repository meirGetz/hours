// Today tab: date, live clock, main button, project, today's summary and KPIs.
import { state } from '../core/state.js';
import { $ } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { fmt, esc } from '../core/format.js';
import { DOW, MONTHS, pad, dayLabel, todayKey, monthOf } from '../core/time.js';
import { findOpen, getDay, sessMin, totalMin, currentSession } from '../entities/workDay.js';
import { stdFor } from '../entities/settings.js';
import { optLabel, sessProj } from '../entities/project.js';
import { nsEmp } from '../services/netsuiteService.js';
import { monthStats } from '../services/statsService.js';
import { absChip } from './partials.js';

/** The user's default project for work hours */
export const myDefault = () => nsEmp(state.nsCfg, {uid: state.uid, settings: state.settings});

/** Minutes at work in the current session (for a planned clock-out: until now, not until the planned time) */
const elapsedOf = cur => cur.planned ? cur.minutes : sessMin(getDay(state.months, cur.dk).s[cur.idx], cur.dk);

export function renderHero(){
  const now = new Date(), today = todayKey();
  $('todayDate').textContent = 'יום ' + DOW[now.getDay()].replace('׳', '') + ', ' + now.getDate() + ' ב' + MONTHS[now.getMonth()];
  const btn = $('mainBtn');
  if(!state.dataReady){
    // Locked with a yellow spinner until the reports arrive from the server
    btn.className = 'loading'; btn.disabled = true;
    btn.innerHTML = '<div class="spin"></div><small>טוען…</small>';
    $('status').textContent = '⏳ מעדכן את הדיווחים…';
    $('elapsed').textContent = ''; $('todaySum').innerHTML = '';
    return;
  }
  btn.disabled = false;
  const cur = currentSession(state.months);
  if(cur){
    const s = getDay(state.months, cur.dk).s[cur.idx];
    // A clock-out entered ahead of time: still at work until then; the button records an earlier exit
    btn.className = 'out'; btn.innerHTML = icon('logout', 28) + (cur.planned ? 'יציאה<small>לחץ אם יצאת מוקדם יותר</small>' : 'יציאה<small>לחץ בסוף העבודה</small>');
    $('status').innerHTML = `🟢 בעבודה מאז <b class="ltr">${s.i}</b>` + (cur.dk !== today ? ` (${dayLabel(cur.dk)})` : '');
    $('elapsed').textContent = fmt(elapsedOf(cur));
  } else {
    btn.className = 'in'; btn.innerHTML = icon('login', 28) + 'כניסה<small>לחץ כשאתה מתחיל</small>';
    $('status').textContent = '⚪ לא בעבודה כרגע';
    $('elapsed').textContent = '';
  }
  $('plannedOut').innerHTML = cur && cur.planned ? `🕐 יציאה מתוכננת ב-<span class="ltr">${getDay(state.months, cur.dk).s[cur.idx].o}</span>` : '';
  const day = getDay(state.months, today);
  let html = '';
  if(day){
    (day.s || []).forEach(s => html += `<span class="pill ltr">${s.i}–${s.o || '…'}</span>`);
    if(day.a) html += absChip(day.a);
    const tot = totalMin(day, today, state.settings), diff = tot - stdFor(today, state.settings);
    html += `<span class="pill"><b>היום: <span class="ltr">${fmt(tot)}</span></b> <span class="ltr ${diff < 0 ? 'neg' : 'pos'}">(${fmt(diff, true)})</span></span>`;
  }
  $('todaySum').innerHTML = html;
}

/** Project button under the main button: current session's project, or the one chosen for the next clock-in */
export function renderProject(){
  const btn = $('projBtn');
  if(!state.uid){ btn.style.display = 'none'; return; }
  btn.style.display = '';
  const open = findOpen(state.months), def = myDefault();
  let p, note = '';
  if(open) p = sessProj(getDay(state.months, open.dk).s[open.idx]) || def;
  else if(state.pendingProj){ p = state.pendingProj; note = ' (לכניסה הבאה)'; }
  else p = def;
  btn.innerHTML = `📁 <span class="ltr">${esc(optLabel(p))}</span>${note} ▾`;
}

export function renderKpis(){
  const t = todayKey(), d = getDay(state.months, t), kd = $('kDiff'), km = $('kMonth');
  if(!state.dataReady){ kd.textContent = '—'; km.textContent = '—'; return; }
  if(d){ const df = totalMin(d, t, state.settings) - stdFor(t, state.settings); kd.textContent = fmt(df, true); kd.className = 'v ltr ' + (df < 0 ? 'neg' : 'pos'); }
  else { kd.textContent = '—'; kd.className = 'v ltr'; }
  km.textContent = fmt(monthStats(state.months, state.settings, monthOf(t)).total);
}

/** Every second: clock with seconds; presence time stays in h:mm */
export function tickClock(){
  const n = new Date();
  $('nowClock').textContent = pad(n.getHours()) + ':' + pad(n.getMinutes()) + ':' + pad(n.getSeconds());
  if(!state.dataReady) return;
  const cur = currentSession(state.months);
  if(cur) $('elapsed').textContent = fmt(elapsedOf(cur));
  else if($('mainBtn').className === 'out') renderHero();   // the planned clock-out time has just arrived
  if(n.getSeconds() === 0) renderKpis();
}
