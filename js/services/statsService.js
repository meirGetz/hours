// Month statistics and leave-day counts.
import { ABS, LEAVE_TYPES, absCounter } from '../entities/absence.js';
import { workMin, absMin, absDays, eachDay } from '../entities/workDay.js';
import { stdFor } from '../entities/settings.js';

export function monthStats(months, settings, mk){
  const days = (months[mk] && months[mk].days) || {};
  let work = 0, abs = 0, worked = 0, balance = 0; const a = absCounter();
  for(const dk in days){
    const d = days[dk], w = workMin(d, dk), ab = absMin(d, dk, settings);
    work += w; abs += ab;
    if(w > 0) worked++;
    if(w > 0 || d.a) balance += w + ab - stdFor(dk, settings);
    if(d.a) a[d.a.t] += absDays(d, dk, settings);
  }
  return {work, abs, total: work + abs, worked, a, balance};
}

/** Vacation / sick days used between two dates (child and parent sickness count as sick) */
export function usedDays(months, kind, fromDK, toDK, settings){
  let u = 0;
  eachDay(months, (dk, d) => {
    if(dk < fromDK || dk > toDK) return;
    if(d.a && LEAVE_TYPES[kind].includes(d.a.t)) u += absDays(d, dk, settings);
  });
  return u;
}

/** "🤒 מחלה: 2 · 🏖️ חופש: 1" style list of absences in a counter */
export const absParts = (a, withEmoji = true) => Object.keys(ABS).filter(k => a[k]).map(k => ({k, n: a[k], label: (withEmoji ? ABS[k].e + ' ' : '') + ABS[k].l}));
