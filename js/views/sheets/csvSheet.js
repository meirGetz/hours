import { NS_IMPORT_HINT } from '../../entities/netsuiteConfig.js';
import { CSV_WEEKLY } from '../../services/exportLimitService.js';

export const csvSheet = ({from, to, fmtSel, built, isAdmin, left}) => `<h3>📄 ייצוא CSV</h3>
  <div class="grid2"><div class="fld"><label>מתאריך</label><input type="date" id="cFrom" value="${from}"></div><div class="fld"><label>עד תאריך</label><input type="date" id="cTo" value="${to}"></div></div>
  <div class="lbl">פורמט</div><div class="seg" id="cFmt">
    <button data-f="ns" class="${fmtSel === 'ns' ? 'on' : ''}">🔗 NetSuite</button>
    <button data-f="xl" class="${fmtSel === 'xl' ? 'on' : ''}">📊 טבלה מפורטת (אקסל)</button></div>
  <div class="preview" style="text-align:right">${built.count ? built.count + ' שורות' : 'אין דיווחים בטווח הזה'}${isAdmin ? '' : `<br><small>נותרו השבוע <b>${left}</b> מתוך ${CSV_WEEKLY} שליחות/הורדות</small>`}</div>
  ${built.warn.length ? `<div class="hint" style="margin-top:10px;color:var(--out);line-height:1.8">${built.warn.join('<br>')}<br><a href="#" id="cFix">⚙️ להשלים בהגדרות</a></div>` : ''}
  ${fmtSel === 'ns' ? `<div class="hint" style="margin-top:10px;line-height:1.7">${NS_IMPORT_HINT}</div>` : ''}
  <div class="actions" style="flex-direction:column">
    <button class="btn primary" id="cShare" ${built.count && left ? '' : 'disabled'}>📤 שליחה במייל / וואטסאפ</button>
    <button class="btn" id="cDl" ${built.count && left ? '' : 'disabled'}>⬇️ הורדה</button>
    ${!isAdmin && !left ? '<div class="hint" style="color:var(--out);text-align:center">ניצלת את 2 הקבצים של השבוע. אפשר שוב ביום ראשון.</div>' : ''}
    <button class="btn" id="cX">סגירה</button></div>`;
