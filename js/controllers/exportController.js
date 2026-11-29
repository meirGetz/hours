// WhatsApp export of a month / full backup, and restoring from such a message.
import { state } from '../core/state.js';
import { $, toast, openSheet, closeSheet, copyText } from '../core/dom.js';
import { monthTitle } from '../core/time.js';
import { cleanMonth } from '../entities/workDay.js';
import { monthText, fullBackupText, parseMessage } from '../services/messageService.js';
import { setDay, persistSettings } from '../services/dayService.js';
import { render } from '../views/appView.js';
import { exportSheet, restoreSheet, waUrl } from '../views/sheets/exportSheets.js';

/** mk = month to export; null = full backup */
export function openExport(mk){
  const isFull = !mk, opt = {leave: true};
  openSheet(exportSheet({title: isFull ? '📦 גיבוי מלא' : `ייצוא – ${monthTitle(mk)}`, isFull}));
  let txt = '';
  const upd = () => {
    txt = isFull ? fullBackupText(state.months, state.settings) : monthText(state.months, state.settings, mk, opt);
    $('expTxt').textContent = txt; $('waLink').href = waUrl(txt);
  };
  if($('oLeave')) $('oLeave').onchange = e => { opt.leave = e.target.checked; upd(); };
  upd();
  $('copyBtn').onclick = () => copyText(txt, $('expTxt'));
  $('closeExp').onclick = closeSheet;
}

export function openRestore(){
  openSheet(restoreSheet());
  let parsed = null;
  $('rTxt').oninput = () => {
    parsed = parseMessage($('rTxt').value);
    const lines = Object.keys(parsed.months).sort().map(mk => `${monthTitle(mk)}: ${Object.keys(parsed.months[mk].days).length} ימים`);
    if(parsed.settings) lines.push('+ הגדרות (תקן שעות)');
    $('rPrev').innerHTML = lines.length ? 'נמצאו:<br>' + lines.join('<br>') : 'לא זוהו נתונים בטקסט';
    $('rGo').disabled = !lines.length;
  };
  $('rCancel').onclick = closeSheet;
  $('rGo').onclick = () => {
    if(!parsed) return;
    // Every month in the message replaces the stored month (days missing from the message are deleted)
    Object.keys(parsed.months).forEach(mk => {
      const nm = cleanMonth(parsed.months[mk]).days, old = (state.months[mk] && state.months[mk].days) || {};
      new Set([...Object.keys(nm), ...Object.keys(old)]).forEach(dk => setDay(dk, nm[dk] || null, 'restore'));
    });
    if(parsed.settings){ state.settings = {...parsed.settings, nsUser: state.settings.nsUser}; persistSettings(); }
    const mks = Object.keys(parsed.months).sort();
    if(mks.length) state.viewMonth = mks[mks.length - 1];
    closeSheet(); render(); toast('השחזור הושלם ✔︎');
  };
}
