// CSV building. Every cell is protected against formula injection in Excel:
// a cell that starts with = + - @ (also after spaces) is saved as text,
// except "clean" numbers that the app itself produces (like -0:15 or 8.50).
import { ABS } from '../entities/absence.js';
import { fmt } from '../core/format.js';
import { DOW, pad, parseDK } from '../core/time.js';
import { byDateThenName } from './reportService.js';

const SAFE_NUM = /^[+-]?\d+(?:[.:]\d+)?$/;
export const csvSafe = v => { v = String(v ?? '').replace(/[\t\r\n]+/g, ' '); return (/^\s*[=+\-@]/.test(v) && !SAFE_NUM.test(v)) ? "'" + v : v; };
export const csvQ = v => '"' + csvSafe(v).replace(/"/g, '""') + '"';
export const csvLine = cells => cells.map(csvQ).join(',');
/** With a BOM so Excel opens Hebrew correctly */
export const csvFile = (csv, name) => new File(['﻿' + csv], name, {type: 'text/csv'});
export const csvDate = dk => { const d = parseDK(dk); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };

/** Detailed table for Excel */
export function excelCsv(rows){
  const head = ['עובד', 'מייל', 'תאריך', 'יום', 'כניסות ויציאות', 'שעות עבודה', 'היעדרות', 'חלק מהיום', 'שעות היעדרות', 'סה״כ', 'סה״כ (עשרוני)', 'תקן', 'הפרש מהתקן', 'הערה'];
  const lines = [csvLine(head)];
  rows.slice().sort(byDateThenName).forEach(r => {
    lines.push(csvLine([r.u.name, r.u.email, csvDate(r.dk), DOW[parseDK(r.dk).getDay()],
      (r.d.s || []).map(s => `${s.i}-${s.o || '...'}`).join(' , '), fmt(r.w), r.d.a ? ABS[r.d.a.t].l : '', r.d.a ? (r.d.a.p === 0.5 ? 'חצי' : 'מלא') : '',
      r.ab ? fmt(r.ab) : '', fmt(r.tot), (r.tot / 60).toFixed(2), fmt(r.std), fmt(r.tot - r.std, true), r.d.n || '']));
  });
  return lines.join('\r\n');
}
