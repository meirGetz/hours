// Firebase connection. All Firestore/Auth functions the app uses are re-exported from here,
// so the SDK version is set in exactly one place.
import { firebaseConfig } from '../../config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, setDoc, getDoc, getDocs, deleteDoc, updateDoc, collection, onSnapshot, terminate, clearIndexedDbPersistence, Timestamp, query, where, limit, writeBatch, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

export { GoogleAuthProvider, signInWithPopup, signInWithRedirect, onAuthStateChanged, signOut,
  doc, setDoc, getDoc, getDocs, deleteDoc, updateDoc, collection, onSnapshot, Timestamp, query, where, limit, writeBatch, serverTimestamp };

export const configured = !!(firebaseConfig && firebaseConfig.apiKey && !/הדבק|PASTE/.test(firebaseConfig.apiKey));
export let db = null;
export let auth = null;

export function initFirebase(){
  if(!configured) return false;
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  // Offline cache: writes are saved locally first and synced when there is a connection
  try{ db = initializeFirestore(app, {localCache: persistentLocalCache({tabManager: persistentMultipleTabManager()})}); }
  catch(e){ db = initializeFirestore(app, {}); }
  return true;
}

/** Stops Firestore and wipes its offline cache from this device (used on sign-out) */
export async function clearOfflineCache(){
  try{ await terminate(db); await clearIndexedDbPersistence(db); }catch(e){}
}
