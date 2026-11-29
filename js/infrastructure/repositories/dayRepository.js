// The user's months and settings: data/m-YYYY-MM and data/settings.
// Every change to a day is written together with an audit entry in one batch (firestore.rules require it).
import { db, setDoc, onSnapshot, writeBatch, serverTimestamp, doc } from '../firebase.js';
import { userDoc, userCol } from './paths.js';
import { str, deepCopy } from '../../core/format.js';

/** Saves a whole month + one audit entry. Returns the commit promise. */
export function saveMonthWithAudit(uid, mk, days, entry){
  const aRef = doc(userCol(uid, 'audit'));
  const batch = writeBatch(db);
  batch.set(aRef, {at: serverTimestamp(), by: uid, dk: entry.dk, action: str(entry.action || 'edit', 20), before: entry.before, after: entry.after});
  batch.set(userDoc(uid, 'data', 'm-' + mk), {days: deepCopy(days), lastAudit: aRef.id});
  return batch.commit();
}

export const saveSettings = (uid, data) => setDoc(userDoc(uid, 'data', 'settings'), deepCopy(data));

/** Live updates of the user's data. onData({months, settings|null, meta}) */
export function watchUserData(uid, onData, onError){
  return onSnapshot(userCol(uid, 'data'), {includeMetadataChanges: true}, snap => {
    const months = {}; let settings = null;
    snap.docs.forEach(d => {
      if(d.id.startsWith('m-')) months[d.id.slice(2)] = deepCopy(d.data());
      else if(d.id === 'settings') settings = deepCopy(d.data());
    });
    onData({months, settings, fromCache: snap.metadata.fromCache, pending: snap.metadata.hasPendingWrites, empty: snap.empty});
  }, onError);
}
