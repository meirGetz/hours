// Single source of truth for the running app. Controllers change it; views only read it.
import { DEFAULT_SETTINGS } from '../entities/settings.js';
import { NS_DEFAULT } from '../entities/netsuiteConfig.js';
import { monthOf, todayKey } from './time.js';

export const state = {
  // session
  user: null,          // Firebase user (signed in, even when not approved)
  uid: null,           // set only when the user may report hours in the current business
  isPlatform: false,   // platform owner (/admins/{email})
  // business
  bid: null, bizName: '', myBiz: [],
  isSuper: false, isManager: false,
  get isAdmin(){ return this.isSuper || this.isManager; },
  blockedMode: false,  // login screen shows a message instead of the app
  // data of the signed-in user
  months: {},          // { 'YYYY-MM': { days: { 'YYYY-MM-DD': Day } } }
  settings: DEFAULT_SETTINGS(),
  dataReady: false,    // true once the server answered (main button is locked until then)
  // UI
  viewMonth: monthOf(todayKey()),
  pendingProj: null,   // project chosen for the next clock-in
  // admin
  team: [],
  nsCfg: NS_DEFAULT(),
  exportsDoc: null
};

export function resetUserData(){
  state.months = {};
  state.settings = DEFAULT_SETTINGS();
}
