// Platform owner: create businesses, join codes, open / close joining, deactivate, add admins, migrate old data.
// The owner never sees the reports of a business.
import { state } from '../core/state.js';
import { $, toast, openSheet, setSheet, closeSheet, sheetEl } from '../core/dom.js';
import { esc, EMAIL_RE } from '../core/format.js';
import { genCode, codeHash, joinMessage } from '../entities/joinCode.js';
import { listBusinesses, hasLegacyData, createBusiness, replaceCode, setJoinOpen, setActive, addBusinessAdmin, getOwnerCode } from '../infrastructure/repositories/businessRepository.js';
import { migrateLegacy } from '../infrastructure/repositories/migrationRepository.js';
import { showLogin } from '../views/statusView.js';
import { loading } from '../views/partials.js';
import { ownerSheet, codeOnceSheet } from '../views/sheets/ownerSheets.js';
import { waUrl } from '../views/sheets/exportSheets.js';

const fail = e => toast('נכשל (' + (e.code || '') + ')');

/** The code is created in the browser, shown once, and stored only as a hash */
function showCodeOnce(name, code){
  openSheet(codeOnceSheet({name, code}));
  const msg = joinMessage(name, code);
  $('cWa').onclick = () => window.open(waUrl(msg), '_blank');
  $('cCopy').onclick = async () => { try{ await navigator.clipboard.writeText(code); toast('הקוד הועתק ✔︎'); }catch(e){ toast('סמן והעתק ידנית'); } };
  // Mail, SMS, or any other app the phone offers; falls back to copying the message
  $('cShare').onclick = async () => {
    try{ if(navigator.share){ await navigator.share({text: msg}); return; } }catch(e){ if(e && e.name === 'AbortError') return; }
    try{ await navigator.clipboard.writeText(msg); toast('ההודעה הועתקה – הדבק אותה במייל או ב-SMS'); }catch(e){ toast('העתק את הקוד ידנית'); }
  };
  $('cDone').onclick = () => { sheetEl().innerHTML = ''; openOwner(); };
}

export async function openOwner(){
  if(!state.isPlatform) return;
  openSheet(loading('🏛️ ניהול עסקים'));
  let list = [];
  try{ list = await listBusinesses(); }
  catch(e){ setSheet(`<h3>🏛️ ניהול עסקים</h3><div class="hint" style="color:var(--out)">אין הרשאה (${esc(e.code || '')}) – עדכנת את כללי Firestore?</div>`); return; }
  const legacy = await hasLegacyData();
  list.sort((a, b) => a.name.localeCompare(b.name, 'he'));
  setSheet(ownerSheet({list, legacy}));
  const sh = sheetEl(), find = id => list.find(b => b.id === id);

  $('owX').onclick = () => { closeSheet(); if(state.blockedMode) showLogin(true); };
  $('nbGo').onclick = async () => {
    const name = $('nbName').value.trim().slice(0, 80), em = $('nbAdmin').value.trim().toLowerCase();
    if(!name){ $('nbMsg').textContent = 'צריך שם לעסק'; return; }
    if(em && !EMAIL_RE.test(em)){ $('nbMsg').textContent = 'המייל לא תקין'; return; }
    try{ const code = genCode(); await createBusiness(name, em, await codeHash(code), code); showCodeOnce(name, code); }
    catch(e){ $('nbMsg').textContent = 'היצירה נכשלה (' + (e.code || '') + ')'; }
  };
  sh.querySelectorAll('[data-code]').forEach(btn => btn.onclick = async () => {
    try{ const b = find(btn.dataset.code), code = genCode(); await replaceCode(b, await codeHash(code), code); showCodeOnce(b.name, code); }catch(e){ fail(e); }
  });
  // "צרף עובד": show the saved code's invite again, without replacing it (legacy businesses: make one now)
  sh.querySelectorAll('[data-add]').forEach(btn => btn.onclick = async () => {
    const b = find(btn.dataset.add);
    if(!b.active){ toast('העסק מושבת – הפעל אותו קודם'); return; }
    try{
      let code = await getOwnerCode(b.id);
      if(!code){ code = genCode(); await replaceCode(b, await codeHash(code), code); }
      showCodeOnce(b.name, code);
    }catch(e){ fail(e); }
  });
  sh.querySelectorAll('[data-tog]').forEach(btn => btn.onclick = async () => {
    const b = find(btn.dataset.tog);
    if(!b.active){ toast('העסק מושבת – הפעל אותו קודם'); return; }
    try{ await setJoinOpen(b, !b.joinOpen); openOwner(); }catch(e){ fail(e); }
  });
  // Deactivation needs a second tap
  sh.querySelectorAll('[data-act]').forEach(btn => {
    let armed = false;
    btn.onclick = async () => {
      const b = find(btn.dataset.act);
      if(b.active && !armed){ armed = true; btn.textContent = `לחץ שוב לאישור השבתת "${b.name}"`; btn.classList.add('armed'); return; }
      try{ await setActive(b, !b.active); toast(b.active ? '⏸️ העסק הושבת' : '▶️ העסק הופעל מחדש'); openOwner(); }catch(e){ fail(e); }
    };
  });
  sh.querySelectorAll('[data-adm]').forEach(btn => btn.onclick = async () => {
    const em = sh.querySelector(`[data-adm-in="${btn.dataset.adm}"]`).value.trim().toLowerCase();
    if(!EMAIL_RE.test(em)){ toast('המייל לא תקין'); return; }
    try{ await addBusinessAdmin(btn.dataset.adm, em); toast('האדמין נוסף ✔︎'); openOwner(); }catch(e){ fail(e); }
  });
  if($('migGo')) $('migGo').onclick = async () => {
    $('migGo').disabled = true; $('migMsg').textContent = '⏳ מעביר…';
    try{ const n = await migrateLegacy($('migTo').value, m => $('migMsg').textContent = m); $('migMsg').textContent = `✅ הועברו ${n} עובדים. אפשר לעבור לעסק ולבדוק.`; }
    catch(e){ $('migMsg').textContent = '⚠️ ההעברה נעצרה (' + (e.code || e.message) + ') – אפשר להריץ שוב.'; $('migGo').disabled = false; }
  };
}

export function initOwner(){
  $('ownerBtn').onclick = openOwner;
  $('ownerBtn2').onclick = () => { showLogin(false); openOwner(); };
}
