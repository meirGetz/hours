// Edit-day sheet.
import { ABS, isNoteType } from '../../entities/absence.js';
import { esc, fmt } from '../../core/format.js';
import { DOW, MONTHS, parseDK } from '../../core/time.js';
import { optKey, optLabel, sessProj } from '../../entities/project.js';
import { projectOptions } from './projectSheet.js';

export function daySheet({dk, draft, src, signedIn, options, def, fullMin, late, armed}){
  const d = parseDK(dk);
  let h = `<h3>יום ${DOW[d.getDay()].replace('׳', '')} · ${d.getDate()} ב${MONTHS[d.getMonth()]} ${d.getFullYear()}</h3>`;
  h += `<div class="lbl">כניסות ויציאות</div>`;
  draft.s.forEach((s, i) => {
    h += `<div class="sess"><input type="time" data-i="${i}" data-k="i" value="${s.i || ''}" class="ltr">
          <span class="dash">←</span>
          <input type="time" data-i="${i}" data-k="o" value="${s.o || ''}" class="ltr">
          <button class="x" data-del="${i}" aria-label="מחק">✕</button></div>
          ${signedIn ? `<select data-p="${i}" class="ltr" style="width:100%;margin:-2px 0 10px;font-size:13px;padding:6px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--mute)">${projectOptions(options, sessProj(s) ? optKey(sessProj(s)) : '', '📁 ' + optLabel(def) + ' (ברירת מחדל)')}</select>` : ''}`;
  });
  if(!draft.s.length) h += `<div class="note">אין כניסות ביום הזה</div>`;
  h += `<button class="btn" id="addS" style="width:100%;margin-top:4px">＋ הוסף כניסה/יציאה</button>`;

  h += `<div class="lbl">היעדרות</div><div class="seg" id="absSeg">
    <button data-t="" class="${!draft.a ? 'on' : ''}">ללא</button>
    ${Object.keys(ABS).map(k => `<button data-t="${k}" class="${draft.a && draft.a.t === k ? 'on' : ''}">${ABS[k].e} ${ABS[k].l}</button>`).join('')}
  </div>`;
  if(draft.a){
    const custom = draft.a.from != null || draft.a.to != null || draft.a.h != null;
    h += `<div class="seg" id="portSeg" style="margin-top:8px">
      <button data-p="1" class="${!custom && draft.a.p !== 0.5 ? 'on' : ''}">יום מלא (<span class="ltr">${fmt(fullMin)}</span>)</button>
      <button data-p="0.5" class="${!custom && draft.a.p === 0.5 ? 'on' : ''}">חצי יום (<span class="ltr">${fmt(fullMin / 2)}</span>)</button>
      <button data-p="h" class="${custom ? 'on' : ''}">שעות</button></div>`;
    if(custom){
      h += `<div class="sess" style="margin-top:8px"><input type="time" id="absFrom" value="${draft.a.from || ''}" class="ltr">
        <span class="dash">←</span>
        <input type="time" id="absTo" value="${draft.a.to || ''}" class="ltr"></div>
        <div class="hint" style="margin-top:4px">סמן את השעות שבהן היית בהיעדרות (למשל מתום הנוכחות ועד סוף היום).</div>`;
    }
  }
  if(signedIn && isNoteType(draft.a)){
    h += `<div class="lbl">📎 אישור מחלה (אחד ליום)</div>`;
    if(!(src && isNoteType(src.a))) h += `<div class="hint">שמור קודם את יום המחלה, ואז אפשר יהיה לצרף אישור.</div>`;
    else if(src.f) h += `<div class="two" style="margin-bottom:0"><button class="btn" id="attView">👁️ צפייה</button><button class="btn" id="attRep">🔄 החלפה</button><button class="btn danger" id="attDel">🗑️</button></div>`;
    else h += `<button class="btn" id="attAdd" style="width:100%">📎 צירוף אישור (צילום או PDF)</button>`;
    h += `<input type="file" id="attFile" accept="image/*,application/pdf" style="display:none"><div class="hint" id="attMsg"></div>`;
  }
  if(draft.s.length) h += `<label class="chk" style="margin-top:12px"><input type="checkbox" id="resv" ${draft.r ? 'checked' : ''}> 🪖 עבודה במהלך מילואים <span class="note ltr">(Work At Reserve Duty)</span></label>`;
  h += `<div class="lbl">הערה</div><textarea id="note" rows="2" placeholder="לא חובה">${esc(draft.n || '')}</textarea>`;
  h += `<div class="preview" id="prev"></div>`;
  if(src && signedIn) h += `<button class="btn" id="histBtn" style="width:100%;margin-top:8px">🕓 היסטוריית שינויים${src.e ? ' · ✏️ תוקן בדיעבד' : ''}</button>`;
  if(late) h += `<div class="hint" style="margin-top:6px">✏️ זה יום שעבר – שינוי בו יסומן אצל המנהל כ"תוקן בדיעבד" ויירשם ביומן.</div>`;
  h += `<div class="actions"><button class="btn primary" id="save">שמירה</button><button class="btn" id="cancel">ביטול</button></div>`;
  if(src) h += `<button class="btn danger${armed ? ' armed' : ''}" id="clear" style="width:100%;margin-top:8px">${armed ? 'לחץ שוב לאישור מחיקה' : '🗑️ מחיקת כל היום'}</button>`;
  return h;
}

export const dayPreview = (w, a, diff) => `עבודה <b class="ltr">${fmt(w)}</b>` + (a ? ` + היעדרות <b class="ltr">${fmt(a)}</b>` : '') +
  ` = <b class="ltr">${fmt(w + a)}</b> <span class="ltr ${diff < 0 ? 'neg' : 'pos'}">(${fmt(diff, true)} מול תקן)</span>`;
