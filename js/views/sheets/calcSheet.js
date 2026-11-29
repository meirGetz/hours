import { fmt, money } from '../../core/format.js';

export const calcSheet = ({rate, from, to, sickMode}) => `<h3>🧮 מחשבון שכר</h3>
  <div class="hint" style="margin-bottom:10px">🔒 הסכום שתזין <b>לא נשמר בשום מקום</b> – לא בענן ולא בטלפון. כשסוגרים את החלון הוא נמחק.</div>
  <div class="fld"><label>שכר שעתי ברוטו (₪)</label><input id="calcRate" inputmode="decimal" autocomplete="off" name="r${Math.random().toString(36).slice(2)}" placeholder="הזן שכר שעתי" value="${rate ?? ''}"></div>
  <div class="grid2" style="margin-top:8px"><div class="fld"><label>מתאריך</label><input type="date" id="calcFrom" value="${from}"></div><div class="fld"><label>עד תאריך</label><input type="date" id="calcTo" value="${to}"></div></div>
  <div class="lbl">🤒 תשלום ימי מחלה (כולל מחלת ילד והורה)</div>
  <div class="seg" id="calcSick">
    <button data-m="law" class="${sickMode === 'law' ? 'on' : ''}">לפי חוק</button>
    <button data-m="full" class="${sickMode === 'full' ? 'on' : ''}">מלא מהיום הראשון</button></div>
  <div class="hint" style="margin-top:4px">${sickMode === 'law' ? 'יום ראשון בכל תקופת מחלה רצופה – לא משולם, ימים 2–3 – 50%, מהיום הרביעי – 100%. שישי-שבת לא קוטעים את הרצף.' : 'כל יום מחלה משולם ב-100% (כשהמעסיק משלם מעבר לחוק).'}</div>
  <div id="calcOut" style="margin-top:12px"></div>
  <div class="hint" style="margin-top:10px;line-height:1.7">החישוב: עד תקן היום (9 שעות, או 8.5 בחמישי) – 100%, השעתיים הראשונות מעל התקן – 125%, ומעבר לזה – 150%. עבודה בשישי-שבת – 150%. זו הערכה לפני מסים וניכויים; היא לא כוללת נסיעות, תוספות או שעות נוספות שבועיות.</div>
  <div class="actions"><button class="btn" id="calcX">סגירה</button></div>`;

export function calcResult(b, rate){
  const h = x => x / 60;
  const rows = [
    ['שעות רגילות (100%)', b.reg, 1], ['שעות נוספות 125%', b.ot125, 1.25], ['שעות נוספות 150%', b.ot150, 1.5], ['שישי-שבת 150%', b.weekend, 1.5],
    ['🤒 ימי מחלה 100%', b.sick100, 1], ['🤒 ימי מחלה 50% (ימים 2–3)', b.sick50, 0.5], ['🤒 יום מחלה ראשון (לא משולם)', b.sick0, 0]
  ];
  let total = 0;
  const tr = rows.filter(x => x[1] > 0).map(([l, mins, f]) => {
    const amt = rate != null ? h(mins) * rate * f : null; if(amt) total += amt;
    return `<tr><td style="text-align:right">${l}</td><td class="ltr">${fmt(mins)}</td><td class="ltr">${rate != null ? money(amt) : '–'}</td></tr>`;
  }).join('');
  const other = b.abs - b.sick100 - b.sick50 - b.sick0;
  return `<div class="nswrap" style="direction:rtl"><table class="ns" style="direction:rtl;min-width:0">
    <tr><th style="text-align:right">סוג</th><th>שעות</th><th>סכום</th></tr>${tr || '<tr><td colspan="3">אין דיווחים בטווח</td></tr>'}
    <tr class="tot"><td style="text-align:right">סה״כ ברוטו משוער</td><td class="ltr">${fmt(b.reg + b.ot125 + b.ot150 + b.weekend + b.sick100 + b.sick50 + b.sick0)}</td><td class="ltr">${rate != null ? money(total) : '–'}</td></tr></table></div>
    ${other > 0 ? `<div class="hint" style="margin-top:6px">השעות הרגילות כוללות <span class="ltr">${fmt(other)}</span> שעות חופש/קורס.</div>` : ''}`;
}
