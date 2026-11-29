import { esc } from '../../core/format.js';
import { optKey, optLabel } from '../../entities/project.js';

export const projectSheet = ({options, cur, def, forOpen}) => `<h3>📁 לקוח ומשימה ${forOpen ? 'לכניסה הנוכחית' : 'לכניסה הבאה'}</h3>
  <div class="seg list" id="ppSeg">
    ${options.map(o => `<button data-k="${esc(optKey(o))}" class="${optKey(o) === optKey(cur) ? 'on' : ''}">
      <span class="ltr">${esc(optLabel(o))}</span>${optKey(o) === optKey(def) ? ' <small>(ברירת המחדל שלך)</small>' : ''}<br><small class="ltr" style="opacity:.7">${esc(o.customer)}</small></button>`).join('')}
  </div>
  <div class="hint" style="margin-top:8px">חסרה אפשרות? המנהל יכול להוסיף אותה.</div>
  <div class="actions"><button class="btn" id="ppX">סגירה</button></div>`;

/** <option> list of projects; selKey = selected option key, defLabel = label of the empty option */
export function projectOptions(options, selKey, defLabel){
  return (defLabel ? `<option value="">${esc(defLabel)}</option>` : '') +
    options.map(o => `<option value="${esc(optKey(o))}" ${optKey(o) === selKey ? 'selected' : ''}>${esc(optLabel(o))}</option>`).join('');
}
