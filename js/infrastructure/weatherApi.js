// Weather from Open-Meteo (free, no API key). Location is rounded to ~10 km and never sent to Firebase.
import { str } from '../core/format.js';

const round1 = x => Math.round(x * 10) / 10;

export async function fetchWeather(lat, lon){
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day,precipitation,rain,showers,snowfall&timezone=auto`);
  if(!r.ok) throw new Error('weather ' + r.status);
  const c = (await r.json()).current || {};
  return {code: +c.weather_code || 0, temp: Math.round(+c.temperature_2m), isDay: c.is_day === 1,
    rain: (+c.rain || 0) + (+c.showers || 0) + (+c.precipitation || 0) > 0, snow: +c.snowfall > 0};
}

export function generalPosition(){
  return new Promise((res, rej) => {
    if(!navigator.geolocation) return rej(new Error('no geolocation'));
    navigator.geolocation.getCurrentPosition(p => res({lat: round1(p.coords.latitude), lon: round1(p.coords.longitude)}),
      rej, {enableHighAccuracy: false, maximumAge: 6 * 3600 * 1000, timeout: 15000});
  });
}

export async function searchCity(q){
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=he&format=json`);
  const j = await r.json();
  return (j.results || []).map(x => ({name: str(x.name, 40), area: str(x.admin1 || x.country || '', 40), lat: round1(x.latitude), lon: round1(x.longitude)}));
}
