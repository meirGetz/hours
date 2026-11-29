// "Actions" sheet of the month tab.
import { state } from '../core/state.js';
import { $, openSheet, closeSheet, sheetEl } from '../core/dom.js';
import { go } from '../routes/router.js';

const ACTIONS = [
  ['export', '📤 ייצוא החודש לוואטסאפ', () => [state.viewMonth]],
  ['csv', '📄 ייצוא CSV ושליחה במייל / וואטסאפ'],
  ['restore', '♻️ שחזור מהודעה'],
  ['calc', '🧮 מחשבון שכר']
];

export function openActions(){
  openSheet(`<h3>פעולות</h3>
    <div class="seg list">${ACTIONS.map(([r, l]) => `<button data-r="${r}">${l}</button>`).join('')}</div>
    <div class="actions"><button class="btn" id="aX">סגירה</button></div>`);
  sheetEl().querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
    const a = ACTIONS.find(x => x[0] === b.dataset.r);
    closeSheet(); go(a[0], ...(a[2] ? a[2]() : []));
  });
  $('aX').onclick = closeSheet;
}
