// Small HTML pieces shared by several views.
import { ABS } from '../entities/absence.js';
import { esc, fmt } from '../core/format.js';

export function absChip(a){ if(!a) return ''; const x = ABS[a.t]; return `<span class="chip ${a.t}">${x.e} ${a.p === 0.5 ? 'חצי ' : ''}${x.l}</span>`; }
export const sessHtml = s => s.o ? `<span class="ltr">${s.i}–${s.o}</span>` : `<span class="ltr open">${s.i}–…</span>`;
export const diffHtml = (diff, tag = 'small') => `<${tag} class="${diff < 0 ? 'neg' : 'pos'}">${fmt(diff, true)}</${tag}>`;
/** Pill buttons: opts = [[value, label]] */
export const seg = (id, opts, cur, attr = 'v') =>
  `<div class="seg" id="${id}">${opts.map(([v, t]) => `<button data-${attr}="${esc(v)}" class="${v === cur ? 'on' : ''}">${t}</button>`).join('')}</div>`;
export const loading = title => `<h3>${title}</h3><div class="note" style="padding:16px;text-align:center">טוען…</div>`;
export const closeBtn = (id, label = 'סגירה') => `<div class="actions"><button class="btn" id="${id}">${label}</button></div>`;
