// User settings: daily standard hours and the user's NetSuite defaults.
// Wage and leave balances are intentionally NOT part of the settings: nobody enters or stores them.
import { num, str } from '../core/format.js';
import { parseDK } from '../core/time.js';

export const DEFAULT_SETTINGS = () => ({std: 9, thu: 8.5, nsUser: {name: '', customer: '', task: ''}});

/** Normalizes settings from any source (cloud, device, restore message) */
export function fixSettings(s){
  const d = DEFAULT_SETTINGS();
  s = s || {};
  const n = s.nsUser || {};
  return {
    std: num(s.std) ?? d.std,
    thu: num(s.thu) ?? d.thu,
    nsUser: {name: str(n.name), customer: str(n.customer), task: str(n.task)}
  };
}
/** The part of the settings that is saved in the cloud */
export const settingsDoc = s => ({std: s.std, thu: s.thu, nsUser: s.nsUser});

/** Daily standard in minutes. Friday-Saturday: 0, so every hour counts as extra. */
export function stdFor(dk, settings){
  const w = parseDK(dk).getDay();
  if(w === 4) return settings.thu * 60;
  if(w >= 5) return 0;
  return settings.std * 60;
}
/** Value of a full absence day in minutes */
export function absDayMin(dk, settings){ return parseDK(dk).getDay() === 4 ? settings.thu * 60 : settings.std * 60; }
