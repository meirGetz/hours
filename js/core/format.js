// Number and text formatting / sanitizing.
import { pad } from './time.js';

/** Minutes → "h:mm" (with optional + sign) */
export function fmt(m, sign){
  m = Math.round(m);
  const s = m < 0 ? '-' : (sign && m > 0 ? '+' : '');
  m = Math.abs(m);
  return s + Math.floor(m / 60) + ':' + pad(m % 60);
}
/** Day count with up to 2 decimals */
export const fmtD = n => String(Math.round(n * 100) / 100);
export const money = n => '₪' + Math.round(n).toLocaleString('he-IL');
/** Parses a user number ("8,5" too); null when empty or invalid */
export const num = v => { if(v === '' || v == null) return null; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
/** HTML escape for anything inserted into templates */
export const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
/** Safe string from untrusted data: only strings, length-limited */
export const str = (v, max) => typeof v === 'string' ? v.slice(0, max || 200) : '';
export const EMAIL_RE = /^[^\s@\/]+@[^\s@\/]+\.[^\s@\/]+$/;
export const deepCopy = o => JSON.parse(JSON.stringify(o));
