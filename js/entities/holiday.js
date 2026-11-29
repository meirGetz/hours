// Jewish and Israeli holidays, computed on the device from the Hebrew calendar (Intl), no network needed.
// A holiday starts on its eve: from 17:00 the app already shows the day that begins at sunset.

export const HOLIDAYS = {
  rosh:        {n: 'ראש השנה',     g: 'שנה טובה ומתוקה'},
  kippur:      {n: 'יום כיפור',     g: 'גמר חתימה טובה', quiet: true},
  sukkot:      {n: 'סוכות',         g: 'חג שמח'},
  hanukkah:    {n: 'חנוכה',         g: 'חג אורים שמח'},
  tubishvat:   {n: 'ט״ו בשבט',      g: 'חג לאילנות'},
  purim:       {n: 'פורים',         g: 'פורים שמח'},
  pesach:      {n: 'פסח',           g: 'חג חירות שמח'},
  shoah:       {n: 'יום השואה',     g: 'יזכור', quiet: true},
  zikaron:     {n: 'יום הזיכרון',   g: 'יזכור', quiet: true},
  atzmaut:     {n: 'יום העצמאות',   g: 'חג עצמאות שמח'},
  lag:         {n: 'ל״ג בעומר',     g: 'ל״ג בעומר שמח'},
  yerushalayim:{n: 'יום ירושלים',   g: 'יום ירושלים שמח'},
  shavuot:     {n: 'שבועות',        g: 'חג שבועות שמח'},
  tishabeav:   {n: 'תשעה באב',      g: '', quiet: true}
};
/** Quiet days (remembrance, fasts): no weather, no animation, only a candle / soft light */
export const isQuiet = key => !!(HOLIDAYS[key] && HOLIDAYS[key].quiet);
export const EVENING_HOUR = 17;

const fmt = new Intl.DateTimeFormat('en-u-ca-hebrew', {day: 'numeric', month: 'long', timeZone: 'UTC'});
const addDays = (date, n) => { const d = new Date(date); d.setDate(d.getDate() + n); return d; };
/** Hebrew date of a local calendar day: {d: 25, m: 'Kislev'} */
export function hebrew(date){
  const p = fmt.formatToParts(new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12)));
  return {d: +p.find(x => x.type === 'day').value, m: p.find(x => x.type === 'month').value};
}
const is = (date, m, d) => { const h = hebrew(date); return h.m === m && h.d === d; };
/** Day of the week of the date that is `delta` days away from `date` */
const dowAt = (date, delta) => addDays(date, delta).getDay();

/** Hanukkah day 1-8 of a date (day 1 = 25 Kislev), or 0 */
export function hanukkahDay(date){
  for(let i = 0; i < 8; i++) if(is(addDays(date, -i), 'Kislev', 25)) return i + 1;
  return 0;
}

/** Israeli modern days follow the rules that move them away from Shabbat */
function atzmautDate(date){             // date is somewhere in early Iyar
  const h = hebrew(date); if(h.m !== 'Iyar' || h.d > 8) return null;
  const base = addDays(date, 5 - h.d), w = base.getDay();
  return addDays(base, w === 5 ? -1 : w === 6 ? -2 : w === 1 ? 1 : 0);   // Fri/Sat → Thu, Mon → Tue
}
function shoahDate(date){
  const h = hebrew(date); if(h.m !== 'Nisan' || h.d < 25) return null;
  const base = addDays(date, 27 - h.d), w = base.getDay();
  return addDays(base, w === 5 ? -1 : w === 0 ? 1 : 0);                  // Fri → Thu, Sun → Mon
}
const sameDay = (a, b) => a && a.toDateString() === b.toDateString();

/** Holiday key of a calendar day (the daytime part), or null */
export function holidayOfDay(date){
  const {d, m} = hebrew(date);
  if(m === 'Tishri'){ if(d <= 2) return 'rosh'; if(d === 10) return 'kippur'; if(d >= 15 && d <= 22) return 'sukkot'; }
  if(hanukkahDay(date)) return 'hanukkah';
  if(m === 'Shevat' && d === 15) return 'tubishvat';
  if((m === 'Adar' || m === 'Adar II') && d === 14) return 'purim';
  if(m === 'Nisan'){ if(d >= 15 && d <= 21) return 'pesach'; if(sameDay(shoahDate(date), date)) return 'shoah'; }
  if(m === 'Iyar'){
    const atz = atzmautDate(date);
    if(sameDay(atz, date)) return 'atzmaut';
    if(atz && sameDay(addDays(atz, -1), date)) return 'zikaron';
    if(d === 18) return 'lag';
    if(d === 28) return 'yerushalayim';
  }
  if(m === 'Sivan' && d === 6) return 'shavuot';
  if(m === 'Av' && (d === 9 && date.getDay() !== 6 || d === 10 && dowAt(date, -1) === 6)) return 'tishabeav';   // Shabbat → Sunday
  return null;
}

/** What to show now: {key, candles} or null. From 17:00 the next day (which starts at sunset) is shown. */
export function holidayNow(now = new Date()){
  const day = now.getHours() >= EVENING_HOUR ? addDays(now, 1) : now;
  const key = holidayOfDay(day);
  if(!key) return null;
  return {key, candles: key === 'hanukkah' ? hanukkahDay(day) : 0};
}
