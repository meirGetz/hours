// Editing a day: sessions, absence, sick note, reserve duty, note, delete.
import { state } from '../core/state.js';
import { $, toast, openSheet, setSheet, closeSheet, sheetEl } from '../core/dom.js';
import { deepCopy } from '../core/format.js';
import { isNoteType } from '../entities/absence.js';
import { workMin, absMin, isLateDay, emptyDay } from '../entities/workDay.js';
import { stdFor, absDayMin } from '../entities/settings.js';
import { toMin, fromMin } from '../core/time.js';
import { keyOpt, optKey } from '../entities/project.js';
import { allOptions } from '../services/netsuiteService.js';
import { setDay, currentDay } from '../services/dayService.js';
import { render } from '../views/appView.js';
import { myDefault } from '../views/todayView.js';
import { daySheet, dayPreview } from '../views/sheets/daySheet.js';
import { go } from '../routes/router.js';
import { openAttachment, uploadAttachment, removeAttachment, dropFile } from './attachmentController.js';

export function openEdit(dk, focusAbs){
  let src = currentDay(dk);
  const draft = src ? deepCopy(src) : emptyDay();
  draft.s = draft.s || [];
  const S = state.settings, signedIn = !!state.uid;
  let armed = false;

  function updPrev(){
    const valid = {s: draft.s.filter(s => s.i), a: draft.a};
    const w = workMin(valid, dk), a = absMin(valid, dk, S);
    $('prev').innerHTML = dayPreview(w, a, w + a - stdFor(dk, S));
  }

  function draw(){
    setSheet(daySheet({dk, draft, src, signedIn, options: allOptions(state.nsCfg, S), def: myDefault(), fullMin: absDayMin(dk, S), late: isLateDay(dk), armed}));
    updPrev();
    const sh = sheetEl();
    sh.querySelectorAll('input[type=time]').forEach(inp => inp.oninput = () => {
      draft.s[+inp.dataset.i][inp.dataset.k] = inp.value || (inp.dataset.k === 'o' ? null : '');
      updPrev();
    });
    sh.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { draft.s.splice(+b.dataset.del, 1); draw(); });
    sh.querySelectorAll('select[data-p]').forEach(sel => sel.onchange = () => {
      const s = draft.s[+sel.dataset.p];
      if(!sel.value || sel.value === optKey(myDefault())){ delete s.c; delete s.t; } else { const p = keyOpt(sel.value); s.c = p.customer; s.t = p.task; }
    });
    $('addS').onclick = () => { const lastO = draft.s.length && draft.s[draft.s.length - 1].o; draft.s.push({i: lastO || '08:00', o: null}); draw(); };
    $('absSeg').querySelectorAll('button').forEach(b => b.onclick = () => { draft.a = b.dataset.t ? {t: b.dataset.t, p: draft.a ? draft.a.p : 1} : null; draw(); });
    if($('portSeg')) $('portSeg').querySelectorAll('button').forEach(b => b.onclick = () => {
      if(b.dataset.p === 'h'){
        if(draft.a.from == null && draft.a.to == null && draft.a.h == null){     // start the range right after the last attendance
          const lastO = draft.s.length && draft.s[draft.s.length - 1].o;
          draft.a.from = lastO || '09:00';
          draft.a.to = fromMin(toMin(draft.a.from) + 120);
        }
      } else { draft.a.p = +b.dataset.p; delete draft.a.from; delete draft.a.to; delete draft.a.h; }
      draw();
    });
    if($('absFrom')) $('absFrom').oninput = e => { draft.a.from = e.target.value || ''; delete draft.a.h; updPrev(); };
    if($('absTo')) $('absTo').oninput = e => { draft.a.to = e.target.value || ''; delete draft.a.h; updPrev(); };
    $('note').oninput = e => draft.n = e.target.value;
    if($('histBtn')) $('histBtn').onclick = () => go('history', state.uid, dk, '', () => draw());
    if($('resv')) $('resv').onchange = e => { if(e.target.checked) draft.r = true; else delete draft.r; };
    if($('attFile')) bindAttachment();
    $('cancel').onclick = closeSheet;
    $('save').onclick = save;
    if($('clear')) $('clear').onclick = () => {
      if(!armed){ armed = true; draw(); return; }
      if(src && src.f) dropFile(dk);
      setDay(dk, null, 'delete'); closeSheet(); render(); toast('היום נמחק');
    };
    if(focusAbs){ focusAbs = false; setTimeout(() => $('absSeg').scrollIntoView({block: 'center'}), 50); }
  }

  function bindAttachment(){
    const pick = () => $('attFile').click();
    if($('attAdd')) $('attAdd').onclick = pick;
    if($('attRep')) $('attRep').onclick = pick;
    if($('attView')) $('attView').onclick = () => openAttachment(state.uid, dk);
    if($('attDel')) $('attDel').onclick = async () => { await removeAttachment(dk); src = currentDay(dk); delete draft.f; draw(); toast('האישור נמחק'); };
    $('attFile').onchange = async e => {
      const file = e.target.files && e.target.files[0]; if(!file) return;
      $('attMsg').textContent = '⏳ מעלה…';
      try{ await uploadAttachment(dk, file); src = currentDay(dk); draft.f = true; draw(); toast('📎 האישור נשמר'); }
      catch(err){ $('attMsg').textContent = '⚠️ ' + (err.message || err.code || 'ההעלאה נכשלה'); }
    };
  }

  function save(){
    draft.s = draft.s.filter(s => s.i).map(s => { const o = {i: s.i, o: s.o || null}; if(s.c || s.t){ o.c = s.c || ''; o.t = s.t || ''; } return o; });
    draft.s.sort((a, b) => a.i.localeCompare(b.i));
    draft.n = (draft.n || '').replace(/\s+/g, ' ').trim();
    if(!draft.s.length) delete draft.r;
    if(draft.f && !isNoteType(draft.a)){ delete draft.f; dropFile(dk); }
    setDay(dk, draft, src ? 'edit' : 'add'); closeSheet(); render(); toast('נשמר ✔︎');
  }

  openSheet('');
  draw();
}
