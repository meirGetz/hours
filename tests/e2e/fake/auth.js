const G = globalThis;
const auth = {currentUser: null};
const subs = [];
export const getAuth = () => auth;
export class GoogleAuthProvider { setCustomParameters(){} }
function setUser(u){ auth.currentUser = u; subs.forEach(cb => cb(u)); }
export function onAuthStateChanged(a, cb){ subs.push(cb); setTimeout(() => { auth.currentUser = G.__user || null; cb(auth.currentUser); }, 10); return () => {}; }
export async function signInWithPopup(){ setUser(G.__loginAs || G.__user); }
export async function signInWithRedirect(){ setUser(G.__loginAs || G.__user); }
export async function signOut(){ G.__user = null; setUser(null); }
