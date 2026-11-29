// One-time copy from the old single-business version into a business (platform owner only).
// Copies, never deletes. While running, the business has migration=true – only then the rules let the owner write there.
import { db, getDoc, getDocs, setDoc, serverTimestamp, doc, collection } from '../firebase.js';
import { setMigrationFlag } from './businessRepository.js';
import { str, deepCopy } from '../../core/format.js';
import { todayKey } from '../../core/time.js';
import { cleanMonth } from '../../entities/workDay.js';
import { fixSettings, settingsDoc } from '../../entities/settings.js';
import { cleanOrg } from '../../entities/orgTree.js';

export async function migrateLegacy(target, progress){
  const B = ['businesses', target];
  const at = (...p) => doc(db, ...B, ...p);
  await setMigrationFlag(target, true);
  try{
    const us = await getDocs(collection(db, 'users'));
    let n = 0;
    for(const u of us.docs){
      n++; progress && progress(`⏳ עובד ${n} מתוך ${us.size}…`);
      const p = u.data();
      await setDoc(at('users', u.id), {name: str(p.name, 80), email: str(p.email, 120).toLowerCase(), lastSeen: str(p.lastSeen, 10)});
      const mref = doc(db, 'memberships', u.id + '_' + target);
      if(!(await getDoc(mref)).exists()) await setDoc(mref, {uid: u.id, bid: target, code: 'migrated', at: todayKey()});
      for(const d of (await getDocs(collection(db, 'users', u.id, 'data'))).docs){
        if(d.id === 'settings') await setDoc(at('users', u.id, 'data', 'settings'), settingsDoc(fixSettings(d.data())));
        else if(/^m-\d{4}-\d{2}$/.test(d.id)){
          const days = cleanMonth(d.data()).days;
          await setDoc(at('users', u.id, 'data', d.id), {days});
          // Audit baseline: every existing day is logged once as "imported" (also when run again)
          for(const dk of Object.keys(days)){
            const aref = at('users', u.id, 'audit', 'import-' + dk);
            if(!(await getDoc(aref)).exists()) await setDoc(aref, {at: serverTimestamp(), by: 'import', dk, action: 'import', before: null, after: days[dk]});
          }
        }
      }
      for(const f of (await getDocs(collection(db, 'users', u.id, 'files'))).docs){
        const x = f.data();
        if(/^\d{4}-\d{2}-\d{2}$/.test(f.id) && typeof x.data === 'string')
          await setDoc(at('users', u.id, 'files', f.id), {name: str(x.name, 120), type: x.type === 'application/pdf' ? 'application/pdf' : 'image/jpeg', data: x.data, size: x.data.length, at: str(x.at, 10)});
      }
    }
    progress && progress('⏳ עץ ארגוני והגדרות…');
    for(const o of (await getDocs(collection(db, 'org'))).docs){
      await setDoc(at('org', o.id), {...cleanOrg(o.data(), str), name: str(o.data().name, 80)});
    }
    const cs = await getDoc(doc(db, 'config', 'netsuite'));
    if(cs.exists()) await setDoc(at('config', 'netsuite'), deepCopy(cs.data()));
    return us.size;
  } finally {
    await setMigrationFlag(target, false).catch(() => {});
  }
}
