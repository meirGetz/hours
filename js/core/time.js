// Date and time helpers. Dates are stored as local "YYYY-MM-DD" keys, times as "HH:MM".
export const DOW = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
export const MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];

export const pad = n => String(n).padStart(2, '0');
export const dateKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const todayKey = () => dateKey(new Date());
export const monthOf = dk => dk.slice(0, 7);
export const parseDK = dk => { const [y, m, d] = dk.split('-').map(Number); return new Date(y, m - 1, d); };
export const hhmm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
export const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const fromMin = n => { n = Math.max(0, Math.min(1439, Math.round(n))); return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); };
export const normT = t => { const [h, m] = t.split(':'); return pad(+h) + ':' + pad(+m); };

/** "YYYY-MM" → "נובמבר 2026" */
export function monthTitle(mk){ const [y, m] = mk.split('-').map(Number); return MONTHS[m - 1] + ' ' + y; }
/** Last day key of a month, e.g. "2026-11-30" */
export function monthEnd(mk){ const [y, m] = mk.split('-').map(Number); return mk + '-' + pad(new Date(y, m, 0).getDate()); }
/** Month key shifted by delta months */
export function shiftMonth(mk, delta){ const [y, m] = mk.split('-').map(Number); return dateKey(new Date(y, m - 1 + delta, 1)).slice(0, 7); }
/** "2026-11-29" → "29/11/2026" */
export const dkToDisplay = dk => dk.split('-').reverse().join('/');
/** Day label like "א׳ 29/11" */
export function dayLabel(dk){ const d = parseDK(dk); return DOW[d.getDay()] + ' ' + pad(d.getDate()) + '/' + pad(d.getMonth() + 1); }
