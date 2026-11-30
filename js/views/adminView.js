// Admin view body: summaries per employee and the day rows.
import { esc, fmt, fmtD } from '../core/format.js';
import { DOW, pad, parseDK, dayLabel } from '../core/time.js';
import { absParts } from '../services/statsService.js';
import { absChip, sessHtml } from './partials.js';

export function summaryCard(title, r, extra, cls){
  const abs = absParts(r.a).map(x => `${x.label}: ${fmtD(x.n)}`).join(' · ');
  return `<div class="emp ${cls || ''}"><div class="top"><span>${title}</span><span class="ltr">${fmt(r.total)}</span></div>
    <div class="meta">עבודה <b class="ltr">${fmt(r.work)}</b> · ימי עבודה <b>${r.days}</b> · מול תקן <b class="ltr ${r.balance < 0 ? 'neg' : 'pos'}">${fmt(r.balance, true)}</b>
    ${abs ? '<br>' + abs : ''}${extra || ''}</div></div>`;
}

export function memberBadges(u, team, myUid){
  const mgr = u.org && u.org.manager ? (team.find(x => x.uid === u.org.manager) || {}).name || 'מנהל' : '';
  return (!u.org && u.uid !== myUid ? ' <span class="chip warn">⏳ ממתין</span>' : '') +
    (u.org && u.org.blocked ? ' <span class="chip bad">⛔ חסום</span>' : '') +
    (mgr ? ` <span class="chip">👤 ${esc(mgr)}</span>` : '');
}

/** Day rows of one employee (no name column) */
export function dayRows(rows, max = 500){
  let h = '';
  rows.slice(0, max).forEach(r => {
    const d = parseDK(r.dk), diff = r.tot - r.std, ref = `${esc(r.u.uid)}|${r.dk}`;
    const sess = (r.d.s || []).map(sessHtml).join(' · ');
    const hist = r.d.e
      ? `<button class="chip warn" data-hist="${ref}" style="border:none;cursor:pointer">✏️ תוקן בדיעבד</button>`
      : `<button class="chip" data-hist="${ref}" style="border:none;cursor:pointer;background:none;color:var(--mute)">🕓</button>`;
    h += `<div class="arow"><div class="who">${DOW[d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}<small>${d.getFullYear()}</small></div>
      <div class="mid">${absChip(r.d.a)}${r.d.f ? `<button class="chip" data-att="${ref}" style="border:none;cursor:pointer">📎 אישור</button>` : ''}${r.d.r ? '<span class="chip">🪖 מילואים</span>' : ''}${hist}${sess}${r.d.n ? `<div class="note">${esc(r.d.n)}</div>` : ''}</div>
      <div class="tot ltr">${fmt(r.tot)}<small class="${diff < 0 ? 'neg' : 'pos'}">${fmt(diff, true)}</small></div></div>`;
  });
  if(!rows.length) h += '<div class="note" style="text-align:center;padding:10px">אין ימים שמתאימים לסינון</div>';
  if(rows.length > max) h += `<div class="note" style="text-align:center;padding:8px">מוצגים ${max} הימים האחרונים – לכל השאר יש ייצוא לאקסל</div>`;
  return h;
}

/** Employee card: summary on top, the employee's days folded underneath */
export function employeeSection(uid, summaryHtml, rows, open){
  return `<div class="empsec">${summaryHtml}
    <details class="days" data-uid="${esc(uid)}"${open ? ' open' : ''}><summary>📅 ${rows.length} ימים</summary>${dayRows(rows)}</details></div>`;
}

/** "Present now" card: green dot = clock running, red = not at work. Can be folded; the choice is kept while the app is open. */
let presenceOpen = true;
export const setPresenceOpen = v => { presenceOpen = v; };
export function presenceCard(list){
  const n = list.filter(x => x.p.present).length;
  const row = ({u, p}) => {
    const info = p.present ? `מאז <b class="ltr">${p.since}</b> · <span class="ltr">${fmt(p.minutes)}</span>${p.plannedOut ? ` · יוצא ב-<span class="ltr">${p.plannedOut}</span>` : ''}`
      : p.staleDk ? `⚠️ כניסה בלי יציאה מ-${dayLabel(p.staleDk)}`
      : p.lastOut ? `יצא ב-<span class="ltr">${p.lastOut}</span>` : 'לא בעבודה';
    return `<div class="prow"><span class="dot ${p.present ? 'in' : 'out'}" aria-label="${p.present ? 'נוכח' : 'לא נוכח'}"></span><span class="pname">${esc(u.name)}</span><span class="pinfo">${info}</span></div>`;
  };
  return `<details class="card presence"${presenceOpen ? ' open' : ''}><summary class="top"><b>🟢 נוכחים עכשיו</b><span class="note">${n} מתוך ${list.length} · בזמן אמת</span></summary>
    ${list.map(row).join('') || '<div class="note">אין עובדים</div>'}</details>`;
}
