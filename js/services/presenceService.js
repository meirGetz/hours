// Who is at work right now: a member is present when a session without clock-out
// started today or yesterday (night shift). An older open session is reported as a forgotten clock-out.
import { findOpen, getDay, sessMin } from '../entities/workDay.js';
import { dateKey, todayKey } from '../core/time.js';

const yesterdayKey = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dateKey(d); };

/** {present, since, minutes, staleDk, lastOut} */
export function presenceOf(u){
  const today = todayKey(), open = findOpen(u.months);
  if(open && (open.dk === today || open.dk === yesterdayKey())){
    const s = getDay(u.months, open.dk).s[open.idx];
    return {present: true, since: s.i, minutes: sessMin(s, open.dk)};
  }
  const day = getDay(u.months, today);
  const outs = (day && day.s || []).map(s => s.o).filter(Boolean).sort();
  return {present: false, staleDk: open ? open.dk : null, lastOut: outs.length ? outs[outs.length - 1] : null};
}

/** Members to list: approved and not blocked, present first, then by name */
export function presenceList(team){
  return team.filter(u => u.org ? !u.org.blocked : false).map(u => ({u, p: presenceOf(u)}))
    .sort((a, b) => (b.p.present - a.p.present) || a.u.name.localeCompare(b.u.name, 'he'));
}
