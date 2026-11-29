import { esc } from '../../core/format.js';
import { hasProj, optKey } from '../../entities/project.js';
import { projectOptions } from './projectSheet.js';

export const settingsSheet = ({s, email, options}) => `<h3>⚙️ הגדרות</h3>
  <h4>תקן שעות</h4>
  <div class="grid2">
    <div class="fld"><label>א׳–ד׳ (שעות)</label><input id="sStd" inputmode="decimal" value="${s.std}"></div>
    <div class="fld"><label>יום חמישי (שעות)</label><input id="sThu" inputmode="decimal" value="${s.thu}"></div>
  </div>
  <div class="hint" style="margin-top:6px">יום היעדרות מלא שווה לתקן של אותו יום. עבודה בשישי-שבת נספרת כולה כתוספת.</div>
  <div class="actions"><button class="btn primary" id="sSave">שמירה</button><button class="btn" id="sCancel">ביטול</button></div>
  <h4>🔗 NetSuite</h4>
  <div class="fld"><label>השם שלך ב-NetSuite (מספר עובד ושם, בדיוק כמו שמופיע שם)</label><input id="nsuName" class="ltr" style="text-align:left" value="${esc(s.nsUser.name)}"></div>
  <div class="fld" style="margin-top:8px"><label>לקוח ומשימה קבועים לשעות עבודה</label>
    <select id="nsuOpt" class="ltr inp">${projectOptions(options, hasProj(s.nsUser) ? optKey(s.nsUser) : '', 'לפי מה שהמנהל קבע')}</select></div>
  <div class="hint" style="margin-top:6px">בימים שבהם אתה עובד על משהו אחר, משנים את זה בכפתור הפרויקט שמתחת לכפתור הכניסה או בעריכת היום.</div>
  <h4>🎨 נראות</h4>
  <button class="btn" id="lookBtn" style="width:100%">צבעים, גופן וגודל טקסט</button>
  <h4>👤 חשבון</h4>
  <div class="hint">מחובר כ: <span class="ltr">${esc(email)}</span></div>
  <button class="btn danger" id="logout" style="width:100%;margin-top:8px">התנתקות</button>
  <h4>💾 גיבוי</h4>
  <div class="hint">גיבוי מלא כולל את כל החודשים וההגדרות. שלח אותו לעצמך בוואטסאפ, ותוכל לשחזר ממנו הכול.</div>
  <div class="two" style="margin-top:8px"><button class="btn" id="fullBk">📦 גיבוי מלא</button><button class="btn" id="sRestore">♻️ שחזור</button></div>`;
