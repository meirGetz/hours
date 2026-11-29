// Animated weather background, by the user's general location or a chosen city.
import { $ } from '../core/dom.js';
import { WX_SCENES, DARK_SKY, wxScene, timeOfDayScene } from '../entities/weatherScene.js';
import { fetchWeather, generalPosition } from '../infrastructure/weatherApi.js';
import { loadLook, loadWx, saveWx } from '../infrastructure/repositories/localStore.js';
import { sceneHtml } from '../views/weatherView.js';

import { logger } from '../core/logger.js';
const log = logger('weather');
const root = document.documentElement;
const CACHE_MS = 30 * 60 * 1000;

export function drawScene(k){
  const dark = root.getAttribute('data-theme') === 'dark';
  const sc = WX_SCENES[k] || WX_SCENES.clear;
  root.style.setProperty('--sky', dark ? sc.dark : sc.sky);
  if(DARK_SKY.includes(k)) root.setAttribute('data-sky', 'dark'); else root.removeAttribute('data-sky');
  $('wxLayer').innerHTML = sceneHtml(k, dark, Math.max(360, innerWidth), Math.max(600, innerHeight));
}
/** Redraws the last scene (after a theme change) */
export function redrawScene(){ if(loadLook().wx === 'off') return; const st = loadWx(); if(st.scene) drawScene(st.scene); }

function wxOff(){ $('wxLayer').innerHTML = ''; root.style.removeProperty('--sky'); root.removeAttribute('data-sky'); $('wxChip').textContent = ''; }
const chip = (scene, temp, place) => { $('wxChip').textContent = `${WX_SCENES[scene].n} ${temp}°${place ? ' · ' + place : ''}`; };

export async function updateWeather(force){
  const l = loadLook(), st = loadWx();
  if(l.wx === 'off'){ wxOff(); return; }
  // While waiting: last known scene, or sky by the time of day
  drawScene(st.scene || timeOfDayScene());
  if(st.scene) chip(st.scene, st.temp, st.place);
  if(!force && st.ts && Date.now() - st.ts < CACHE_MS) return;
  try{
    let pos = null;
    if(l.wx === 'city' && st.city) pos = st.city;
    else if(l.wx !== 'city') pos = await generalPosition();
    if(!pos) return;
    const w = await fetchWeather(pos.lat, pos.lon);
    const scene = wxScene(w.code, w.isDay);
    const o = Object.assign(loadWx(), {ts: Date.now(), scene, temp: w.temp, place: l.wx === 'city' && st.city ? st.city.name : ''});
    log.info('scene', {scene, temp: w.temp});
    saveWx(o); drawScene(scene); chip(scene, w.temp, o.place);
  }catch(e){ log.warn('weather unavailable', String(e && e.message || e)); /* keep the last background */ }
}

export function initWeather(){
  updateWeather(false);
  setInterval(() => updateWeather(false), 10 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if(!document.hidden) updateWeather(false); });
}
