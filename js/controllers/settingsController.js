// Settings tab: daily standard, NetSuite defaults, appearance, backup, sign-out.
import { state } from '../core/state.js';
import { $, toast } from '../core/dom.js';
import { num } from '../core/format.js';
import { fixSettings } from '../entities/settings.js';
import { keyOpt } from '../entities/project.js';
import { allOptions } from '../services/netsuiteService.js';
import { persistSettings } from '../services/dayService.js';
import { render } from '../views/appView.js';
import { settingsPane } from '../views/settingsView.js';
import { go, onTab } from '../routes/router.js';
import { signOutAndWipe } from './authController.js';

export function renderSettings(){
  $('paneSettings').innerHTML = settingsPane({s: state.settings, email: state.user && state.user.email || '', options: allOptions(state.nsCfg, state.settings)});
  $('fullBk').onclick = () => go('export', null);
  $('lookBtn').onclick = () => go('look');
  $('sRestore').onclick = () => go('restore');
  $('logout').onclick = () => signOutAndWipe();
  $('sSave').onclick = () => {
    const nsUser = Object.assign({name: $('nsuName').value.trim()}, keyOpt($('nsuOpt').value));
    state.settings = fixSettings({std: num($('sStd').value) ?? 9, thu: num($('sThu').value) ?? 8.5, nsUser});
    persistSettings(); render(); renderSettings(); toast('ההגדרות נשמרו ✔︎');
  };
}

/** The tab is drawn each time it is shown, so it always reflects the latest settings */
export function initSettings(){ onTab('settings', {enter: renderSettings}); }
