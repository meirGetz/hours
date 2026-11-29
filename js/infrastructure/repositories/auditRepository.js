// Change log of a day (read only – nobody can edit or delete it).
import { getDocs, query, where } from '../firebase.js';
import { userCol } from './paths.js';

export async function dayHistory(uid, dk){
  const qs = await getDocs(query(userCol(uid, 'audit'), where('dk', '==', dk)));
  return qs.docs.map(d => d.data()).filter(a => a && a.at).sort((a, b) => a.at.toMillis() - b.at.toMillis());
}
