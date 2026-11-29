// Animated weather background, by the user's general location or a chosen city.
import { $ } from '../core/dom.js';
import { WX_SCENES, DARK_SKY, wxScene, timeOfDayScene } from '../entities/weatherScene.js';
import { fetchWeather, generalPosition } from '../infrastructure/weatherApi.js';
import { loadLook, loadWx, saveWx } from '../infrastructure/repositories/localStore.js';
import { sceneHtml } from '../views/weatherView.js';

import { logger } from '../core/logger.js';
const log = logger('weather');
const root = document.documentElement;
const CACHE_MS = 15 * 60 * 1000;   // weather and day/night are refreshed every 15 minutes

/** Night = the weather service says so; without it, by the clock (18:00-06:00) */
const isNight = isDay => isDay === false || (isDay == null && timeOfDayScene() === 'night');

/** Draws a scene. At night every scene (rain, fog, snow…) gets a dark sky and dark glass. */
export function drawScene(k, isDay){
  const night = isNight(isDay);
  const dark = root.getAttribute('data-theme') === 'dark' || night;
  const sc = WX_SCENES[k] || WX_SCENES.clear;
  root.style.setProperty('--sky', dark ? sc.dark : sc.sky);
  if(DARK_SKY.includes(k) || night) root.setAttribute('data-sky', 'dark'); else root.removeAttribute('data-sky');
  $('wxLayer').innerHTML = sceneHtml(k, dark, Math.max(360, innerWidth), Math.max(600, innerHeight));
}
/** Redraws the last scene (after a theme change) */
export function redrawScene(){ if(loadLook().wx === 'off') return; const st = loadWx(); if(st.scene) drawScene(st.scene, st.isDay); }

function wxOff(){ $('wxLayer').innerHTML = ''; root.style.removeProperty('--sky'); root.removeAttribute('data-sky'); $('wxChip').textContent = ''; }
const chip = (scene, temp, place) => { $('wxChip').textContent = `${WX_SCENES[scene].n} ${temp}°${place ? ' · ' + place : ''}`; };

export async function updateWeather(force){
  const l = loadLook(), st = loadWx();
  if(l.wx === 'off'){ wxOff(); return; }
  // While waiting: last known scene, or sky by the time of day
  drawScene(st.scene || timeOfDayScene(), st.scene ? st.isDay : undefined);
  if(st.scene) chip(st.scene, st.temp, st.place);
  if(!force && st.ts && Date.now() - st.ts < CACHE_MS) return;
  try{
    let pos = null;
    if(l.wx === 'city' && st.city) pos = st.city;
    else if(l.wx !== 'city') pos = await generalPosition();
    if(!pos) return;
    const w = await fetchWeather(pos.lat, pos.lon);
    const scene = wxScene(w.code, w.isDay, w);
    const o = Object.assign(loadWx(), {ts: Date.now(), scene, isDay: w.isDay, temp: w.temp, place: l.wx === 'city' && st.city ? st.city.name : ''});
    log.info('scene', {scene, temp: w.temp});
    saveWx(o); drawScene(scene, w.isDay); chip(scene, w.temp, o.place);
  }catch(e){ log.warn('weather unavailable', String(e && e.message || e)); /* keep the last background */ }
}

export function initWeather(){
  updateWeather(false);
  setInterval(() => updateWeather(false), 10 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if(!document.hidden) updateWeather(false); });
}
