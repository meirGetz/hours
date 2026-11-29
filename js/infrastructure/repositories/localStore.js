// Everything kept in the browser's localStorage. A copy of the user's data is kept per user and business,
// so the app opens instantly and works offline.
import { cleanMonths } from '../../entities/workDay.js';
import { fixSettings, DEFAULT_SETTINGS } from '../../entities/settings.js';
import { LOOK_DEFAULT } from '../../entities/look.js';

const get = k => { try{ return localStorage.getItem(k); }catch(e){ return null; } };
const set = (k, v) => { try{ localStorage.setItem(k, v); }catch(e){} };
const del = k => { try{ localStorage.removeItem(k); }catch(e){} };
const json = (k, def) => { try{ return JSON.parse(get(k) || 'null') ?? def; }catch(e){ return def; } };

/* ---- user data copy ---- */
let LS = 'hours.months', LSS = 'hours.settings';
export function useScope(uid, bid){ LS = 'hours.months.' + uid + '.' + bid; LSS = 'hours.settings.' + uid + '.' + bid; }
export function loadData(){
  let months, settings;
  try{ months = cleanMonths(JSON.parse(get(LS) || '{}')); }catch(e){ months = {}; }
  try{ settings = fixSettings(JSON.parse(get(LSS) || 'null')); }catch(e){ settings = DEFAULT_SETTINGS(); }
  return {months, settings};
}
export function saveData(months, settings){ set(LS, JSON.stringify(months)); set(LSS, JSON.stringify(settings)); }
export const hasSettings = () => !!get(LSS);
/** Removes the user's data copy from this device (important on a shared computer) */
export function clearData(){ del(LS); del(LSS); del(PEND); }

/* ---- project for the next clock-in ---- */
const PEND = 'hours.pendingProj';
export const loadPendingProj = () => json(PEND, null);
export const savePendingProj = p => p ? set(PEND, JSON.stringify(p)) : del(PEND);

/* ---- last chosen business ---- */
export const loadBid = uid => get('hours.bid.' + uid);
export const saveBid = (uid, bid) => set('hours.bid.' + uid, bid);

/* ---- appearance (this device only) ---- */
const LOOK = 'hours.look.v1';
export const loadLook = () => Object.assign({}, LOOK_DEFAULT, json(LOOK, {}));
export const saveLook = l => set(LOOK, JSON.stringify(l));

/* ---- weather state (scene, temperature, chosen city) ---- */
const WX = 'hours.wx.v1';
export const loadWx = () => json(WX, {});
export const saveWx = o => set(WX, JSON.stringify(o));
