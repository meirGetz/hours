// Pay calculator. The hourly rate lives only in this function's variable – never saved anywhere.
import { state } from '../core/state.js';
import { $, openSheet, setSheet, closeSheet, sheetEl } from '../core/dom.js';
import { num } from '../core/format.js';
import { monthEnd } from '../core/time.js';
import { payBreakdown } from '../services/payrollService.js';
import { calcSheet, calcResult } from '../views/sheets/calcSheet.js';

export function openCalc(){
  let rate = null, sickMode = 'law', from = state.viewMonth + '-01', to = monthEnd(state.viewMonth);
  const out = () => { $('calcOut').innerHTML = calcResult(payBreakdown(state.months, state.settings, from, to, sickMode), rate); };
  function draw(){
    setSheet(calcSheet({rate, from, to, sickMode})); out();
    $('calcRate').oninput = e => { rate = num(e.target.value); out(); };
    $('calcSick').querySelectorAll('button').forEach(b => b.onclick = () => { sickMode = b.dataset.m; draw(); });
    $('calcFrom').onchange = e => { from = e.target.value || from; out(); };
    $('calcTo').onchange = e => { to = e.target.value || to; out(); };
    $('calcX').onclick = () => { rate = null; closeSheet(); sheetEl().innerHTML = ''; };
  }
  openSheet(''); draw();
}
