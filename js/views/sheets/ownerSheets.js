import { esc } from '../../core/format.js';

const INP = 'style="width:100%;font-size:15px;padding:9px;border:1px solid var(--line);border-radius:10px;font-family:inherit"';

export const codeOnceSheet = ({name, code}) => `<h3>🔑 קוד הצטרפות – ${esc(name)}</h3>
  <div class="preview ltr" style="font-size:28px;font-weight:800;letter-spacing:3px">${esc(code)}</div>
  <div class="hint" style="margin-top:10px;line-height:1.7">הקוד נשמר אצלך בלבד. אפשר לשלוח אותו שוב בכל עת דרך <b>➕ צרף עובד</b>. <b>🔑 קוד חדש</b> מייצר קוד אחר ומבטל את הקודם.</div>
  <div class="two" style="margin-top:12px"><button class="btn green" id="cWa">💬 שליחה בוואטסאפ</button><button class="btn primary" id="cCopy">📋 העתקת הקוד</button></div>
  <button class="btn" id="cShare" style="width:100%;margin-top:6px">📤 שליחה בדרך אחרת (מייל / SMS)</button>
  <button class="btn" id="cDone" style="width:100%;margin-top:6px">סיימתי, הקוד אצלי</button>`;

export const ownerSheet = ({list, legacy}) => `<h3>🏛️ ניהול עסקים</h3>
  <div class="hint">כאן יוצרים עסקים ומייצרים קודי הצטרפות. את הדיווחים של העסקים אתה לא רואה – כדי לנהל עסק, הוסף את עצמך כאדמין שלו והצטרף עם הקוד.</div>
  <h4>➕ עסק חדש</h4>
  <div class="fld"><label>שם העסק</label><input id="nbName" ${INP}></div>
  <div class="fld" style="margin-top:6px"><label>מייל של האדמין הראשון (Google)</label><input id="nbAdmin" class="ltr" ${INP}></div>
  <button class="btn primary" id="nbGo" style="width:100%;margin-top:8px">יצירת עסק וקוד הצטרפות</button>
  <div class="hint" id="nbMsg" style="color:var(--out)"></div>
  <h4>🏢 העסקים (${list.length})</h4>
  ${list.map(b => { const id = esc(b.id); return `<div class="emp" style="margin-top:8px"><div class="top"><span>${esc(b.name)}</span>
    <span>${b.active ? '' : '<span class="chip bad">⏸️ מושבת</span>'}<span class="chip ${b.joinOpen ? '' : 'bad'}">${b.joinOpen ? '🔓 הצטרפות פתוחה' : '🔒 הצטרפות סגורה'}</span></span></div>
    <div class="meta">נוצר ${esc(b.createdAt)}</div>
    <button class="btn green" data-add="${id}" style="width:100%;margin:8px 0 6px">➕ צרף עובד (שליחת הזמנה)</button>
    <div class="two" style="margin:0 0 6px"><button class="btn" data-code="${id}">🔑 קוד חדש</button><button class="btn" data-tog="${id}">${b.joinOpen ? '🔒 סגירת הצטרפות' : '🔓 פתיחת הצטרפות'}</button></div>
    <button class="btn ${b.active ? 'danger' : ''}" data-act="${id}" style="width:100%;margin-bottom:6px">${b.active ? '⏸️ השבתת העסק' : '▶️ הפעלה מחדש'}</button>
    <div class="grid2" style="grid-template-columns:1fr auto"><input data-adm-in="${id}" class="ltr" placeholder="מייל של אדמין נוסף" ${INP}><button class="btn" data-adm="${id}">👤 הוספה</button></div>
  </div>`; }).join('') || '<div class="note">אין עדיין עסקים</div>'}
  ${legacy ? `<h4>📦 העברת הנתונים מהגרסה הקודמת</h4>
    <div class="hint">העובדים, הדיווחים, האישורים, העץ הארגוני והגדרות NetSuite מהגרסה של עסק אחד יועתקו לעסק שתבחר. העובדים יופיעו בו כבר מאושרים, בלי צורך בקוד. אפשר להריץ שוב בבטחה.</div>
    <select id="migTo" ${INP}>${list.map(b => `<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('')}</select>
    <button class="btn primary" id="migGo" style="width:100%;margin-top:8px" ${list.length ? '' : 'disabled'}>העברת הנתונים</button>
    <div class="hint" id="migMsg"></div>` : ''}
  <div class="actions"><button class="btn" id="owX">סגירה</button></div>`;
