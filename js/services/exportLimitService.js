// Up to 2 CSV exports per week per employee (also enforced in firestore.rules). Admins are not limited.
import { Timestamp } from '../infrastructure/firebase.js';

export const CSV_WEEKLY = 2;
/** Sunday 00:00 UTC of the current local week (must match validExport() in firestore.rules) */
export function weekStartTs(){
  const d = new Date(); d.setDate(d.getDate() - d.getDay());
  return Timestamp.fromDate(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())));
}
export function exportsUsed(doc){
  const ws = weekStartTs();
  return doc && doc.weekStart && doc.weekStart.toMillis() === ws.toMillis() ? (doc.count || 0) : 0;
}
