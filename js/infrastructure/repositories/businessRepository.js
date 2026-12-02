// Businesses, memberships and join codes (top-level collections).
import { db, getDoc, getDocs, setDoc, updateDoc, writeBatch, query, where, limit, collection, doc } from '../firebase.js';
import { rootDoc, rootCol } from './paths.js';
import { str } from '../../core/format.js';
import { todayKey } from '../../core/time.js';

/** Platform owner = listed in /admins/{email} (managed only in the Firebase console) */
export async function isPlatformOwner(email){ try{ return (await getDoc(rootDoc('admins', (email || '').toLowerCase()))).exists(); }catch(e){ return false; } }

/** Businesses the user joined: [{id, name, active}] */
export async function loadMyBusinesses(uid){
  try{
    const ms = await getDocs(query(rootCol('memberships'), where('uid', '==', uid)));
    const list = await Promise.all(ms.docs.map(async m => {
      const b = str(m.data().bid, 64); let name = b, active = true;
      try{ const bs = await getDoc(rootDoc('businesses', b)); if(bs.exists()){ name = str(bs.data().name, 80) || b; active = bs.data().active !== false; } }catch(e){}
      return {id: b, name, active};
    }));
    return list.filter(x => x.id).sort((a, b) => a.name.localeCompare(b.name, 'he'));
  }catch(e){ return []; }
}

/** The business of an active join code, or null */
export async function findJoinCode(hash){
  const js = await getDoc(rootDoc('joinCodes', hash));
  return js.exists() && js.data().active === true ? js.data().bid : null;
}
export const addMembership = (uid, bid, hash) => setDoc(rootDoc('memberships', uid + '_' + bid), {uid, bid, code: hash, at: todayKey()});

/* ---- platform owner only ---- */
export async function listBusinesses(){
  return (await getDocs(rootCol('businesses'))).docs.map(d => ({id: d.id, name: str(d.data().name, 80), createdAt: str(d.data().createdAt, 10),
    joinOpen: d.data().joinOpen !== false, active: d.data().active !== false}));
}
/** True while data of the old single-business version still exists */
export async function hasLegacyData(){ try{ return !(await getDocs(query(rootCol('users'), limit(1)))).empty; }catch(e){ return false; } }

export async function createBusiness(name, adminEmail, hash, code){
  const bref = doc(collection(db, 'businesses'));
  const batch = writeBatch(db);
  batch.set(bref, {name, createdAt: todayKey(), joinOpen: true, migration: false, active: true});
  batch.set(rootDoc('ownerData', bref.id), {codeHash: hash, code});   // code lives only here, readable only by the platform owner
  batch.set(rootDoc('joinCodes', hash), {bid: bref.id, active: true});
  if(adminEmail) batch.set(rootDoc('businesses', bref.id, 'admins', adminEmail), {role: 'admin'});
  await batch.commit();
  return bref.id;
}
async function codeHashOf(bid){ const od = await getDoc(rootDoc('ownerData', bid)); return od.exists() ? od.data().codeHash : null; }
/** Replaces the join code (members who already joined are not affected) */
export async function replaceCode(b, hash, code){
  const old = await codeHashOf(b.id);
  const batch = writeBatch(db);
  if(old) batch.delete(rootDoc('joinCodes', old));
  batch.set(rootDoc('joinCodes', hash), {bid: b.id, active: b.joinOpen !== false});
  batch.set(rootDoc('ownerData', b.id), {codeHash: hash, code});
  await batch.commit();
}
/** The current join code of a business, for re-sending an invite (owner-only; '' for businesses created before codes were saved) */
export async function getOwnerCode(bid){ const od = await getDoc(rootDoc('ownerData', bid)); return od.exists() ? (od.data().code || '') : ''; }
export async function setJoinOpen(b, open){
  const h = await codeHashOf(b.id);
  const batch = writeBatch(db);
  batch.update(rootDoc('businesses', b.id), {joinOpen: open});
  if(h) batch.update(rootDoc('joinCodes', h), {active: open});
  await batch.commit();
}
/** Deactivation keeps all data; the code stops working and joining stays closed after reactivation */
export async function setActive(b, active){
  const h = await codeHashOf(b.id);
  const batch = writeBatch(db);
  batch.update(rootDoc('businesses', b.id), active ? {active: true} : {active: false, joinOpen: false});
  if(!active && h) batch.update(rootDoc('joinCodes', h), {active: false});
  await batch.commit();
}
export const addBusinessAdmin = (bid, email) => setDoc(rootDoc('businesses', bid, 'admins', email), {role: 'admin'});
export const setMigrationFlag = (bid, on) => updateDoc(rootDoc('businesses', bid), {migration: on});
