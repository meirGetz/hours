// NetSuite: business mapping (business admin) and the team CSV export (managers and admins).
import { state } from '../core/state.js';
import { $, toast, openSheet, closeSheet } from '../core/dom.js';
import { downloadFile, shareFile } from '../core/files.js';
import { NS_TYPES, NS_DEFAULT } from '../entities/netsuiteConfig.js';
import { keyOpt } from '../entities/project.js';
import { allOptions, nsCsv } from '../services/netsuiteService.js';
import { csvFile } from '../services/csvService.js';
import { loadNsConfig, saveNsConfig } from '../infrastructure/repositories/netsuiteRepository.js';
import { nsSettingsSheet, nsOptionRows, nsExportSheet } from '../views/sheets/netsuiteSheets.js';
import { adminRows, filterRange } from './adminController.js';

export async function refreshNsConfig(){ try{ state.nsCfg = await loadNsConfig(); }catch(e){} }

export async function openNsSettings(){
  if(!state.isSuper) return;
  await refreshNsConfig();
  const cfg = state.nsCfg;
  openSheet(nsSettingsSheet({cfg, team: state.team, options: allOptions(cfg, state.settings)}));
  const opts = cfg.options.map(o => ({...o}));
  const drawOpts = () => {
    $('optList').innerHTML = nsOptionRows(opts);
    $('optList').querySelectorAll('input').forEach(inp => inp.oninput = () => opts[+inp.dataset.oi][inp.dataset.ok] = inp.value.trim());
    $('optList').querySelectorAll('[data-od]').forEach(b => b.onclick = () => { opts.splice(+b.dataset.od, 1); drawOpts(); });
  };
  drawOpts();
  $('optAdd').onclick = () => { opts.push({customer: cfg.map.work.customer, task: ''}); drawOpts(); };
  $('nsCancel').onclick = closeSheet;
  $('nsSave').onclick = async () => {
    const next = NS_DEFAULT();
    NS_TYPES.forEach(([k]) => next.map[k] = {customer: $('nm_' + k + '_c').value.trim(), task: $('nm_' + k + '_t').value.trim()});
    next.options = opts.filter(o => o.customer && o.task);
    state.team.forEach(u => {
      const e = Object.assign({nsName: $('ne_' + u.uid + '_n').value.trim()}, keyOpt($('ne_' + u.uid + '_o').value));
      if(e.nsName || e.customer || e.task) next.employees[u.uid] = e;
    });
    try{ await saveNsConfig(next); state.nsCfg = next; closeSheet(); toast('ההגדרות נשמרו ✔︎'); }
    catch(e){ toast('שמירה נכשלה (' + (e.code || '') + ') – עדכנת את כללי Firestore?'); }
  };
}

export async function openNsExport(){
  await refreshNsConfig();
  const rows = adminRows();
  if(!rows.length){ toast('אין שורות לייצוא בסינון הנוכחי'); return; }
  const {from, to} = filterRange();
  const {csv, count, warn} = nsCsv(state.nsCfg, rows);
  const name = `netsuite-time_${from}_${to}.csv`;
  openSheet(nsExportSheet({count, from, to, warn}));
  $('nsSh').onclick = () => shareFile(csvFile(csv, name), 'דיווח שעות ל-NetSuite');
  $('nsDl').onclick = () => downloadFile(csvFile(csv, name));
  if($('nsFix')) $('nsFix').onclick = openNsSettings;
  $('nsX').onclick = closeSheet;
}
