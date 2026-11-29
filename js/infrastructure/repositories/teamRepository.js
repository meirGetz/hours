// Team data for managers and admins. A business admin reads everyone; a manager reads only their subtree.
import { db, getDoc, getDocs, setDoc, deleteDoc, writeBatch, query, where } from '../firebase.js';
import { bizDoc, bizCol, userCol } from './paths.js';
import { str, deepCopy } from '../../core/format.js';
import { cleanMonths } from '../../entities/workDay.js';
import { fixSettings } from '../../entities/settings.js';
import { cleanOrg } from '../../entities/orgTree.js';

export async function loadTeam(isSuper, myUid){
  let people = [], orgMap = {};
  if(isSuper){
    const [us, os] = await Promise.all([getDocs(bizCol('users')), getDocs(bizCol('org'))]);
    os.forEach(o => orgMap[o.id] = o.data());
    people = us.docs.map(d => ({id: d.id, data: d.data()}));
  } else {
    const os = await getDocs(query(bizCol('org'), where('ancestors', 'array-contains', myUid)));
    os.forEach(o => orgMap[o.id] = o.data());
    people = await Promise.all(os.docs.map(async o => { const p = await getDoc(bizDoc('users', o.id)); return {id: o.id, data: p.exists() ? p.data() : {}}; }));
  }
  const team = await Promise.all(people.map(async d => {
    const p = d.data, ds = await getDocs(userCol(d.id, 'data'));
    const mo = {}; let st = null;
    ds.forEach(x => { if(x.id.startsWith('m-')) mo[x.id.slice(2)] = deepCopy(x.data()); else if(x.id === 'settings') st = x.data(); });
    return {uid: d.id, name: str(p.name, 80) || str(p.email, 120) || d.id, email: str(p.email, 120),
      months: cleanMonths(mo), settings: fixSettings(st), org: cleanOrg(orgMap[d.id], str)};
  }));
  return team.sort((a, b) => a.name.localeCompare(b.name, 'he'));
}

/** Writes changed org entries in one batch. changes: [{uid, entry}] */
export async function saveOrgEntries(changes){
  if(!changes.length) return;
  const batch = writeBatch(db);
  changes.forEach(c => batch.set(bizDoc('org', c.uid), c.entry));
  await batch.commit();
}

/* ---- business admins (visible to business admins) ---- */
export async function listAdmins(){ return (await getDocs(bizCol('admins'))).docs.map(d => d.id).sort(); }
export const addAdmin = email => setDoc(bizDoc('admins', email), {role: 'admin'});
export const removeAdmin = email => deleteDoc(bizDoc('admins', email));
