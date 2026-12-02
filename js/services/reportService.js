// Filtering and summing report rows for the admin view and the CSV exports.
// A "user" here is {uid, name, email, months, settings}.
import { absCounter } from '../entities/absence.js';
import { workMin, absMin, absDays } from '../entities/workDay.js';
import { stdFor } from '../entities/settings.js';

/** Day filter of the admin view */
export function dayMatch(type, dk, d, settings){
  const w = workMin(d, dk), tot = w + absMin(d, dk, settings);
  switch(type){
    case 'work': return w > 0;
    case 'abs': return !!d.a;
    case 'sick': case 'child': case 'parent': case 'vac': case 'course': case 'holiday': return !!(d.a && d.a.t === type);
    case 'short': return (w > 0 || d.a) && tot < stdFor(dk, settings);
    case 'open': return (d.s || []).some(s => !s.o);
    case 'late': return d.e === true;
    default: return true;
  }
}

/** Rows {u, dk, d, w, ab, tot, std} of one user in a date range */
export function userRows(u, from, to, type){
  const rows = [];
  for(const mk in u.months){
    const days = u.months[mk].days || {};
    for(const dk in days){
      if(dk < from || dk > to) continue;
      const d = days[dk];
      if(!dayMatch(type || 'all', dk, d, u.settings)) continue;
      const w = workMin(d, dk), ab = absMin(d, dk, u.settings);
      rows.push({u, dk, d, w, ab, tot: w + ab, std: stdFor(dk, u.settings)});
    }
  }
  return rows;
}

export const byDateThenName = (a, b) => a.dk.localeCompare(b.dk) || a.u.name.localeCompare(b.u.name, 'he');

export function sumRows(rows){
  const r = {work: 0, abs: 0, total: 0, days: 0, balance: 0, a: absCounter()};
  rows.forEach(x => {
    r.work += x.w; r.abs += x.ab; r.total += x.tot;
    if(x.w > 0) r.days++;
    if(x.w > 0 || x.d.a) r.balance += x.tot - x.std;
    if(x.d.a) r.a[x.d.a.t] += absDays(x.d, x.dk, x.u.settings);
  });
  return r;
}
