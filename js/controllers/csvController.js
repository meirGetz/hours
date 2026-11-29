// CSV export of the user's own hours (NetSuite or a detailed table), limited to 2 per week.
import { state } from '../core/state.js';
import { $, toast, openSheet, setSheet, closeSheet } from '../core/dom.js';
import { downloadFile, shareFile } from '../core/files.js';
import { monthEnd, dkToDisplay } from '../core/time.js';
import { userRows } from '../services/reportService.js';
import { excelCsv, csvFile } from '../services/csvService.js';
import { nsCsv } from '../services/netsuiteService.js';
import { CSV_WEEKLY, weekStartTs, exportsUsed } from '../services/exportLimitService.js';
import { loadExportsDoc, saveExportsDoc } from '../infrastructure/repositories/memberRepository.js';
import { csvSheet } from '../views/sheets/csvSheet.js';
import { go } from '../routes/router.js';
import { refreshNsConfig } from './netsuiteController.js';

async function loadExports(){ const d = await loadExportsDoc(state.uid); if(d !== undefined) state.exportsDoc = d; }
const exportsLeft = () => state.isAdmin ? Infinity : Math.max(0, CSV_WEEKLY - exportsUsed(state.exportsDoc));
async function countExport(){
  if(state.isAdmin) return true;
  const next = {weekStart: weekStartTs(), count: exportsUsed(state.exportsDoc) + 1};
  try{ await saveExportsDoc(state.uid, next); state.exportsDoc = next; return true; }
  catch(e){ await loadExports(); return false; }
}

const me = () => ({uid: state.uid, name: (state.user && (state.user.displayName || state.user.email)) || '', email: (state.user && state.user.email) || '',
  settings: state.settings, months: state.months});

export function openCsvExport(){
  let fmtSel = 'ns', from = state.viewMonth + '-01', to = monthEnd(state.viewMonth), built = null;
  function build(){
    const rows = userRows(me(), from, to, 'all');
    if(fmtSel === 'ns'){ const r = nsCsv(state.nsCfg, rows); built = {csv: r.csv, count: r.count, warn: r.warn, name: `netsuite-time_${from}_${to}.csv`}; }
    else built = {csv: excelCsv(rows), count: rows.length, warn: [], name: `דיווח-שעות_${from}_${to}.csv`};
    if(!rows.length) built.count = 0;
  }
  function draw(){
    build();
    setSheet(csvSheet({from, to, fmtSel, built, isAdmin: state.isAdmin, left: exportsLeft()}));
    $('cFrom').onchange = e => { from = e.target.value || from; draw(); };
    $('cTo').onchange = e => { to = e.target.value || to; draw(); };
    $('cFmt').querySelectorAll('button').forEach(b => b.onclick = () => { fmtSel = b.dataset.f; draw(); });
    if($('cFix')) $('cFix').onclick = e => { e.preventDefault(); go('settings'); };
    $('cShare').onclick = async () => {
      if(!exportsLeft()) return;
      const ok = await shareFile(csvFile(built.csv, built.name), 'דיווח שעות ' + dkToDisplay(from) + ' – ' + dkToDisplay(to));
      if(ok){ if(!(await countExport())) toast('הגעת למגבלה השבועית'); draw(); }
    };
    $('cDl').onclick = async () => {
      if(!exportsLeft()) return;
      if(!(await countExport())){ toast('הגעת למגבלה השבועית'); draw(); return; }
      downloadFile(csvFile(built.csv, built.name)); draw();
    };
    $('cX').onclick = closeSheet;
  }
  Promise.all([refreshNsConfig(), loadExports()]).then(draw);
  openSheet(''); draw();
}
