// Appearance per device: theme, weather background, font and text size.
import { $, toast, openSheet, setSheet, closeSheet } from '../core/dom.js';
import { FONTS, SIZES, LOOK_DEFAULT, isDarkTheme } from '../entities/look.js';
import { searchCity } from '../infrastructure/weatherApi.js';
import { loadLook, saveLook, loadWx, saveWx } from '../infrastructure/repositories/localStore.js';
import { lookSheet, cityResults } from '../views/sheets/lookSheet.js';
import { updateWeather, redrawScene } from './weatherController.js';

const FONT_CSS = {Heebo: 'Heebo:wght@400;500;700;800', Assistant: 'Assistant:wght@400;600;700;800', Rubik: 'Rubik:wght@400;500;700;800', 'Varela Round': 'Varela+Round'};
/** Downloads the chosen font only (the device font needs nothing) */
function loadFont(name){
  if(!FONT_CSS[name]) return;
  const href = 'https://fonts.googleapis.com/css2?family=' + FONT_CSS[name] + '&display=swap';
  let el = document.getElementById('fontLink');
  if(!el){ el = document.createElement('link'); el.rel = 'stylesheet'; el.id = 'fontLink'; document.head.appendChild(el); }
  if(el.href !== href) el.href = href;
}

export function applyLook(l){
  const r = document.documentElement;
  loadFont(l.font);
  if(isDarkTheme(l)) r.setAttribute('data-theme', 'dark'); else r.removeAttribute('data-theme');
  r.style.setProperty('--font', FONTS[l.font] ? `'${FONTS[l.font]}'` : 'Heebo');
  r.style.setProperty('--zoom', SIZES[l.size] || 1);
}
function setLook(l){ saveLook(l); applyLook(l); redrawScene(); }

export function openLook(first = true){
  // The font picker shows every font in its own style: load them only while this sheet is used
  if(!document.getElementById('fontPreview')){
    const el = document.createElement('link'); el.rel = 'stylesheet'; el.id = 'fontPreview';
    el.href = 'https://fonts.googleapis.com/css2?' + Object.values(FONT_CSS).map(f => 'family=' + f).join('&') + '&display=swap';
    document.head.appendChild(el);
  }
  const l = loadLook();
  const html = lookSheet({l, cityName: (loadWx().city || {}).name || ''});
  if(first) openSheet(html); else setSheet(html);
  const again = () => openLook(false);
  const bind = (id, key) => $(id).querySelectorAll('[data-v]').forEach(b => b.onclick = () => { l[key] = b.dataset.v; setLook(l); again(); });
  bind('lkTheme', 'theme'); bind('lkFont', 'font'); bind('lkSize', 'size'); bind('lkHol', 'holidays');
  $('lkWx').querySelectorAll('[data-v]').forEach(b => b.onclick = () => { l.wx = b.dataset.v; setLook(l); updateWeather(true); again(); });
  if($('wxGo')) $('wxGo').onclick = async () => {
    const q = $('wxQ').value.trim(); if(!q) return;
    $('wxRes').innerHTML = '<div class="note">מחפש…</div>';
    try{
      const list = await searchCity(q);
      $('wxRes').innerHTML = cityResults(list);
      $('wxRes').querySelectorAll('[data-ci]').forEach(b => b.onclick = () => {
        const c = list[+b.dataset.ci]; saveWx(Object.assign(loadWx(), {city: c, ts: 0})); updateWeather(true); again(); toast('📍 ' + c.name);
      });
    }catch(e){ $('wxRes').innerHTML = '<div class="note">אין חיבור לשירות מזג האוויר</div>'; }
  };
  $('lkReset').onclick = () => { setLook({...LOOK_DEFAULT}); again(); };
  $('lkX').onclick = closeSheet;
}

export function initLook(){
  applyLook(loadLook());
  try{ matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyLook(loadLook())); }catch(e){}
}
