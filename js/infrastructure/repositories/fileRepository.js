// Sick-note files: users/{uid}/files/{dk}
import { getDoc, setDoc, deleteDoc } from '../firebase.js';
import { userDoc } from './paths.js';
import { todayKey } from '../../core/time.js';

export async function getFile(uid, dk){ const s = await getDoc(userDoc(uid, 'files', dk)); return s.exists() ? s.data() : null; }
export const putFile = (uid, dk, p) => setDoc(userDoc(uid, 'files', dk), {name: p.name, type: p.type, data: p.data, size: p.data.length, at: todayKey()});
export const deleteFile = (uid, dk) => deleteDoc(userDoc(uid, 'files', dk));
