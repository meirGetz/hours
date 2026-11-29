import { esc } from '../../core/format.js';

const codeInput = id => `<input id="${id}" class="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX"
  style="width:100%;font-size:18px;letter-spacing:2px;text-align:center;padding:10px;border:1px solid var(--line);border-radius:12px;font-family:inherit">`;

export const switcherSheet = ({list, bid}) => `<h3>🏢 העסקים שלי</h3>
  <div class="seg list">
    ${list.map(x => `<button data-biz="${esc(x.id)}" class="${x.id === bid ? 'on' : ''}" ${x.active ? '' : 'disabled'}>${esc(x.name)}${x.active ? '' : ' (מושבת)'}${x.id === bid ? ' ✓' : ''}</button>`).join('')}
  </div>
  <div class="lbl">➕ הצטרפות לעסק נוסף</div>
  ${codeInput('joinCode2')}
  <button class="btn primary" id="joinBtn2" style="width:100%;margin-top:8px">הצטרפות</button>
  <div class="hint" id="joinMsg2" style="margin-top:6px"></div>
  <div class="actions"><button class="btn" id="bzX">סגירה</button></div>`;

export const bizAdminsSheet = ({bizName, list, me}) => `<h3>👥 אדמינים של ${esc(bizName)}</h3>
  <div class="hint">אדמין רואה את כל העובדים בעסק, מאשר עובדים חדשים, מנהל את העץ ואת NetSuite. אדמין חדש צריך להצטרף עם קוד העסק; אחרי שהוא מצטרף הוא מאושר אוטומטית.</div>
  ${list.map(em => `<div class="emp" style="margin-top:8px;display:flex;justify-content:space-between;align-items:center"><span class="ltr">${esc(em)}</span>
    ${em === me ? '<span class="note">(אתה)</span>' : `<button class="btn danger" data-rm="${esc(em)}" style="padding:6px 10px">הסרה</button>`}</div>`).join('')}
  <div class="grid2" style="grid-template-columns:1fr auto;margin-top:10px"><input id="adNew" class="ltr" style="font-size:15px;padding:9px;border:1px solid var(--line);border-radius:10px;font-family:inherit" placeholder="מייל Google של אדמין חדש"><button class="btn primary" id="adAdd">הוספה</button></div>
  <div class="actions"><button class="btn" id="adX">סגירה</button></div>`;
