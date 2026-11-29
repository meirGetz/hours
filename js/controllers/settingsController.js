// User settings: daily standard, NetSuite defaults, sign-out, backup.
import { state } from '../core/state.js';
import { $, toast, openSheet, closeSheet } from '../core/dom.js';
import { num } from '../core/format.js';
import { fixSettings } from '../entities/settings.js';
import { keyOpt } from '../entities/project.js';
import { allOptions } from '../services/netsuiteService.js';
import { persistSettings } from '../services/dayService.js';
import { render } from '../views/appView.js';
import { settingsSheet } from '../views/sheets/settingsSheet.js';
import { go } from '../routes/router.js';
import { signOutAndWipe } from './authController.js';

export function openSettings(){
  openSheet(settingsSheet({s: state.settings, email: state.user && state.user.email || '', options: allOptions(state.nsCfg, state.settings)}));
  $('sCancel').onclick = closeSheet;
  $('fullBk').onclick = () => go('export', null);
  $('lookBtn').onclick = () => go('look');
  $('sRestore').onclick = () => go('restore');
  $('logout').onclick = () => { closeSheet(); signOutAndWipe(); };
  $('sSave').onclick = () => {
    const nsUser = Object.assign({name: $('nsuName').value.trim()}, keyOpt($('nsuOpt').value));
    state.settings = fixSettings({std: num($('sStd').value) ?? 9, thu: num($('sThu').value) ?? 8.5, nsUser});
    persistSettings(); closeSheet(); render(); toast('ההגדרות נשמרו ✔︎');
  };
}
