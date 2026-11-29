import { esc } from '../../core/format.js';

export const orgSheet = ({rows, st, team, myUid}) => `<h3>🌳 מבנה ארגוני וחסימות</h3>
  <div class="hint">עובדים חדשים מופיעים כ"⏳ ממתין לאישור" ולא יכולים לדווח עד שתאשר אותם (או תבחר להם מנהל) ותשמור. דחייה = חסימה. לכל עובד בוחרים מנהל ישיר. כל מנהל רואה את כל מי שמתחתיו בעץ, כולל העובדים של המנהלים שלו, ולא רואה אף אחד אחר. אדמין העסק רואה את כולם. עובד חסום לא יכול להיכנס לאפליקציה; הנתונים שלו נשמרים.</div>
  ${rows.map(({u, depth, loop}) => { const s = st[u.uid], id = esc(u.uid); return `<div class="emp" style="margin-top:8px;margin-inline-start:${Math.min(depth, 6) * 16}px;${s.blocked ? 'opacity:.6' : ''}">
    <div class="top"><span>${depth ? '↳ ' : ''}${esc(u.name)}${loop ? ' <span class="chip bad">⚠️ לולאה</span>' : ''}${!s.approved ? ' <span class="chip warn">⏳ ממתין לאישור</span>' : ''}</span><span class="note ltr">${esc(u.email)}</span></div>
    ${!s.approved ? `<div class="two" style="margin:8px 0 0"><button class="btn primary" data-apr="${id}">✅ אישור</button><button class="btn danger" data-rej="${id}">⛔ דחייה</button></div>` : ''}
    <div class="grid2" style="grid-template-columns:1fr auto;align-items:end;margin-top:6px">
      <div class="fld"><label>מנהל ישיר</label><select data-mgr="${id}" class="inp">
        <option value="">— בראש העץ (אין מנהל) —</option>
        ${team.filter(x => x.uid !== u.uid && st[x.uid].approved).map(x => `<option value="${esc(x.uid)}" ${s.manager === x.uid ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}
      </select></div>
      <label class="chk" style="margin:0 0 8px"><input type="checkbox" data-blk="${id}" ${s.blocked ? 'checked' : ''} ${u.uid === myUid ? 'disabled' : ''}> ⛔ חסום</label>
    </div></div>`; }).join('') || '<div class="note">אין עובדים</div>'}
  <div class="hint" id="orgErr" style="color:var(--out);margin-top:8px"></div>
  <div class="actions"><button class="btn primary" id="orgSave">שמירה</button><button class="btn" id="orgX">ביטול</button></div>`;
