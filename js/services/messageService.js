// WhatsApp text: building a monthly report / full backup, and parsing it back for restore.
import { ABS } from '../entities/absence.js';
import { workMin, absMin, totalMin } from '../entities/workDay.js';
import { fixSettings } from '../entities/settings.js';
import { fmt, fmtD, num } from '../core/format.js';
import { MONTHS, pad, monthOf, dayLabel, monthTitle } from '../core/time.js';
import { monthStats, usedDays, absParts } from './statsService.js';

export function monthText(months, settings, mk, opt = {}){
  const y = mk.slice(0, 4);
  const days = (months[mk] && months[mk].days) || {};
  const st = monthStats(months, settings, mk);
  const L = [`📋 *דיווח שעות – ${monthTitle(mk)}*`, '━━━━━━━━━━━━'];
  Object.keys(days).sort().forEach(dk => {
    const d = days[dk], bits = [];
    const sess = (d.s || []).map(s => `${s.i}–${s.o || '…'}`).join(', ');
    if(sess) bits.push(`${sess} (${fmt(workMin(d, dk))})${d.r ? ' 🪖 מילואים' : ''}`);
    if(d.a) bits.push(`${ABS[d.a.t].e} ${d.a.from ? d.a.from + '–' + d.a.to + ' ' : d.a.p === 0.5 ? 'חצי יום ' : ''}${ABS[d.a.t].l} (${fmt(absMin(d, dk, settings))})`);
    let line = `${dayLabel(dk)}: ` + bits.join(' + ');
    if(sess && d.a) line += ` = ${fmt(totalMin(d, dk, settings))}`;
    if(d.n) line += ` – ${d.n.replace(/\s+/g, ' ')}`;
    L.push(line);
  });
  L.push('━━━━━━━━━━━━');
  L.push(`*סה״כ שעות: ${fmt(st.total)}*`);
  L.push(`עבודה בפועל: ${fmt(st.work)} | ימי עבודה: ${st.worked}`);
  const parts = absParts(st.a, false).map(x => `${x.label}: ${fmtD(x.n)}`);
  if(parts.length) L.push('היעדרויות – ' + parts.join(' | '));
  L.push(`מול התקן: ${fmt(st.balance, true)}`);
  if(opt.leave){
    const end = mk + '-31', ys = y + '-01-01';
    L.push(`🏖️ חופש: ${fmtD(usedDays(months, 'vac', mk + '-01', end, settings))} ימים החודש, ${fmtD(usedDays(months, 'vac', ys, end, settings))} מתחילת השנה`);
    L.push(`🤒 מחלה: ${fmtD(usedDays(months, 'sick', mk + '-01', end, settings))} ימים החודש, ${fmtD(usedDays(months, 'sick', ys, end, settings))} מתחילת השנה`);
  }
  return L.join('\n');
}

export const settingsLine = s => `⚙️ הגדרות: תקן=${s.std}; חמישי=${s.thu}`;

/** All months that have days, plus the settings line */
export function fullBackupText(months, settings){
  return Object.keys(months).filter(k => Object.keys(months[k].days || {}).length).sort()
    .map(k => monthText(months, settings, k, {leave: false})).join('\n\n') + '\n\n' + settingsLine(settings);
}

function parseSettingsLine(line){
  const kv = {};
  line.split(':').slice(1).join(':').split(';').forEach(p => { const i = p.indexOf('='); if(i > 0) kv[p.slice(0, i).trim()] = p.slice(i + 1).trim(); });
  return fixSettings({std: num(kv['תקן']), thu: num(kv['חמישי'])});
}

/** Parses a pasted report / backup message → { months: {mk: {days}}, settings|null } */
export function parseMessage(text){
  const out = {months: {}, settings: null};
  let cy = null, cm = null;
  for(const raw of text.replace(/\r/g, '').split('\n')){
    const line = raw.replace(/\*/g, '').trim();
    if(!line) continue;
    const h = line.match(/דיווח שעות\s*[–—-]\s*([א-ת]+)\s+(\d{4})/);
    if(h){ const i = MONTHS.indexOf(h[1]); if(i >= 0){ cm = i + 1; cy = +h[2]; } continue; }
    if(line.startsWith('⚙️') || line.startsWith('⚙')){ out.settings = parseSettingsLine(line); continue; }
    const dm = line.match(/^\S+\s+(\d{1,2})\/(\d{1,2})\s*:\s*(.*)$/);
    if(!dm || cy == null) continue;
    const dd = +dm[1], mm = +dm[2];
    let yy = cy;
    if(cm === 12 && mm === 1) yy = cy + 1;
    if(cm === 1 && mm === 12) yy = cy - 1;
    const dk = `${yy}-${pad(mm)}-${pad(dd)}`;
    let rest = dm[3], note = '';
    const ni = rest.indexOf(' – ');
    if(ni >= 0){ note = rest.slice(ni + 3).trim(); rest = rest.slice(0, ni); }
    const day = {s: [], a: null, n: note};
    const re = /(\d{1,2}:\d{2})\s*[–—-]\s*(\d{1,2}:\d{2}|…|\.\.\.)/g; let mt;
    while((mt = re.exec(rest))) day.s.push({i: normTime(mt[1]), o: /\d/.test(mt[2]) ? normTime(mt[2]) : null});
    let t = null;
    if(rest.includes('מחלת ילד')) t = 'child';
    else if(rest.includes('מחלת הורה')) t = 'parent';
    else if(rest.includes('מחלה')) t = 'sick';
    else if(rest.includes('חופש')) t = 'vac';
    else if(rest.includes('קורס')) t = 'course';
    else if(/(^|[^א-ת])חג([^א-ת]|$)/.test(rest)) t = 'holiday';
    if(t) day.a = {t, p: rest.includes('חצי') ? 0.5 : 1};
    if(day.s.length && /🪖|מילואים/.test(rest)) day.r = true;
    if(!day.s.length && !day.a && !day.n) continue;
    const mk = monthOf(dk);
    (out.months[mk] = out.months[mk] || {days: {}}).days[dk] = day;
  }
  return out;
}
const normTime = t => { const [h, m] = t.split(':'); return pad(+h) + ':' + pad(+m); };
