// Admin view: team filters, summaries, Excel / WhatsApp exports. Managers see only their subtree.
import { state } from '../core/state.js';
import { $ } from '../core/dom.js';
import { downloadFile } from '../core/files.js';
import { esc, fmt, fmtD } from '../core/format.js';
import { todayKey, monthOf, monthTitle, monthEnd, dkToDisplay, shiftMonth } from '../core/time.js';
import { userRows, sumRows } from '../services/reportService.js';
import { usedDays, absParts } from '../services/statsService.js';
import { excelCsv, csvFile } from '../services/csvService.js';
import { summaryCard, memberBadges, employeeSection, presenceCard, setPresenceOpen } from '../views/adminView.js';
import { presenceList } from '../services/presenceService.js';
import { loadTeam, watchMonths } from '../infrastructure/repositories/teamRepository.js';
import { waUrl } from '../views/sheets/exportSheets.js';
import { go, onTab, refreshTabs } from '../routes/router.js';

/* ---- filters ---- */
/** Team = the manager and everyone below them at every level */
const inTeam = u => { const t = $('fTeam').value; return !t || u.uid === t || (u.org && u.org.ancestors.includes(t)); };
const selectedUsers = () => { const emp = $('fEmp').value; return state.team.filter(u => inTeam(u) && (!emp || u.uid === emp)); };
export const filterRange = () => ({from: $('fFrom').value, to: $('fTo').value});

function fillEmp(){
  const cur = $('fEmp').value, list = state.team.filter(inTeam);
  $('fEmp').innerHTML = '<option value="">כל העובדים בצוות</option>' + list.map(u => `<option value="${esc(u.uid)}">${esc(u.name)}</option>`).join('');
  if(list.some(u => u.uid === cur)) $('fEmp').value = cur;
}
function setMonthRange(mk){ if(!mk) return; $('fFrom').value = mk + '-01'; $('fTo').value = monthEnd(mk); }
function fillFilters(){
  const team = state.team, curT = $('fTeam').value;
  const below = m => team.filter(u => u.org && u.org.ancestors.includes(m.uid));
  const mgrs = team.filter(m => below(m).length);
  $('fTeam').innerHTML = `<option value="">${state.isSuper ? 'כל הארגון' : 'כל הצוות שלי'}</option>` +
    mgrs.map(m => `<option value="${esc(m.uid)}">הצוות של ${esc(m.name)} (${below(m).length + 1})</option>`).join('');
  // Default to my own team (my subtree) rather than the whole org; a choice made this visit still sticks
  const myTeam = mgrs.some(m => m.uid === state.uid) ? state.uid : '';
  const want = curT || myTeam;
  if([...$('fTeam').options].some(o => o.value === want)) $('fTeam').value = want;
  fillEmp();
  const mks = new Set([monthOf(todayKey())]);
  team.forEach(u => Object.keys(u.months).forEach(k => mks.add(k)));
  const curM = $('fMonth').value;
  $('fMonth').innerHTML = '<option value="">טווח מותאם</option>' + [...mks].sort().reverse().map(k => `<option value="${k}">${monthTitle(k)}</option>`).join('');
  $('fMonth').value = curM || monthOf(todayKey());
  if(!$('fFrom').value) setMonthRange($('fMonth').value);
}

/** Day rows matching the filters, newest first */
export function adminRows(){
  const from = $('fFrom').value || '0000', to = $('fTo').value || '9999', type = $('fType').value, rows = [];
  selectedUsers().forEach(u => rows.push(...userRows(u, from, to, type)));
  return rows.sort((a, b) => b.dk.localeCompare(a.dk) || a.u.name.localeCompare(b.u.name, 'he'));
}

export function renderAdmin(){
  const rows = adminRows(), today = todayKey(), y = today.slice(0, 4), sel = selectedUsers();
  const pending = state.isSuper ? state.team.filter(u => !u.org && u.uid !== state.uid) : [];
  // Pending-approval alert sits at the very top of the admin tab, so it is seen without scrolling
  $('aPending').innerHTML = pending.length
    ? `<button class="pendcard" id="aPend"><span class="big">⏳</span><span>${pending.length === 1 ? 'עובד אחד ממתין לאישור' : pending.length + ' עובדים ממתינים לאישור'}<br><span style="font-weight:400;font-size:13px">לחץ לאישור ושיבוץ בעץ</span></span><span class="arrow">←</span></button>`
    : '';
  if($('aPend')) $('aPend').onclick = () => go('org');
  let h = '';
  if(!state.team.length) h += '<div class="card note" style="text-align:center">עדיין אין משתמשים</div>';
  if(sel.length > 1) h += summaryCard(`כל העובדים (${sel.length})`, sumRows(rows), '', 'all');
  // One section per employee: summary + that employee's days (open when only one employee is shown)
  sel.forEach(u => {
    const used = `🏖️ חופש ${fmtD(usedDays(u.months, 'vac', y + '-01-01', today, u.settings))} · 🤒 מחלה ${fmtD(usedDays(u.months, 'sick', y + '-01-01', today, u.settings))}`;
    const mine = rows.filter(r => r.u === u);
    h += employeeSection(u.uid, summaryCard(`${esc(u.name)}${memberBadges(u, state.team, state.uid)} <span class="note ltr">${esc(u.email)}</span>`, sumRows(mine), `<br>נוצלו מתחילת ${y} – ${used}`), mine, sel.length === 1);
  });
  const body = $('aBody');
  const wasOpen = new Set([...body.querySelectorAll('details.days[open]')].map(d => d.dataset.uid));
  body.innerHTML = h;
  body.querySelectorAll('details.days').forEach(d => { if(wasOpen.has(d.dataset.uid)) d.open = true; });
  body.querySelectorAll('[data-hist]').forEach(b => b.onclick = () => { const [u2, d2] = b.dataset.hist.split('|'); go('history', u2, d2, (state.team.find(x => x.uid === u2) || {}).name); });
  body.querySelectorAll('[data-att]').forEach(b => b.onclick = () => { const [u2, d2] = b.dataset.att.split('|'); go('attachment', u2, d2); });
}

/* ---- present now: live listeners on the current and previous month of every member ---- */
let stopLive = null, liveTimer = null;
export function renderPresence(){
  const box = $('aPresence');
  box.innerHTML = presenceCard(presenceList(state.team.filter(inTeam)));
  box.querySelector('details').ontoggle = e => setPresenceOpen(e.target.open);   // keep it folded across live updates
}
function startLive(){
  stopLive && stopLive();
  const mk = monthOf(todayKey()), prev = shiftMonth(mk, -1);
  stopLive = watchMonths(state.team.map(u => u.uid), [mk, prev], (uid, m, month) => {
    const u = state.team.find(x => x.uid === uid); if(!u) return;
    if(Object.keys(month.days).length) u.months[m] = month; else delete u.months[m];
    renderPresence();
  });
  clearInterval(liveTimer); liveTimer = setInterval(renderPresence, 60000);   // minutes at work
}
function stopLiveUpdates(){ stopLive && stopLive(); stopLive = null; clearInterval(liveTimer); }

export async function openAdmin(refresh){
  try{
    if(refresh || !state.team.length){
      $('aBody').innerHTML = '<div class="note" style="text-align:center;padding:24px">טוען נתונים…</div>';
      state.team = await loadTeam(state.isSuper, state.uid);
    }
    fillFilters(); renderAdmin(); renderPresence(); startLive();
  }catch(e){ $('aBody').innerHTML = `<div class="card note" style="text-align:center">אין הרשאה או שגיאה בטעינה (${esc(e.code || e.message)})</div>`; }
}

function whatsappSummary(){
  const rows = adminRows(), {from, to} = filterRange();
  const L = [`📋 *סיכום שעות ${dkToDisplay(from)} – ${dkToDisplay(to)}*`, '━━━━━━━━━━━━'];
  selectedUsers().forEach(u => {
    const r = sumRows(rows.filter(x => x.u === u));
    const abs = absParts(r.a, false).map(x => `${x.label} ${fmtD(x.n)}`).join(', ');
    L.push(`*${u.name}*: ${fmt(r.total)} (עבודה ${fmt(r.work)}, ${r.days} ימים, מול תקן ${fmt(r.balance, true)})${abs ? ' | ' + abs : ''}`);
  });
  window.open(waUrl(L.join('\n')), '_blank');
}

/** Shows the admin tab and the business-admin-only buttons */
export function showAdminControls(){
  $('tabAdmin').style.display = state.isAdmin ? '' : 'none';
  $('paneAdmin').style.display = state.isAdmin ? '' : 'none';
  ['aNsSet', 'aOrg', 'aAdmins'].forEach(id => $(id).style.display = state.isSuper ? '' : 'none');
  $('aRole').textContent = (state.bizName ? state.bizName + ' · ' : '') +
    (state.isSuper ? 'אדמין העסק – רואה את כל העובדים בעסק' : state.isManager ? 'מנהל – רואה רק את העובדים שתחתיך' : '');
  refreshTabs();
}
export function hideAdmin(){ stopLiveUpdates(); $('tabAdmin').style.display = 'none'; $('paneAdmin').style.display = 'none'; refreshTabs(); }

export function initAdmin(){
  $('aRefresh').onclick = () => openAdmin(true);
  // the admin tab loads its data when it is shown, and stops the live listeners when it is left
  onTab('admin', {enter: () => openAdmin(false), leave: stopLiveUpdates});
  $('fEmp').onchange = renderAdmin; $('fType').onchange = renderAdmin;
  $('fTeam').onchange = () => { fillEmp(); renderAdmin(); renderPresence(); };
  $('fMonth').onchange = () => { setMonthRange($('fMonth').value); renderAdmin(); };
  $('fFrom').onchange = $('fTo').onchange = () => { $('fMonth').value = ''; renderAdmin(); };
  $('aCsv').onclick = () => downloadFile(csvFile(excelCsv(adminRows()), `דיווח-שעות_${$('fFrom').value || 'all'}_${$('fTo').value || ''}.csv`));
  $('aWa').onclick = whatsappSummary;
  $('aOrg').onclick = () => go('org');
  $('aAdmins').onclick = () => go('bizAdmins');
  $('aNs').onclick = () => go('nsExport');
  $('aNsSet').onclick = () => go('nsSettings');
}
