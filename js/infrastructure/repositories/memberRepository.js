// The signed-in user inside a business: profile, approval (org entry), roles and the export counter.
import { getDoc, getDocs, setDoc, onSnapshot, query, where, limit } from '../firebase.js';
import { bizDoc, bizCol, userDoc } from './paths.js';
import { str } from '../../core/format.js';
import { todayKey } from '../../core/time.js';

const lower = e => (e || '').toLowerCase();

/** Updates name / email / last seen (the admin list shows these) */
export const touchProfile = (uid, user) =>
  setDoc(userDoc(uid), {name: user.displayName || '', email: lower(user.email), lastSeen: todayKey()}, {merge: true}).catch(() => {});

/** null when not readable, otherwise {exists, blocked} */
export async function getOrgEntry(uid){
  try{ const o = await getDoc(bizDoc('org', uid)); return {exists: o.exists(), blocked: o.exists() && o.data().blocked === true}; }
  catch(e){ return null; }
}
/** A business admin approves themself (top of the tree) */
export const createOwnOrgEntry = user =>
  setDoc(bizDoc('org', user.uid), {manager: '', ancestors: [], blocked: false, name: str(user.displayName || user.email || '', 80)}).catch(() => {});
/** Fires once the user gets approved */
export const watchApproval = (uid, onApproved) => onSnapshot(bizDoc('org', uid), snap => { if(snap.exists()) onApproved(); }, () => {});

export async function isBizAdmin(email){ try{ return (await getDoc(bizDoc('admins', lower(email)))).exists(); }catch(e){ return false; } }
export async function isManager(uid){
  try{ return !(await getDocs(query(bizCol('org'), where('ancestors', 'array-contains', uid), limit(1)))).empty; }catch(e){ return false; }
}

export async function loadExportsDoc(uid){ try{ const s = await getDoc(userDoc(uid, 'meta', 'exports')); return s.exists() ? s.data() : null; }catch(e){ return undefined; } }
export const saveExportsDoc = (uid, data) => setDoc(userDoc(uid, 'meta', 'exports'), data);
