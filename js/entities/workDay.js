// A reported day:
//   { s: [{i:'08:00', o:'16:30'|null, c?:customer, t?:task}], a: {t:absenceType, p:1|0.5}|null, n: note,
//     f?: sick note attached, r?: worked during reserve duty, e?: edited after the fact }
// A month document: { days: { 'YYYY-MM-DD': Day } }
import { ABS } from './absence.js';
import { str, deepCopy } from '../core/format.js';
import { toMin, dateKey, parseDK } from '../core/time.js';
import { absDayMin } from './settings.js';

export const T_RE = /^\d{2}:\d{2}$/;
export const DK_RE = /^\d{4}-\d{2}-\d{2}$/;
export const MK_RE = /^\d{4}-\d{2}$/;
/** Edits of a day older than this are marked "edited after the fact" (must match firestore.rules) */
export const LATE_MS = 36 * 3600 * 1000;

export const emptyDay = () => ({s: [], a: null, n: ''});
export const isLateDay = dk => parseDK(dk).getTime() < Date.now() - LATE_MS;
export const isEmptyDay = day => !day || ((!day.s || !day.s.length) && !day.a && !(day.n || '').trim() && !day.f);

/* ---- Sanitizing data that comes from the cloud or a pasted message (protects against XSS and bad data) ---- */
export function cleanDay(d){
  d = d || {};
  const s = (Array.isArray(d.s) ? d.s : []).slice(0, 30).filter(x => x && T_RE.test(x.i)).map(x => {
    const o = {i: x.i, o: T_RE.test(x.o) ? x.o : null};
    if(x.c || x.t){ o.c = str(x.c); o.t = str(x.t); }
    return o;
  });
  const a = d.a && ABS[d.a.t] ? {t: d.a.t, p: d.a.p === 0.5 ? 0.5 : 1} : null;
  const out = {s, a, n: str(d.n, 500)};
  if(d.f === true) out.f = true;
  if(d.r === true) out.r = true;
  if(d.e === true) out.e = true;
  return out;
}
export function cleanMonth(m){
  const out = {days: {}};
  const days = m && typeof m.days === 'object' && m.days || {};
  for(const dk of Object.keys(days)) if(DK_RE.test(dk)) out.days[dk] = cleanDay(days[dk]);
  return out;
}
export function cleanMonths(ms){
  const out = {};
  for(const k of Object.keys(ms || {})) if(MK_RE.test(k)) out[k] = cleanMonth(ms[k]);
  return out;
}
/** Normalizes a day exactly like a cloud read, so the audit "before/after" matches what is stored */
export const normalizeDay = day => cleanDay(deepCopy(day));

/* ---- Time calculations (minutes) ---- */
export function sessMin(s, dk){
  if(!s.i) return 0;
  if(!s.o){
    const now = new Date(), today = dateKey(now);
    if(dk > today) return 0;
    const days = Math.round((parseDK(today) - parseDK(dk)) / 864e5);
    return Math.max(0, days * 1440 + now.getHours() * 60 + now.getMinutes() - toMin(s.i));
  }
  let d = toMin(s.o) - toMin(s.i);
  if(d < 0) d += 1440;   // past midnight
  return d;
}
export const workMin = (day, dk) => (day && day.s || []).reduce((a, s) => a + sessMin(s, dk), 0);
export const absMin = (day, dk, settings) => day && day.a ? absDayMin(dk, settings) * (day.a.p || 1) : 0;
export const totalMin = (day, dk, settings) => workMin(day, dk) + absMin(day, dk, settings);

/* ---- Lookups in a months map ---- */
export const getDay = (months, dk) => { const m = months[dk.slice(0, 7)]; return m && m.days && m.days[dk] || null; };
/** The latest session without a clock-out, if any */
export function findOpen(months){
  for(const mk of Object.keys(months).sort().reverse()){
    const days = months[mk].days || {};
    for(const dk of Object.keys(days).sort().reverse()){
      const s = days[dk].s || [];
      for(let i = s.length - 1; i >= 0; i--) if(!s[i].o) return {dk, idx: i};
    }
  }
  return null;
}
/** Iterates every reported day: fn(dk, day) */
export function eachDay(months, fn){
  for(const mk in months){ const days = months[mk].days || {}; for(const dk in days) fn(dk, days[dk]); }
}
