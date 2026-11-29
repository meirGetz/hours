// Weather scenes for the animated background.
export const WX_SCENES = {
  clear: {n: 'בהיר', sky: '#fdf6e3', dark: '#1e2430'},
  cloud: {n: 'מעונן', sky: '#e9edf2', dark: '#1b2129'},
  rain:  {n: 'גשם', sky: '#dde4ec', dark: '#161d26'},
  storm: {n: 'סופת רעמים', sky: '#5b6574', dark: '#12171f'},
  snow:  {n: 'שלג', sky: '#eef3f8', dark: '#1b222c'},
  fog:   {n: 'ערפל', sky: '#cdd3da', dark: '#1c1f22'},
  night: {n: 'לילה', sky: '#1c2433', dark: '#111826'}
};
/** Scenes with a dark sky switch the cards to dark glass */
export const DARK_SKY = ['night', 'storm'];
/** WMO weather code → scene. Measured precipitation wins over the code
 *  (the model's code can say "fog" or "cloudy" while it is actually raining). */
export function wxScene(code, isDay, measured = {}){
  let k = code <= 1 ? 'clear' : code <= 3 ? 'cloud' : code <= 48 ? 'fog' : code <= 67 ? 'rain' : code <= 77 ? 'snow' : code <= 82 ? 'rain' : code <= 86 ? 'snow' : 'storm';
  if(k !== 'storm'){
    if(measured.snow) k = 'snow';
    else if(measured.rain) k = 'rain';
  }
  if(!isDay && (k === 'clear' || k === 'cloud')) k = 'night';
  return k;
}
export const timeOfDayScene = () => { const h = new Date().getHours(); return h >= 6 && h < 18 ? 'clear' : 'night'; };
