import { esc } from '../../core/format.js';
import { FONTS } from '../../entities/look.js';
import { seg } from '../partials.js';

export const lookSheet = ({l, cityName}) => `<h3>🎨 נראות</h3>
  <div class="hint">השינויים חלים רק על המכשיר הזה, ונשמרים בו.</div>
  <div class="lbl">מצב תצוגה</div>${seg('lkTheme', [['light', '☀️ בהיר'], ['dark', '🌙 כהה'], ['auto', '🔄 לפי המכשיר']], l.theme)}
  <div class="lbl">רקע לפי מזג האוויר</div>${seg('lkWx', [['auto', 'לפי המיקום שלי'], ['city', 'לפי עיר'], ['off', 'כבוי']], l.wx)}
  ${l.wx === 'city' ? `<div class="grid2" style="grid-template-columns:1fr auto;margin-top:8px"><input id="wxQ" style="font-size:15px;padding:9px;border:1px solid var(--line);border-radius:10px;font-family:inherit" placeholder="שם העיר" value="${esc(cityName)}"><button class="btn" id="wxGo">חיפוש</button></div><div id="wxRes"></div>` : ''}
  <div class="hint" style="margin-top:6px">${l.wx === 'auto' ? 'המיקום מעוגל לאזור כללי (כ-10 ק"מ), נשלח רק לשירות מזג האוויר ולא נשמר אצלנו. בפעם הראשונה הטלפון ישאל אם לאשר.' : l.wx === 'city' ? 'בחר עיר, והרקע יתאים למזג האוויר בה.' : 'רקע רגיל, בלי מזג אוויר.'}</div>
  <div class="lbl">רקעי חגים</div>${seg('lkHol', [['on', 'פעיל'], ['off', 'כבוי']], l.holidays)}
  <div class="hint" style="margin-top:6px">בחגים מופיעים קישוטי החג מעל מזג האוויר. בימי זיכרון ובצומות – רקע שקט ונר.</div>
  <div class="lbl">גופן</div>${seg('lkFont', Object.keys(FONTS).map(f => [f, `<span style="font-family:'${FONTS[f]}'">${f === 'system' ? 'גופן המכשיר' : 'אבגד ' + f}</span>`]), l.font)}
  <div class="lbl">גודל טקסט</div>${seg('lkSize', [['s', 'קטן'], ['m', 'רגיל'], ['l', 'גדול'], ['xl', 'גדול מאוד']], l.size)}
  <div class="actions"><button class="btn" id="lkReset">איפוס לברירת המחדל</button><button class="btn primary" id="lkX">סיום</button></div>`;

export const cityResults = list => list.length
  ? '<div class="seg list" style="margin-top:6px">' + list.map((c, i) => `<button data-ci="${i}" style="border-radius:10px">${esc(c.name)} <span class="note">${esc(c.area)}</span></button>`).join('') + '</div>'
  : '<div class="note">לא נמצאה עיר בשם הזה</div>';
