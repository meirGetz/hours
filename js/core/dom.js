// DOM helpers shared by all views and controllers: element lookup, toast, bottom sheet, haptics.
export const $ = id => document.getElementById(id);

export function toast(msg){
  const t = $('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ---- Bottom sheet: one sheet at a time ---- */
export const sheetEl = () => $('sheet');
/** Replaces the sheet content and shows it */
export function openSheet(html){ const s = sheetEl(); if(html != null) s.innerHTML = html; $('ov').classList.add('show'); s.scrollTop = 0; return s; }
/** Replaces the content of an already-open sheet without scrolling to the top */
export function setSheet(html){ sheetEl().innerHTML = html; return sheetEl(); }
export function closeSheet(){ $('ov').classList.remove('show'); }
export function initSheet(){ $('ov').onclick = e => { if(e.target === $('ov')){ closeSheet(); sheetEl().innerHTML = ''; } }; }
/** Binds a click handler inside the sheet, if the element exists */
export function on(id, fn){ const el = $(id); if(el) el.onclick = fn; return el; }

export function vibrate(pattern){ try{ navigator.vibrate && navigator.vibrate(pattern); }catch(e){} }

/** Copies text; falls back to selecting the element's text */
export async function copyText(text, fallbackEl){
  try{ await navigator.clipboard.writeText(text); toast('הועתק ✔︎'); }
  catch(e){
    if(fallbackEl){ const r = document.createRange(); r.selectNodeContents(fallbackEl); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    toast('סמן והעתק ידנית');
  }
}
