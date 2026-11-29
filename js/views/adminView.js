// Admin view body: summaries per employee and the day rows.
import { esc, fmt, fmtD } from '../core/format.js';
import { DOW, pad, parseDK } from '../core/time.js';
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

export function dayRowsCard(rows, max = 500){
  let h = `<section class="card"><div class="note" style="margin-bottom:4px">${rows.length} ימים${rows.length > max ? ` (מוצגים ${max} הראשונים – לכל השאר יש ייצוא לאקסל)` : ''}</div>`;
  rows.slice(0, max).forEach(r => {
    const d = parseDK(r.dk), diff = r.tot - r.std, ref = `${esc(r.u.uid)}|${r.dk}`;
    const sess = (r.d.s || []).map(sessHtml).join(' · ');
    const hist = r.d.e
      ? `<button class="chip warn" data-hist="${ref}" style="border:none;cursor:pointer">✏️ תוקן בדיעבד</button>`
      : `<button class="chip" data-hist="${ref}" style="border:none;cursor:pointer;background:none;color:var(--mute)">🕓</button>`;
    h += `<div class="arow"><div class="who">${esc(r.u.name)}<small>${DOW[d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)}</small></div>
      <div class="mid">${absChip(r.d.a)}${r.d.f ? `<button class="chip" data-att="${ref}" style="border:none;cursor:pointer">📎 אישור</button>` : ''}${r.d.r ? '<span class="chip">🪖 מילואים</span>' : ''}${hist}${sess}${r.d.n ? `<div class="note">${esc(r.d.n)}</div>` : ''}</div>
      <div class="tot ltr">${fmt(r.tot)}<small class="${diff < 0 ? 'neg' : 'pos'}">${fmt(diff, true)}</small></div></div>`;
  });
  if(!rows.length) h += '<div class="note" style="text-align:center;padding:14px">אין ימים שמתאימים לסינון</div>';
  return h + '</section>';
}
