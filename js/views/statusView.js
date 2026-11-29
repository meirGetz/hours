// Sync status label and the login screen toggle.
import { $ } from '../core/dom.js';
export const setSync = t => { $('sync').textContent = t; };
export const showLogin = v => $('login').classList.toggle('show', v);
