// Changing the signed-in user's data: updates the state, the device copy and the cloud.
import { state } from '../core/state.js';
import { deepCopy } from '../core/format.js';
import { monthOf } from '../core/time.js';
import { isEmptyDay, normalizeDay, isLateDay, getDay } from '../entities/workDay.js';
import { settingsDoc } from '../entities/settings.js';
import { saveData } from '../infrastructure/repositories/localStore.js';
import { saveMonthWithAudit, saveSettings } from '../infrastructure/repositories/dayRepository.js';
import { setSync } from '../views/statusView.js';
import { logger } from '../core/logger.js';

const log = logger('data');

export const currentDay = dk => getDay(state.months, dk);
/** Editable copy of a day (or null) */
export const dayCopy = dk => { const d = currentDay(dk); return d ? deepCopy(d) : null; };

/** Saves a day (null = delete). action is recorded in the change log. */
export function setDay(dk, day, action){
  const mk = monthOf(dk), months = state.months;
  if(!months[mk]) months[mk] = {days: {}};
  if(!months[mk].days) months[mk].days = {};
  const before = months[mk].days[dk] ? deepCopy(months[mk].days[dk]) : null;
  const after = isEmptyDay(day) ? null : normalizeDay(day);
  // Editing a past day (or a day that was already edited late) is marked for good
  if(after && (isLateDay(dk) || (before && before.e))) after.e = true;
  if(JSON.stringify(before) === JSON.stringify(after)){ log.info('no change', {dk, action}); return; }
  log.info('day ' + action, {dk, before, after});
  if(after) months[mk].days[dk] = after; else delete months[mk].days[dk];
  saveData(state.months, state.settings);
  if(!state.uid || !state.bid) return;
  saveMonthWithAudit(state.uid, mk, months[mk].days, {dk, action, before, after})
    .catch(e => { log.error('save failed', {dk, code: e.code}); setSync('⚠️ השינוי לא נשמר (' + (e.code || '') + ') – רענן ונסה שוב'); });
}

export function persistSettings(){
  saveData(state.months, state.settings);
  if(!state.uid) return;
  saveSettings(state.uid, settingsDoc(state.settings)).catch(e => { log.error('settings save failed', {code: e.code}); setSync('⚠️ שגיאת שמירה: ' + (e.code || '')); });
}
