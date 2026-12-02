// Sign-in and the decision of what the user may see:
//   not signed in → login · no business → join screen · business deactivated / user blocked / not approved yet → message
//   approved → the app, with live sync of the user's data.
import { state, resetUserData } from '../core/state.js';
import { $ } from '../core/dom.js';
import { pendingJoinCode } from '../entities/joinCode.js';
import { esc } from '../core/format.js';
import { auth, initFirebase, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signOut, clearOfflineCache } from '../infrastructure/firebase.js';
import { fixSettings } from '../entities/settings.js';
import { cleanMonths } from '../entities/workDay.js';
import { isPlatformOwner, loadMyBusinesses } from '../infrastructure/repositories/businessRepository.js';
import { getOrgEntry, createOwnOrgEntry, watchApproval, isBizAdmin, isManager, touchProfile } from '../infrastructure/repositories/memberRepository.js';
import { watchUserData } from '../infrastructure/repositories/dayRepository.js';
import { useScope, loadData, saveData, hasSettings, loadBid, clearData } from '../infrastructure/repositories/localStore.js';
import { persistSettings } from '../services/dayService.js';
import { render } from '../views/appView.js';
import { setSync, showLogin } from '../views/statusView.js';
import { renderBizChip } from './businessController.js';
import { showAdminControls, hideAdmin } from './adminController.js';
import { refreshNsConfig } from './netsuiteController.js';
import { runPendingToggle } from './clockController.js';

import { logger } from '../core/logger.js';
const log = logger('auth');

const LOGIN_TEXT = 'התחבר עם חשבון Google, והדיווחים שלך יישמרו בענן בכל מכשיר ולתמיד.';
const OFFLINE_MS = 8000;
let unsubData = null, unsubPending = null, readyTimer = null;

const show = (id, v) => { $(id).style.display = v ? '' : 'none'; };

/** Login screen with a message (instead of the app). Sign-in button becomes sign-out. */
function blockWith(html, {signOutLabel = 'Sign out', switchBtn = false, ownerBtn = false} = {}){
  log.info('blocked screen', {bid: state.bid});
  state.blockedMode = true;
  $('loginTxt').innerHTML = html;
  show('switchBtn2', switchBtn); show('ownerBtn2', ownerBtn);
  $('gBtn').textContent = signOutLabel; show('gBtn', true);
  state.months = {}; render(); setSync(''); showLogin(true);
}

function signedOut(){
  log.info('signed out');
  state.dataReady = false; clearTimeout(readyTimer);
  Object.assign(state, {bid: null, myBiz: [], isPlatform: false, uid: null, user: null, isSuper: false, isManager: false, team: []});
  ['bizBtn', 'ownerBtn', 'joinBox', 'ownerBtn2', 'switchBtn2'].forEach(id => show(id, false));
  $('loginTxt').textContent = LOGIN_TEXT;
  hideAdmin();
  resetUserData(); render(); setSync(''); showLogin(true);
}

function showJoinScreen(user){
  log.info('join screen');
  state.blockedMode = true;
  $('loginTxt').innerHTML = '<div dir="ltr"><b>🏢 Join your business</b><br>Enter the business code you received from your administrator.</div>';
  $('loginErr').innerHTML = `<span class="ltr">${esc(user.email || '')}</span>`;
  // If the employee arrived via an invite link (?join=CODE), the code is already filled in — they just tap Join
  const pj = pendingJoinCode();
  show('joinBox', true); $('joinCode').value = pj; $('joinMsg').textContent = pj ? '✓ הקוד מולא מהקישור – לחצ/י להצטרפות' : '';
  show('ownerBtn2', state.isPlatform);
  $('gBtn').textContent = 'Sign out'; show('gBtn', true);
  state.months = {}; render(); setSync(''); showLogin(true);
}

/** Last used business if still active, otherwise the first active one */
function pickBusiness(uid){
  const saved = loadBid(uid), list = state.myBiz, act = list.filter(x => x.active);
  if(act.some(x => x.id === saved)) return saved;
  if(act[0]) return act[0].id;
  if(list.some(x => x.id === saved)) return saved;
  return list[0] ? list[0].id : null;
}

async function checkRoles(user, superNow){
  state.isSuper = superNow;
  state.isManager = state.isSuper ? false : await isManager(user.uid);
  log.info('roles', {isSuper: state.isSuper, isManager: state.isManager});
  showAdminControls();
}

/** Live sync of the user's data. The main button stays locked until the server answers (or 8 s offline). */
function startSync(){
  setSync('⏳ מסתנכרן…');
  let first = true;
  state.dataReady = false; clearTimeout(readyTimer);
  readyTimer = setTimeout(() => {
    if(!state.dataReady){ log.warn('offline: showing device copy'); state.dataReady = true; setSync('📴 מציג נתונים שמורים – יתעדכן כשיהיה חיבור'); render(); runPendingToggle(); }
  }, OFFLINE_MS);
  unsubData = watchUserData(state.uid, ({months, settings, fromCache, pending, empty}) => {
    log.info('snapshot', {fromCache, pending, months: Object.keys(months).length});
    if(!fromCache){ state.dataReady = true; clearTimeout(readyTimer); }
    if(fromCache && empty && first){ setSync('📴 אין חיבור – יסונכרן אחר כך'); return; }
    if(first && !fromCache){
      first = false;
      // First sign-in on a device that already had settings: upload them
      if(!settings && hasSettings()){ settings = state.settings; persistSettings(); }
    }
    state.months = cleanMonths(months);
    if(settings) state.settings = fixSettings(settings);
    saveData(state.months, state.settings);
    setSync(fromCache ? '📴 אין חיבור – יסונכרן אחר כך' : (pending ? '⏳ שומר…' : '☁️ שמור בענן'));
    render();
    runPendingToggle();
  }, err => { log.error('sync error', {code: err.code}); setSync('⚠️ ' + (err.code || 'שגיאת חיבור')); });
}

async function onUser(user){
  if(unsubData){ unsubData(); unsubData = null; }
  state.blockedMode = false; $('gBtn').textContent = 'התחברות עם Google';
  if(unsubPending && !user){ unsubPending(); unsubPending = null; }
  if(!user) return signedOut();

  // Platform owner, and the businesses the user joined
  state.uid = null; state.user = user;
  ['joinBox', 'ownerBtn2', 'switchBtn2'].forEach(id => show(id, false));
  // Independent checks run in parallel: every Firestore round trip saved shortens the start
  const [isPlatform, myBiz] = await Promise.all([isPlatformOwner(user.email), loadMyBusinesses(user.uid)]);
  state.isPlatform = isPlatform;
  show('ownerBtn', state.isPlatform);
  state.myBiz = myBiz;
  state.bid = pickBusiness(user.uid);
  log.info('user', {uid: user.uid, isPlatform: state.isPlatform, businesses: state.myBiz.length, bid: state.bid});
  if(!state.bid) return showJoinScreen(user);
  const biz = state.myBiz.find(x => x.id === state.bid) || {};
  state.bizName = biz.name || '';
  renderBizChip();

  if(!biz.active) return blockWith(`<b>⏸️ העסק "${esc(state.bizName)}" הושבת</b><br>לפרטים פנה למנהל.<div dir="ltr" style="margin-top:6px">This business has been deactivated.</div>`,
    {switchBtn: true, ownerBtn: state.isPlatform});

  const [org, superNow] = await Promise.all([getOrgEntry(user.uid), isBizAdmin(user.email)]);
  if(org && org.blocked){
    $('loginTxt').textContent = '';
    blockWith(esc('⛔ החשבון שלך חסום בעסק "' + state.bizName + '". לפרטים פנה למנהל.'), {signOutLabel: 'התנתקות', switchBtn: state.myBiz.length > 1});
    return;
  }
  // A business admin without an org entry approves themself
  if(org && !org.exists && superNow) await createOwnOrgEntry(user);
  // A new user waits for an admin to approve and place them in the tree
  if(org && !org.exists && !superNow){
    touchProfile(user.uid, user);
    blockWith('<div dir="ltr"><b>⏳ Waiting for admin approval</b><br>Business: <b>' + esc(state.bizName) + '</b><br>Your account was created successfully. An administrator needs to approve you and assign you to your team before you can start reporting hours. This page will open automatically once you are approved.</div>',
      {switchBtn: true});
    $('loginErr').innerHTML = `<span class="ltr">${esc(user.email || '')}</span>`;
    if(unsubPending) unsubPending();
    unsubPending = watchApproval(user.uid, () => location.reload());
    return;
  }

  // Approved → the app
  log.info('approved', {bid: state.bid});
  if(unsubPending){ unsubPending(); unsubPending = null; }
  $('loginErr').textContent = '';
  $('loginTxt').textContent = LOGIN_TEXT;
  state.uid = user.uid;
  touchProfile(state.uid, user);
  checkRoles(user, superNow);
  refreshNsConfig().then(render);
  useScope(state.uid, state.bid);
  Object.assign(state, loadData());
  showLogin(false); render();
  startSync();
}

async function signInClick(){
  if(state.blockedMode){ await signOut(auth); location.reload(); return; }
  $('loginErr').textContent = '';
  const p = new GoogleAuthProvider();
  p.setCustomParameters({prompt: 'select_account'});
  try{ await signInWithPopup(auth, p); }
  catch(e){
    if(['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) return signInWithRedirect(auth, p);
    if(e.code !== 'auth/popup-closed-by-user') $('loginErr').textContent = 'ההתחברות נכשלה (' + (e.code || e.message) + ')';
  }
}

/** Signs out and removes every local copy of the data (important on a shared computer) */
export async function signOutAndWipe(){
  clearData();
  await signOut(auth);
  await clearOfflineCache();
  location.reload();
}

export function initAuth(){
  $('gBtn').onclick = signInClick;
  if(!initFirebase()){
    $('loginTxt').textContent = 'האפליקציה עוד לא חוברה ל-Firebase: צריך למלא את הקובץ config.js.';
    show('gBtn', false);
    showLogin(true);
    return;
  }
  onAuthStateChanged(auth, onUser);
}
