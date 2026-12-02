// Month tab: totals, absence line, leave usage and the day list.
import { state } from '../core/state.js';
import { $ } from '../core/dom.js';
import { fmt, fmtD, esc } from '../core/format.js';
import { DOW, pad, parseDK, todayKey, monthTitle } from '../core/time.js';
import { workMin, totalMin } from '../entities/workDay.js';
import { stdFor, absDayMin } from '../entities/settings.js';
import { optLabel, sessProj } from '../entities/project.js';
import { monthStats, usedDays, absParts } from '../services/statsService.js';
import { absChip, sessHtml } from './partials.js';

function usageHtml(mk){
  const y = mk.slice(0, 4), last = mk + '-31';
  const box = (k, t) => `<div class="lv">${t}<div class="big">${fmtD(usedDays(state.months, k, mk + '-01', last, state.settings))} <span style="font-size:13px;font-weight:500">ימים החודש</span></div>
    <div class="sub">מתחילת ${y}: ${fmtD(usedDays(state.months, k, y + '-01-01', last, state.settings))} ימים</div></div>`;
  return `<div class="leave">${box('vac', '🏖️ חופש')}${box('sick', '🤒 מחלה (כולל ילד והורה)')}</div>`;
}

function dayRow(dk, day, today){
  const S = state.settings, d = parseDK(dk), dow = d.getDay();
  const head = `<div class="d">${DOW[dow]}<small>${pad(d.getDate())}/${pad(d.getMonth() + 1)}</small></div>`;
  const wk = dow >= 5 ? ' wkend' : '';
  if(!day) return `<div class="day empty${wk}" data-dk="${dk}">${head}<div class="mid">—</div><div class="tot">＋</div></div>`;
  const proj = s => sessProj(s) ? ` <span class="chip proj ltr">${esc(optLabel(sessProj(s)))}</span>` : '';
  const sess = (day.s || []).map(s => sessHtml(s) + proj(s)).join(' · ');
  const std = stdFor(dk, S), tot = totalMin(day, dk, S), diff = tot - std;
  const full = std || absDayMin(dk, S), frac = Math.min(1, full ? tot / full : 0);
  const barCls = diff > 0 && std ? 'ot' : (!workMin(day, dk) && day.a ? 'ab' : '');   // overtime / absence-only colors
  const chips = absChip(day.a) + (day.f ? '<span class="chip">📎</span>' : '') + (day.r ? '<span class="chip">🪖 מילואים</span>' : '') + (day.e ? '<span class="chip warn">✏️</span>' : '');
  return `<div class="day${wk}${dk === today ? ' today' : ''}" data-dk="${dk}">${head}
    <div class="mid">${chips}${sess}${day.n ? `<div class="note">${esc(day.n)}</div>` : ''}</div>
    <div class="dbar"><i class="${barCls}" style="width:${Math.round(frac * 100)}%"></i></div>
    <div class="tot ltr">${fmt(tot)}<small class="${diff < 0 ? 'neg' : 'pos'}">${fmt(diff, true)}</small></div></div>`;
}

export function renderMonth(){
  const mk = state.viewMonth, [y, m] = mk.split('-').map(Number);
  $('mTitle').textContent = monthTitle(mk);
  const st = monthStats(state.months, state.settings, mk);
  $('stats').innerHTML = `
    <div class="stat"><div class="v ltr">${fmt(st.total)}</div><div class="k">סה״כ שעות</div></div>
    <div class="stat"><div class="v">${st.worked}</div><div class="k">ימי עבודה</div></div>
    <div class="stat"><div class="v ltr ${st.balance < 0 ? 'neg' : 'pos'}">${fmt(st.balance, true)}</div><div class="k">מול התקן</div></div>`;
  const parts = absParts(st.a).map(x => `${x.label}: ${fmtD(x.n)}`);
  $('absLine').innerHTML = `עבודה בפועל: <b class="ltr">${fmt(st.work)}</b>` + (parts.length ? ' · ' + parts.join(' · ') : '');
  $('leaveBox').innerHTML = usageHtml(mk);

  const today = todayKey(), days = (state.months[mk] && state.months[mk].days) || {};
  let html = '';
  for(let d = new Date(y, m, 0).getDate(); d >= 1; d--){
    const dk = mk + '-' + pad(d);
    if(dk > today && !days[dk]) continue;
    html += dayRow(dk, days[dk], today);
  }
  $('days').innerHTML = html || '<div class="note" style="text-align:center;padding:14px">אין עדיין ימים בחודש הזה</div>';
}
