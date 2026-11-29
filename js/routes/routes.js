// Route table: which controller handles which screen.
import { register } from './router.js';
import { openAdmin } from '../controllers/adminController.js';
import { openSettings } from '../controllers/settingsController.js';
import { openLook } from '../controllers/lookController.js';
import { openEdit } from '../controllers/dayController.js';
import { openProjectPicker } from '../controllers/clockController.js';
import { openExport, openRestore } from '../controllers/exportController.js';
import { openCsvExport } from '../controllers/csvController.js';
import { openCalc } from '../controllers/calcController.js';
import { openActions } from '../controllers/actionsController.js';
import { openHistory } from '../controllers/historyController.js';
import { openOrg } from '../controllers/orgController.js';
import { openNsSettings, openNsExport } from '../controllers/netsuiteController.js';
import { openBizSwitcher, openBizAdmins } from '../controllers/businessController.js';
import { openOwner } from '../controllers/ownerController.js';
import { openAttachment } from '../controllers/attachmentController.js';

export function registerRoutes(){
  const table = {
    admin: openAdmin,                 // full-screen admin view
    settings: openSettings,
    look: openLook,
    day: openEdit,                    // (dk, focusAbsence)
    project: openProjectPicker,
    export: openExport,               // (mk) – null for a full backup
    restore: openRestore,
    csv: openCsvExport,
    calc: openCalc,
    actions: openActions,
    history: openHistory,             // (uid, dk, name, back)
    org: openOrg,
    nsSettings: openNsSettings,
    nsExport: openNsExport,
    businesses: openBizSwitcher,
    bizAdmins: openBizAdmins,
    owner: openOwner,
    attachment: openAttachment        // (uid, dk)
  };
  Object.entries(table).forEach(([name, fn]) => register(name, fn));
}
