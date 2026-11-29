// Change log of a day.
import { state } from '../core/state.js';
import { $, openSheet, setSheet, closeSheet } from '../core/dom.js';
import { esc, str } from '../core/format.js';
import { pad, dayLabel, parseDK } from '../core/time.js';
import { ABS } from '../entities/absence.js';
import { ACTIONS } from '../entities/audit.js';
import { dayHistory } from '../infrastructure/repositories/auditRepository.js';
import { loading, closeBtn } from '../views/partials.js';

function daySummary(d){
  if(!d) return '<span class="note">— (ריק)</span>';
  const p = [];
  if(d.s && d.s.length) p.push(d.s.map(x => `<span class="ltr">${esc(x.i)}–${esc(x.o || '…')}</span>`).join(', '));
  if(d.a && ABS[d.a.t]) p.push(`${ABS[d.a.t].e} ${d.a.p === 0.5 ? 'חצי ' : ''}${ABS[d.a.t].l}`);
  if(d.r) p.push('🪖'); if(d.f) p.push('📎');
  if(d.n) p.push(`<span class="note">${esc(str(d.n, 200))}</span>`);
  return p.join(' · ') || '<span class="note">—</span>';
}

/** back: function to return to the previous sheet (instead of closing) */
export async function openHistory(ownerUid, dk, ownerName, back){
  openSheet(loading(`🕓 היסטוריית שינויים – ${dayLabel(dk)}`));
  let items = [];
  try{ items = await dayHistory(ownerUid, dk); }
  catch(e){
    setSheet(`<h3>🕓 היסטוריית שינויים</h3><div class="hint" style="color:var(--out)">לא ניתן לטעון (${esc(e.code || '')})</div>${closeBtn('hX')}`);
    $('hX').onclick = back || closeSheet; return;
  }
  const who = by => by === 'import' ? 'העברת נתונים' : by === ownerUid ? esc(ownerName || 'העובד') : esc((state.team.find(u => u.uid === by) || {}).name || 'אחר');
  setSheet(`<h3>🕓 היסטוריית שינויים – ${dayLabel(dk)}</h3>
    <div class="hint">כל שינוי נרשם אוטומטית עם שעת השרת, ואי אפשר למחוק או לערוך את היומן – גם לא אדמין.</div>
    ${items.length ? items.map(a => {
      const t = a.at.toDate(), late = Math.floor((t - parseDK(dk)) / 864e5);
      return `<div class="emp" style="margin-top:8px"><div class="top"><span>${esc(ACTIONS[a.action] || a.action || 'שינוי')}</span>
        <span class="note ltr">${pad(t.getDate())}/${pad(t.getMonth() + 1)}/${t.getFullYear()} ${pad(t.getHours())}:${pad(t.getMinutes())}</span></div>
        <div class="meta">על ידי ${who(a.by)}${late >= 2 && a.action !== 'import' ? ` · <b style="color:var(--out)">${late} ימים אחרי היום המדווח</b>` : ''}</div>
        <div class="meta">לפני: ${daySummary(a.before)}</div><div class="meta">אחרי: ${daySummary(a.after)}</div></div>`;
    }).join('') : '<div class="note" style="padding:14px;text-align:center">אין שינויים רשומים ליום הזה.</div>'}
    ${closeBtn('hX', back ? 'חזרה' : 'סגירה')}`);
  $('hX').onclick = back || closeSheet;
}
