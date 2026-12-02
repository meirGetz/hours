// Businesses of the user: chip in the header, switching, joining with a code, and the business admins list.
import { state } from '../core/state.js';
import { $, toast, openSheet, closeSheet, sheetEl } from '../core/dom.js';
import { EMAIL_RE } from '../core/format.js';
import { normCode, codeHash, clearPendingJoinCode, pendingJoinCode } from '../entities/joinCode.js';
import { findJoinCode, addMembership } from '../infrastructure/repositories/businessRepository.js';
import { listAdmins, addAdmin, removeAdmin } from '../infrastructure/repositories/teamRepository.js';
import { saveBid } from '../infrastructure/repositories/localStore.js';
import { showLogin } from '../views/statusView.js';
import { switcherSheet, bizAdminsSheet } from '../views/sheets/businessSheets.js';
import { auth } from '../infrastructure/firebase.js';

export function renderBizChip(){
  const b = $('bizBtn'), n = state.bizName;
  b.textContent = '🏢 ' + (n.length > 14 ? n.slice(0, 13) + '…' : n) + ' ▾';
  b.title = n; b.style.display = '';
}

export async function joinWithCode(inputEl, msgEl){
  const c = normCode(inputEl.value), me = auth.currentUser;
  if(c.length !== 12){ msgEl.textContent = 'The code should have 12 characters (letters and digits).'; return; }
  msgEl.textContent = 'Checking…';
  try{
    const h = await codeHash(c), bid = await findJoinCode(h);
    if(!bid){ msgEl.textContent = '❌ Invalid or inactive code.'; return; }
    if(!state.myBiz.some(x => x.id === bid)) await addMembership(me.uid, bid, h);
    saveBid(me.uid, bid);
    clearPendingJoinCode();
    msgEl.textContent = '✅ Joined. Loading…';
    location.reload();
  }catch(e){ msgEl.textContent = '❌ Could not join (' + (e.code || e.message) + ')'; }
}

function switchBiz(bid){ saveBid(auth.currentUser.uid, bid); location.reload(); }

export function openBizSwitcher(){
  openSheet(switcherSheet({list: state.myBiz, bid: state.bid}));
  sheetEl().querySelectorAll('[data-biz]').forEach(b => b.onclick = () => { if(b.dataset.biz !== state.bid) switchBiz(b.dataset.biz); else closeSheet(); });
  $('joinCode2').value = pendingJoinCode();
  $('joinBtn2').onclick = () => joinWithCode($('joinCode2'), $('joinMsg2'));
  $('bzX').onclick = () => { closeSheet(); if(state.blockedMode) showLogin(true); };
}

export async function openBizAdmins(){
  if(!state.isSuper) return;
  let list = [];
  try{ list = await listAdmins(); }catch(e){ toast('אין הרשאה (' + (e.code || '') + ')'); return; }
  openSheet(bizAdminsSheet({bizName: state.bizName, list, me: (state.user && state.user.email || '').toLowerCase()}));
  $('adX').onclick = closeSheet;
  $('adAdd').onclick = async () => {
    const em = $('adNew').value.trim().toLowerCase();
    if(!EMAIL_RE.test(em)){ toast('המייל לא תקין'); return; }
    try{ await addAdmin(em); openBizAdmins(); }catch(e){ toast('נכשל (' + (e.code || '') + ')'); }
  };
  sheetEl().querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => {
    try{ await removeAdmin(b.dataset.rm); openBizAdmins(); }catch(e){ toast('נכשל (' + (e.code || '') + ')'); }
  });
}

export function initBusiness(){
  $('bizBtn').onclick = openBizSwitcher;
  $('switchBtn2').onclick = () => { showLogin(false); openBizSwitcher(); };
  $('joinBtn').onclick = () => joinWithCode($('joinCode'), $('joinMsg'));
  $('joinCode').onkeydown = e => { if(e.key === 'Enter') joinWithCode($('joinCode'), $('joinMsg')); };
}
