// Animated background: the weather (by general location or a chosen city), with holiday decorations on top.
// On quiet days (Yom Kippur, Yom HaShoah, Yom HaZikaron, Tisha B'Av) only a calm sky and a candle are shown.
import { $ } from '../core/dom.js';
import { WX_SCENES, DARK_SKY, wxScene, timeOfDayScene } from '../entities/weatherScene.js';
import { HOLIDAYS, holidayNow, isQuiet } from '../entities/holiday.js';
import { fetchWeather, generalPosition } from '../infrastructure/weatherApi.js';
import { loadLook, loadWx, saveWx } from '../infrastructure/repositories/localStore.js';
import { sceneHtml } from '../views/weatherView.js';
import { holidayHtml, QUIET_SKY } from '../views/holidayView.js';
import { logger } from '../core/logger.js';

const log = logger('weather');
const root = document.documentElement;
const CACHE_MS = 15 * 60 * 1000;   // weather and day/night are refreshed every 15 minutes

/* Preview for testing, never saved: ?holiday=hanukkah:3 · ?holiday=none · ?scene=storm · ?night=1 */
const q = new URLSearchParams(location.search);
const preview = {holiday: q.get('holiday'), scene: q.get('scene'), night: q.get('night')};

/** Night = the weather service says so; without it, by the clock (18:00-06:00) */
const isNight = isDay => preview.night != null ? preview.night === '1' : isDay === false || (isDay == null && timeOfDayScene() === 'night');

function currentHoliday(){
  if(preview.holiday){
    if(preview.holiday === 'none') return null;
    const [key, n] = preview.holiday.split(':');
    return HOLIDAYS[key] ? {key, candles: +n || 1} : null;
  }
  return loadLook().holidays === 'off' ? null : holidayNow();
}

/** Draws the background. w = {scene, isDay, temp, place} or null when the weather is off. */
function draw(w){
  const hol = currentHoliday(), W = Math.max(360, innerWidth), H = Math.max(600, innerHeight);
  const HB = H - 84;   // holiday decorations stand above the tab bar
  const night = isNight(w && w.isDay), themeDark = root.getAttribute('data-theme') === 'dark';
  let html = '', sky = null, darkSky = false, chip = '';
  if(hol && isQuiet(hol.key)){
    sky = night || themeDark ? QUIET_SKY.dark : QUIET_SKY.light; darkSky = night;
    html = holidayHtml(hol.key, W, HB, night || themeDark, 0);
  } else {
    const dark = themeDark || night;
    if(w){
      const sc = WX_SCENES[w.scene] || WX_SCENES.clear;
      sky = dark ? sc.dark : sc.sky; darkSky = DARK_SKY.includes(w.scene) || night;
      html = sceneHtml(w.scene, dark, W, H);
      if(w.temp != null) chip = `${sc.n} ${w.temp}°${w.place ? ' · ' + w.place : ''}`;
    }
    if(hol) html += holidayHtml(hol.key, W, HB, dark || darkSky, hol.candles);
  }
  if(sky) root.style.setProperty('--sky', sky); else root.style.removeProperty('--sky');
  if(darkSky) root.setAttribute('data-sky', 'dark'); else root.removeAttribute('data-sky');
  $('wxLayer').innerHTML = html;
  const name = hol ? HOLIDAYS[hol.key].n + (hol.key === 'hanukkah' ? ` · נר ${['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שביעי', 'שמיני'][hol.candles - 1]}` : '') : '';
  $('wxChip').textContent = [name, hol && isQuiet(hol.key) ? '' : chip].filter(Boolean).join(' · ');
  $('holidayGreet').textContent = hol ? HOLIDAYS[hol.key].g : '';
}

/** Redraws with the last known weather (after a theme or settings change) */
export function redrawScene(){ const l = loadLook(), st = loadWx(); draw(l.wx === 'off' ? null : st.scene ? st : null); }

export async function updateWeather(force){
  const l = loadLook(), st = loadWx();
  if(preview.scene){ draw({scene: preview.scene, temp: 12}); return; }
  if(l.wx === 'off'){ draw(null); return; }
  // While waiting: last known weather, or sky by the time of day
  draw(st.scene ? st : {scene: timeOfDayScene()});
  if(!force && st.ts && Date.now() - st.ts < CACHE_MS) return;
  try{
    let pos = null;
    if(l.wx === 'city' && st.city) pos = st.city;
    else if(l.wx !== 'city') pos = await generalPosition();
    if(!pos) return;
    const w = await fetchWeather(pos.lat, pos.lon);
    const scene = wxScene(w.code, w.isDay, w);
    const o = Object.assign(loadWx(), {ts: Date.now(), scene, isDay: w.isDay, temp: w.temp, place: l.wx === 'city' && st.city ? st.city.name : ''});
    log.info('scene', {scene, temp: w.temp, holiday: currentHoliday()});
    saveWx(o); draw(o);
  }catch(e){ log.warn('weather unavailable', String(e && e.message || e)); /* keep the last background */ }
}

export function initWeather(){
  updateWeather(false);
  setInterval(() => updateWeather(false), 10 * 60 * 1000);   // also switches to the holiday eve at 17:00
  document.addEventListener('visibilitychange', () => { if(!document.hidden) updateWeather(false); });
}
