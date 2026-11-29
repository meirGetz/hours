import { esc } from '../../core/format.js';
import { dkToDisplay } from '../../core/time.js';
import { NS_TYPES, NS_IMPORT_HINT } from '../../entities/netsuiteConfig.js';
import { hasProj, optKey } from '../../entities/project.js';
import { projectOptions } from './projectSheet.js';

const inp = (id, val, ph) => `<input id="${id}" class="ltr" style="text-align:left" value="${esc(val || '')}" placeholder="${ph || ''}">`;

export const nsSettingsSheet = ({cfg, team, options}) => `<h3>⚙️ הגדרות NetSuite</h3>
  <div class="hint">השמות צריכים להיות <b>בדיוק</b> כמו ב-NetSuite (או ה-Internal ID). הם נשמרים רק במסד הנתונים ולא מופיעים בקוד של האפליקציה.</div>
  <h4>לאן הולך כל סוג (ברירת מחדל לכולם)</h4>
  ${NS_TYPES.map(([k, t]) => `<div class="lbl">${t}</div><div class="grid2">
    <div class="fld"><label>Customer</label>${inp('nm_' + k + '_c', cfg.map[k].customer)}</div>
    <div class="fld"><label>Case/Task/Event</label>${inp('nm_' + k + '_t', cfg.map[k].task)}</div></div>`).join('')}
  <h4>📋 אפשרויות נוספות לבחירה (לשעות עבודה)</h4>
  <div class="hint">העובדים יוכלו לבחור מהרשימה הזו בכניסה או בעריכת יום. ברירת המחדל של "שעות עבודה" תמיד כלולה.</div>
  <div id="optList"></div>
  <button class="btn" id="optAdd" style="width:100%;margin-top:6px">＋ הוסף אפשרות</button>
  <h4>👥 עובדים</h4>
  <div class="hint">שם העובד כמו ב-NetSuite (מספר עובד ושם) וברירת המחדל שלו לשעות עבודה. אם העובד בחר ברירת מחדל בעצמו, הבחירה שלו קובעת.</div>
  ${team.map(u => { const e = cfg.employees[u.uid] || {}; return `<div class="emp" style="margin-top:8px"><div class="top"><span>${esc(u.name)}</span><span class="note ltr">${esc(u.email)}</span></div>
    <div class="fld" style="margin-top:6px"><label>Employee ב-NetSuite</label>${inp('ne_' + u.uid + '_n', e.nsName, 'חובה')}</div>
    <div class="fld" style="margin-top:6px"><label>ברירת מחדל לשעות עבודה</label><select id="ne_${u.uid}_o" class="ltr inp">${projectOptions(options, hasProj(e) ? optKey(e) : '', 'כמו ברירת המחדל של החברה')}</select></div></div>`; }).join('') || '<div class="note">אין עובדים</div>'}
  <div class="actions"><button class="btn primary" id="nsSave">שמירה</button><button class="btn" id="nsCancel">ביטול</button></div>`;

export const nsOptionRows = opts => opts.map((o, i) => `<div class="grid2" style="grid-template-columns:1fr 1fr 40px;margin-top:6px">
    <input data-oi="${i}" data-ok="customer" class="ltr" style="text-align:left;font-size:15px;padding:9px;border:1px solid var(--line);border-radius:10px" placeholder="Customer" value="${esc(o.customer)}">
    <input data-oi="${i}" data-ok="task" class="ltr" style="text-align:left;font-size:15px;padding:9px;border:1px solid var(--line);border-radius:10px" placeholder="Task" value="${esc(o.task)}">
    <button class="x" data-od="${i}" style="border:none;background:var(--out-soft);color:var(--out);border-radius:10px">✕</button></div>`).join('') || '<div class="note">אין אפשרויות נוספות</div>';

export const nsExportSheet = ({count, from, to, warn}) => `<h3>🔗 CSV ל-NetSuite</h3>
  <div class="preview" style="text-align:right">${count} שורות · ${dkToDisplay(from)} – ${dkToDisplay(to)}</div>
  ${warn.length ? `<div class="hint" style="margin-top:10px;color:var(--out);line-height:1.8">${warn.join('<br>')}</div>` : '<div class="hint" style="margin-top:10px;color:var(--in)">✔︎ הכול ממופה</div>'}
  <div class="hint" style="margin-top:10px;line-height:1.7">${NS_IMPORT_HINT}</div>
  <div class="actions" style="flex-direction:column"><button class="btn primary" id="nsSh">📤 שליחה במייל / וואטסאפ</button><button class="btn" id="nsDl">⬇️ הורדה</button>${warn.length ? '<button class="btn" id="nsFix">⚙️ לתקן הגדרות</button>' : ''}<button class="btn" id="nsX">סגירה</button></div>`;
