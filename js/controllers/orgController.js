// Org tree and blocking (business admin only): approve / reject new members, set managers, block.
import { state } from '../core/state.js';
import { $, toast, openSheet, setSheet, closeSheet, sheetEl } from '../core/dom.js';
import { treeOrder, computeAncestors } from '../entities/orgTree.js';
import { saveOrgEntries } from '../infrastructure/repositories/teamRepository.js';
import { orgSheet } from '../views/sheets/orgSheet.js';
import { renderAdmin } from './adminController.js';

export function openOrg(){
  const team = state.team, me = state.uid;
  const st = {};
  team.forEach(u => st[u.uid] = {manager: (u.org && u.org.manager) || '', blocked: !!(u.org && u.org.blocked), approved: !!u.org || u.uid === me});
  const managerOf = id => st[id] && st[id].manager;
  const byId = Object.fromEntries(team.map(u => [u.uid, u]));

  function draw(){
    setSheet(orgSheet({rows: treeOrder(team, managerOf), st, team, myUid: me}));
    const sh = sheetEl();
    sh.querySelectorAll('[data-mgr]').forEach(sel => sel.onchange = () => { st[sel.dataset.mgr].manager = sel.value; st[sel.dataset.mgr].approved = true; draw(); });
    sh.querySelectorAll('[data-apr]').forEach(b => b.onclick = () => { st[b.dataset.apr].approved = true; st[b.dataset.apr].blocked = false; draw(); });
    sh.querySelectorAll('[data-rej]').forEach(b => b.onclick = () => { st[b.dataset.rej].approved = true; st[b.dataset.rej].blocked = true; draw(); });
    sh.querySelectorAll('[data-blk]').forEach(cb => cb.onchange = () => { st[cb.dataset.blk].blocked = cb.checked; draw(); });
    $('orgX').onclick = closeSheet;
    $('orgSave').onclick = save;
  }

  async function save(){
    let anc;
    try{ anc = computeAncestors(team, managerOf); }catch(e){ $('orgErr').textContent = e.message; return; }
    if(st[me]) st[me].blocked = false;   // you can never block yourself
    const changes = [];
    team.forEach(u => {
      if(!st[u.uid].approved) return;      // pending members get no entry and stay blocked
      const next = {manager: byId[st[u.uid].manager] ? st[u.uid].manager : '', ancestors: anc[u.uid], blocked: st[u.uid].blocked, name: u.name.slice(0, 80)};
      const cur = u.org ? {manager: u.org.manager || '', ancestors: u.org.ancestors || [], blocked: !!u.org.blocked, name: u.name.slice(0, 80)} : null;
      if(!cur || JSON.stringify(cur) !== JSON.stringify(next)) changes.push({uid: u.uid, entry: next, u});
    });
    try{
      await saveOrgEntries(changes);
      changes.forEach(c => c.u.org = c.entry);
      closeSheet(); renderAdmin(); toast(changes.length ? `המבנה נשמר ✔︎ (${changes.length} עדכונים)` : 'אין שינויים');
    }catch(e){ $('orgErr').textContent = '⚠️ השמירה נכשלה (' + (e.code || '') + ') – עדכנת את כללי Firestore?'; }
  }

  openSheet(''); draw();
}
