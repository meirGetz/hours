// Pay calculator. Nothing here is saved anywhere – all amounts live only in this function's variables.
import { state } from '../core/state.js';
import { $, openSheet, setSheet, closeSheet, sheetEl } from '../core/dom.js';
import { num } from '../core/format.js';
import { monthEnd } from '../core/time.js';
import { payBreakdown, globalBreakdown } from '../services/payrollService.js';
import { calcSheet, calcResult, calcResultGlobal } from '../views/sheets/calcSheet.js';

export function openCalc(){
  let mode = 'hourly', sickMode = 'law', from = state.viewMonth + '-01', to = monthEnd(state.viewMonth);
  let rate = null;                                  // hourly mode
  let salary = null, divisor = null, gRateManual = null;   // global mode
  const gRate = () => gRateManual != null ? gRateManual : (salary != null && divisor ? salary / divisor : null);

  const out = () => {
    if(mode === 'global') $('calcOut').innerHTML = calcResultGlobal(globalBreakdown(state.months, state.settings, from, to, sickMode), salary, gRate());
    else $('calcOut').innerHTML = calcResult(payBreakdown(state.months, state.settings, from, to, sickMode), rate);
  };

  function draw(){
    setSheet(calcSheet({mode, rate, salary, divisor, gRate: gRateManual, from, to, sickMode}));
    out();
    if(mode === 'global'){
      $('calcSal').oninput = e => { salary = num(e.target.value); if(gRateManual == null) $('calcGRate').value = gRate() != null ? Math.round(gRate() * 100) / 100 : ''; out(); };
      $('calcDiv').oninput = e => { divisor = num(e.target.value); if(gRateManual == null) $('calcGRate').value = gRate() != null ? Math.round(gRate() * 100) / 100 : ''; out(); };
      $('calcGRate').oninput = e => { gRateManual = num(e.target.value); out(); };
    } else {
      $('calcRate').oninput = e => { rate = num(e.target.value); out(); };
    }
    $('calcMode').querySelectorAll('button').forEach(b => b.onclick = () => { mode = b.dataset.mode; draw(); });
    $('calcSick').querySelectorAll('button').forEach(b => b.onclick = () => { sickMode = b.dataset.m; draw(); });
    $('calcFrom').onchange = e => { from = e.target.value || from; out(); };
    $('calcTo').onchange = e => { to = e.target.value || to; out(); };
    $('calcX').onclick = () => { rate = salary = divisor = gRateManual = null; closeSheet(); sheetEl().innerHTML = ''; };
  }
  openSheet(''); draw();
}
