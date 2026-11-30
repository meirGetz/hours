// Settings tab: glass cards, like the other tabs.
import { esc } from '../core/format.js';
import { hasProj, optKey } from '../entities/project.js';
import { projectOptions } from './sheets/projectSheet.js';

export const settingsPane = ({s, email, options}) => `
<section class="card">
  <h3 class="ctitle">⏱️ תקן שעות</h3>
  <div class="grid2">
    <div class="fld"><label>א׳–ד׳ (שעות)</label><input id="sStd" inputmode="decimal" value="${s.std}"></div>
    <div class="fld"><label>יום חמישי (שעות)</label><input id="sThu" inputmode="decimal" value="${s.thu}"></div>
  </div>
  <div class="hint" style="margin-top:6px">יום היעדרות מלא שווה לתקן של אותו יום. עבודה בשישי-שבת נספרת כולה כתוספת.</div>
  <h3 class="ctitle" style="margin-top:16px">🔗 NetSuite</h3>
  <div class="fld"><label>השם שלך ב-NetSuite (מספר עובד ושם, בדיוק כמו שמופיע שם)</label><input id="nsuName" class="ltr" style="text-align:left" value="${esc(s.nsUser.name)}"></div>
  <div class="fld" style="margin-top:8px"><label>לקוח ומשימה קבועים לשעות עבודה</label>
    <select id="nsuOpt" class="ltr inp">${projectOptions(options, hasProj(s.nsUser) ? optKey(s.nsUser) : '', 'לפי מה שהמנהל קבע')}</select></div>
  <div class="hint" style="margin-top:6px">בימים שבהם אתה עובד על משהו אחר, משנים את זה בכפתור הפרויקט שמתחת לכפתור הכניסה או בעריכת היום.</div>
  <button class="btn primary" id="sSave" style="width:100%;margin-top:12px">שמירה</button>
</section>
<section class="card">
  <h3 class="ctitle">🎨 נראות</h3>
  <button class="btn" id="lookBtn" style="width:100%">צבעים, גופן, גודל טקסט, מזג אוויר וחגים</button>
</section>
<section class="card">
  <h3 class="ctitle">💾 גיבוי</h3>
  <div class="hint">גיבוי מלא כולל את כל החודשים וההגדרות. שלח אותו לעצמך בוואטסאפ, ותוכל לשחזר ממנו הכול.</div>
  <div class="two" style="margin:8px 0 0"><button class="btn" id="fullBk">📦 גיבוי מלא</button><button class="btn" id="sRestore">♻️ שחזור</button></div>
</section>
<section class="card">
  <h3 class="ctitle">👤 חשבון</h3>
  <div class="hint">מחובר כ: <span class="ltr">${esc(email)}</span></div>
  <button class="btn danger" id="logout" style="width:100%;margin-top:8px">התנתקות</button>
</section>`;
