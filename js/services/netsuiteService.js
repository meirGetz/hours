// NetSuite "Track Time" CSV: one row per day, project and absence.
import { ABS } from '../entities/absence.js';
import { optKey, sessProj, hasProj } from '../entities/project.js';
import { sessMin } from '../entities/workDay.js';
import { csvLine, csvDate } from './csvService.js';
import { byDateThenName } from './reportService.js';

/** The NetSuite name and default project of a user: the user's own choice, then the admin's, then the business default */
export function nsEmp(nsCfg, u){
  const a = nsCfg.employees[u.uid] || {}, m = (u.settings && u.settings.nsUser) || {};
  const own = hasProj(m) ? m : hasProj(a) ? a : nsCfg.map.work;
  return {nsName: m.name || a.nsName || '', customer: own.customer || '', task: own.task || ''};
}

/** All projects a user can pick for work hours */
export function allOptions(nsCfg, settings){
  const list = [nsCfg.map.work, ...nsCfg.options], seen = new Set(), out = [];
  list.forEach(o => { if(!hasProj(o)) return; const k = optKey(o); if(!seen.has(k)){ seen.add(k); out.push({customer: o.customer, task: o.task}); } });
  const mine = settings.nsUser; if(hasProj(mine) && !seen.has(optKey(mine))) out.push({customer: mine.customer, task: mine.task});
  return out;
}

const hashStr = s => { let h = 5381; for(const ch of s) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0; return h.toString(36); };

export function nsBuild(nsCfg, rowsIn){
  const out = [], issues = {open: 0, map: 0, emp: new Set()};
  rowsIn.slice().sort(byDateThenName).forEach(r => {
    const e = nsEmp(nsCfg, r.u);
    if(!e.nsName) issues.emp.add(r.u.name);
    const date = csvDate(r.dk), emp = e.nsName || r.u.name;
    if((r.d.s || []).some(s => !s.o)) issues.open++;
    const push = (kind, c, t, m, memo) => {
      if(!c || !t) issues.map++;
      out.push({ext: `HRS-${r.u.uid.slice(0, 8)}-${r.dk}-${kind}`, emp, date, hours: (m / 60).toFixed(2), customer: c, task: t, memo, resv: kind[0] === 'W' && r.d.r === true});
    };
    // work sessions grouped by project
    const groups = {};
    (r.d.s || []).filter(s => s.o).forEach(s => {
      const p = sessProj(s) || e, k = optKey(p);
      const g = groups[k] = groups[k] || {c: p.customer, t: p.task, m: 0, sess: []};
      g.m += sessMin(s, r.dk); g.sess.push(`${s.i}-${s.o}`);
    });
    Object.values(groups).forEach(g => {
      if(g.m <= 0) return;
      const k = optKey({customer: g.c, task: g.t});
      push(k === optKey(e) ? 'W' : 'W' + hashStr(k), g.c, g.t, g.m, [g.sess.join(', '), r.d.n].filter(Boolean).join(' | '));
    });
    if(r.d.a){
      const mp = nsCfg.map[r.d.a.t];
      push('A', mp.customer, mp.task, r.ab, (r.d.a.from ? r.d.a.from + '–' + r.d.a.to + ' ' : r.d.a.p === 0.5 ? 'חצי יום ' : '') + ABS[r.d.a.t].l + (r.d.f ? ' (אישור מצורף)' : ''));
    }
  });
  return {out, issues};
}

export function nsCsv(nsCfg, rows){
  const {out, issues} = nsBuild(nsCfg, rows);
  const head = ['External ID', 'Employee', 'Date', 'Duration', 'Customer', 'Case/Task/Event', 'Service Item', 'Memo', 'Work At Reserve Duty', 'Type'];
  const csv = [csvLine(head)].concat(out.map(o => csvLine([o.ext, o.emp, o.date, o.hours, o.customer, o.task, '', o.memo, o.resv ? 'T' : 'F', 'Actual Time']))).join('\r\n');
  const warn = [];
  if(issues.emp.size) warn.push(`⚠️ חסר שם ב-NetSuite ל: ${[...issues.emp].join(', ')}`);
  if(issues.map) warn.push(`⚠️ ${issues.map} שורות בלי Customer או Task (למשל קורס)`);
  if(issues.open) warn.push(`⚠️ ${issues.open} ימים עם כניסה בלי יציאה – השעות הפתוחות לא נכללו`);
  return {csv, count: out.length, warn};
}
