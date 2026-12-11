import { fmt, money } from '../../core/format.js';

const sickSeg = sickMode => `<div class="lbl">🤒 תשלום ימי מחלה (כולל מחלת ילד והורה)</div>
  <div class="seg" id="calcSick">
    <button data-m="law" class="${sickMode === 'law' ? 'on' : ''}">לפי חוק</button>
    <button data-m="full" class="${sickMode === 'full' ? 'on' : ''}">מלא מהיום הראשון</button></div>
  <div class="hint" style="margin-top:4px">${sickMode === 'law' ? 'יום ראשון בכל תקופת מחלה רצופה – לא משולם, ימים 2–3 – 50%, מהיום הרביעי – 100%. שישי-שבת לא קוטעים את הרצף.' : 'כל יום מחלה משולם ב-100% (כשהמעסיק משלם מעבר לחוק).'}</div>`;

const dateRange = (from, to) => `<div class="grid2" style="margin-top:8px"><div class="fld"><label>מתאריך</label><input type="date" id="calcFrom" value="${from}"></div><div class="fld"><label>עד תאריך</label><input type="date" id="calcTo" value="${to}"></div></div>`;

const modeSeg = mode => `<div class="seg" id="calcMode" style="margin-bottom:10px">
    <button data-mode="hourly" class="${mode === 'global' ? '' : 'on'}">שעתי</button>
    <button data-mode="global" class="${mode === 'global' ? 'on' : ''}">משכורת גלובלית</button></div>`;

export const calcSheet = ({mode, rate, salary, divisor, gRate, from, to, sickMode}) => `<h3>🧮 מחשבון שכר</h3>
  <div class="hint" style="margin-bottom:10px">🔒 הסכומים שתזין <b>לא נשמרים בשום מקום</b> – לא בענן ולא בטלפון. כשסוגרים את החלון הם נמחקים.</div>
  ${modeSeg(mode)}
  ${mode === 'global' ? `
  <div class="grid2"><div class="fld"><label>משכורת חודשית ברוטו (₪)</label><input id="calcSal" inputmode="decimal" autocomplete="off" name="s${Math.random().toString(36).slice(2)}" placeholder="למשל 12000" value="${salary ?? ''}"></div>
    <div class="fld"><label>מחלק לערך שעה</label><input id="calcDiv" inputmode="decimal" autocomplete="off" placeholder="למשל 182" value="${divisor ?? ''}"></div></div>
  <div class="fld" style="margin-top:8px"><label>ערך שעה (מחושב – אפשר לשנות ידנית)</label><input id="calcGRate" inputmode="decimal" autocomplete="off" placeholder="משכורת ÷ מחלק" value="${gRate ?? ''}"></div>
  ` : `
  <div class="fld"><label>שכר שעתי ברוטו (₪)</label><input id="calcRate" inputmode="decimal" autocomplete="off" name="r${Math.random().toString(36).slice(2)}" placeholder="הזן שכר שעתי" value="${rate ?? ''}"></div>
  `}
  ${dateRange(from, to)}
  ${sickSeg(sickMode)}
  <div id="calcOut" style="margin-top:12px"></div>
  ${mode === 'global' ? `
  <div class="hint" style="margin-top:10px;line-height:1.7">החישוב לכל יום בנפרד (בלי קיזוז בין ימים): מעל התקן – השעתיים הראשונות 125% והיתר 150%, שישי-שבת 150%. עבודה מתחת לתקן מנוכה ב-100%. ימי חופש, קורס ומחלה מלאה נספרים כתקן. זו הערכה; לא כולל נסיעות, ארוחות ותוספות.` : `
  <div class="hint" style="margin-top:10px;line-height:1.7">החישוב: עד תקן היום (9 שעות, או 8.5 בחמישי) – 100%, השעתיים הראשונות מעל התקן – 125%, ומעבר לזה – 150%. עבודה בשישי-שבת – 150%. זו הערכה לפני מסים וניכויים; היא לא כוללת נסיעות, תוספות או שעות נוספות שבועיות.`}</div>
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

/** Global monthly-salary result: salary + overtime − shortfall − sick deduction. */
export function calcResultGlobal(b, salary, rate){
  const h = x => x / 60, has = salary != null && rate != null;
  const ot150 = b.ot150 + b.weekend;
  const cell = v => `<td class="ltr">${has ? money(v) : '–'}</td>`;
  const rowsHtml = [];
  rowsHtml.push(`<tr><td style="text-align:right">משכורת בסיס</td><td class="ltr">${fmt(b.baseStd)}</td>${cell(salary || 0)}</tr>`);
  if(b.ot125 > 0) rowsHtml.push(`<tr><td style="text-align:right">שעות נוספות 125%</td><td class="ltr">${fmt(b.ot125)}</td>${cell(h(b.ot125) * (rate || 0) * 1.25)}</tr>`);
  if(ot150 > 0) rowsHtml.push(`<tr><td style="text-align:right">שעות נוספות 150%</td><td class="ltr">${fmt(ot150)}</td>${cell(h(ot150) * (rate || 0) * 1.5)}</tr>`);
  if(b.short > 0) rowsHtml.push(`<tr><td style="text-align:right;color:var(--out)">שעות חוסר</td><td class="ltr" style="color:var(--out)">${fmt(b.short)}</td><td class="ltr" style="color:var(--out)">${has ? '−' + money(h(b.short) * rate) : '–'}</td></tr>`);
  if(b.sickDeduct > 0.5) rowsHtml.push(`<tr><td style="text-align:right;color:var(--out)">🤒 ניכוי מחלה</td><td class="ltr" style="color:var(--out)">${fmt(b.sickDeduct)}</td><td class="ltr" style="color:var(--out)">${has ? '−' + money(h(b.sickDeduct) * rate) : '–'}</td></tr>`);
  const total = (salary || 0) + h(b.ot125) * (rate || 0) * 1.25 + h(ot150) * (rate || 0) * 1.5 - h(b.short) * (rate || 0) - h(b.sickDeduct) * (rate || 0);
  return `<div class="nswrap" style="direction:rtl"><table class="ns" style="direction:rtl;min-width:0">
    <tr><th style="text-align:right">סעיף</th><th>שעות</th><th>סכום</th></tr>${rowsHtml.join('')}
    <tr class="tot"><td style="text-align:right">סה״כ ברוטו משוער</td><td class="ltr"></td><td class="ltr">${has ? money(total) : '–'}</td></tr></table></div>
    <div class="hint" style="margin-top:6px">לא כולל נסיעות, ארוחות ותוספות.</div>`;
}
