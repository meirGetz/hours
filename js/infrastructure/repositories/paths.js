// Firestore paths. Everything of a business lives under businesses/{bid}.
import { state } from '../../core/state.js';
import { db, doc, collection } from '../firebase.js';

export function biz(){ if(!state.bid) throw new Error('no business selected'); return ['businesses', state.bid]; }
export const bizDoc = (...p) => doc(db, ...biz(), ...p);
export const bizCol = (...p) => collection(db, ...biz(), ...p);
export const userDoc = (uid, ...p) => bizDoc('users', uid, ...p);
export const userCol = (uid, ...p) => bizCol('users', uid, ...p);
export const rootDoc = (...p) => doc(db, ...p);
export const rootCol = (...p) => collection(db, ...p);
