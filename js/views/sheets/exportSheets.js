export const exportSheet = ({title, isFull}) => `<h3>${title}</h3>
  ${isFull ? '<div class="hint">שלח את ההודעה הזו לעצמך. כדי לשחזר: הדבק אותה במסך "שחזור מהודעה".</div>'
           : '<label class="chk"><input type="checkbox" id="oLeave" checked> כולל ספירת ימי חופש ומחלה</label>'}
  <pre class="export" id="expTxt"></pre>
  <div class="actions" style="flex-direction:column">
    <a class="btn green" id="waLink" target="_blank" rel="noopener">💬 שליחה בוואטסאפ</a>
    <button class="btn" id="copyBtn">📋 העתקת הטקסט</button>
    <button class="btn" id="closeExp">סגירה</button>
  </div>`;

export const restoreSheet = () => `<h3>♻️ שחזור מהודעה</h3>
  <div class="hint">העתק מוואטסאפ את הודעת הדיווח (של חודש או גיבוי מלא) והדבק כאן בלחיצה ארוכה. כל חודש שמופיע בהודעה יוחלף בנתונים שבה. חודשים אחרים לא ישתנו.</div>
  <textarea id="rTxt" rows="8" style="margin-top:10px" placeholder="הדבק כאן את ההודעה…"></textarea>
  <div class="preview" id="rPrev">עדיין לא הודבק טקסט</div>
  <div class="actions"><button class="btn primary" id="rGo" disabled>שחזור</button><button class="btn" id="rCancel">ביטול</button></div>`;

export const waUrl = text => 'https://wa.me/?text=' + encodeURIComponent(text);
