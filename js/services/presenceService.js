// Who is at work right now. A member is present while the clock is inside one of their sessions:
// from clock-in until clock-out. A clock-out entered ahead of time (e.g. leaving early at 12:20)
// keeps the member present until that time. A session without clock-out counts when it started today
// or yesterday (night shift); an older open session is reported as a forgotten clock-out.
import { findOpen, getDay } from '../entities/workDay.js';
import { dateKey, todayKey, toMin } from '../core/time.js';

const yesterdayKey = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dateKey(d); };

/** The session the member is inside right now, or null. Returns {s, minutes}. */
function currentSession(u, nowMin){
  const today = getDay(u.months, todayKey()), yest = getDay(u.months, yesterdayKey());
  for(const s of (today && today.s) || []){
    const i = toMin(s.i), o = s.o ? toMin(s.o) : null;
    if(i <= nowMin && (o == null || o < i || o > nowMin)) return {s, minutes: nowMin - i};   // o < i: runs past midnight
  }
  for(const s of (yest && yest.s) || []){                     // last night's shift still running
    const i = toMin(s.i), o = s.o ? toMin(s.o) : null;
    if(o == null || (o < i && o > nowMin)) return {s, minutes: 1440 - i + nowMin};
  }
  return null;
}

/** {present, since, minutes, plannedOut, staleDk, lastOut} */
export function presenceOf(u, now = new Date()){
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const cur = currentSession(u, nowMin);
  if(cur) return {present: true, since: cur.s.i, minutes: cur.minutes, plannedOut: cur.s.o || null};
  const open = findOpen(u.months);
  const day = getDay(u.months, todayKey());
  const outs = (day && day.s || []).map(s => s.o).filter(o => o && toMin(o) <= nowMin).sort();
  return {present: false, staleDk: open && open.dk !== todayKey() && open.dk !== yesterdayKey() ? open.dk : null, lastOut: outs.length ? outs[outs.length - 1] : null};
}

/** Members to list: approved and not blocked, present first, then by name */
export function presenceList(team){
  return team.filter(u => u.org ? !u.org.blocked : false).map(u => ({u, p: presenceOf(u)}))
    .sort((a, b) => (b.p.present - a.p.present) || a.u.name.localeCompare(b.u.name, 'he'));
}
