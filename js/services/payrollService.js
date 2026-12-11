// Pay calculator. Nothing here is stored – the hourly rate lives only in the open sheet.
import { isNoteType } from '../entities/absence.js';
import { workMin, absMin, eachDay } from '../entities/workDay.js';
import { stdFor } from '../entities/settings.js';
import { dateKey, parseDK } from '../core/time.js';

/** Position of each sick day inside a continuous sick period (Friday-Saturday do not break it) */
export function sickPositions(months){
  const days = [];
  eachDay(months, (dk, d) => { if(isNoteType(d.a)) days.push(dk); });
  days.sort();
  const pos = {}; let prev = null, n = 0;
  const prevWorkday = dk => { const d = parseDK(dk); do{ d.setDate(d.getDate() - 1); }while(d.getDay() >= 5); return dateKey(d); };
  days.forEach(dk => { n = (prev && prev === prevWorkday(dk)) ? n + 1 : 1; pos[dk] = n; prev = dk; });
  return pos;
}
/** Sick pay law: day 1 – 0%, days 2-3 – 50%, from day 4 – 100% */
export const sickFactor = p => p <= 1 ? 0 : p <= 3 ? 0.5 : 1;

/** Minutes per pay rate. Up to the daily standard 100%, first 2 extra hours 125%, beyond that 150%, Friday-Saturday 150%. */
export function payBreakdown(months, settings, from, to, sickMode){
  const r = {reg: 0, ot125: 0, ot150: 0, weekend: 0, abs: 0, days: 0, sick100: 0, sick50: 0, sick0: 0};
  const pos = sickMode === 'law' ? sickPositions(months) : null;
  eachDay(months, (dk, d) => {
    if(dk < from || dk > to) return;
    const w = workMin(d, dk), ab = absMin(d, dk, settings);
    if(!w && !ab) return;
    r.days++; r.abs += ab;
    const sickMin = isNoteType(d.a) ? ab : 0;
    if(sickMin){
      const f = pos ? sickFactor(pos[dk]) : 1;
      if(f === 1) r.sick100 += sickMin; else if(f === 0.5) r.sick50 += sickMin; else r.sick0 += sickMin;
    }
    if(parseDK(dk).getDay() >= 5){ r.weekend += w; r.reg += ab - sickMin; return; }
    const tot = w + ab, ot = Math.max(0, tot - stdFor(dk, settings));
    r.reg += Math.max(0, tot - ot - sickMin);
    r.ot125 += Math.min(ot, 120);
    r.ot150 += Math.max(0, ot - 120);
  });
  return r;
}

/** Total standard minutes for every workday (Sun–Thu) in the range, regardless of what was reported */
export function stdMinInRange(settings, from, to){
  let m = 0; const d = parseDK(from), end = parseDK(to);
  while(d <= end){ if(d.getDay() < 5) m += stdFor(dateKey(d), settings); d.setDate(d.getDate() + 1); }
  return m;
}

/** Global monthly-salary breakdown. Per day, no offset between days.
 *  Overtime comes from actual work beyond the standard; a shortfall is a deduction;
 *  absence (sick/vacation/course) counts toward the standard so it isn't a shortfall. */
export function globalBreakdown(months, settings, from, to, sickMode){
  const r = {ot125: 0, ot150: 0, weekend: 0, short: 0, sickDeduct: 0, baseStd: stdMinInRange(settings, from, to)};
  const pos = sickMode === 'law' ? sickPositions(months) : null;
  eachDay(months, (dk, d) => {
    if(dk < from || dk > to) return;
    const w = workMin(d, dk), ab = absMin(d, dk, settings);
    if(!w && !ab) return;
    const sickMin = isNoteType(d.a) ? ab : 0;
    if(sickMin && pos) r.sickDeduct += sickMin * (1 - sickFactor(pos[dk]));   // the unpaid part of the marked sick hours
    if(parseDK(dk).getDay() >= 5){ r.weekend += w; return; }                  // Fri/Sat: all work at 150%, no standard
    const std = stdFor(dk, settings), otWork = Math.max(0, w - std);
    r.ot125 += Math.min(otWork, 120);
    r.ot150 += Math.max(0, otWork - 120);
    r.short += Math.max(0, std - (w + ab));                                   // worked less than standard -> deducted
  });
  return r;
}