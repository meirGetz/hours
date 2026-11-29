import test from 'node:test';
import assert from 'node:assert/strict';
import { holidayNow, hanukkahDay, isQuiet } from '../../js/entities/holiday.js';
import { tlog } from './helpers.mjs';

const at = s => { const r = holidayNow(new Date(s)); return r ? r.key + (r.candles ? ':' + r.candles : '') : null; };
const cases = {
  // Hanukkah 5787: first candle on the evening of 4 Dec 2026, one more each evening, ends after 8
  '2026-12-04T10:00': null, '2026-12-04T17:30': 'hanukkah:1', '2026-12-05T10:00': 'hanukkah:1', '2026-12-05T18:00': 'hanukkah:2',
  '2026-12-11T18:00': 'hanukkah:8', '2026-12-12T10:00': 'hanukkah:8', '2026-12-12T18:00': null,
  // Tishri
  '2026-09-11T18:00': 'rosh', '2026-09-12T10:00': 'rosh', '2026-09-21T10:00': 'kippur', '2026-09-26T10:00': 'sukkot', '2026-10-03T10:00': 'sukkot', '2026-10-04T10:00': null,
  // Spring
  '2026-02-02T10:00': 'tubishvat', '2026-03-03T10:00': 'purim', '2027-03-23T10:00': 'purim', '2026-04-02T10:00': 'pesach',
  '2026-04-14T10:00': 'shoah', '2025-04-24T10:00': 'shoah',                 // 2025: moved from Friday to Thursday
  '2026-04-21T10:00': 'zikaron', '2026-04-22T10:00': 'atzmaut',
  '2025-04-30T10:00': 'zikaron', '2025-05-01T10:00': 'atzmaut',             // moved earlier (5 Iyar was Saturday)
  '2024-05-13T10:00': 'zikaron', '2024-05-14T10:00': 'atzmaut',             // moved later (5 Iyar was Monday)
  '2026-05-05T10:00': 'lag', '2026-05-15T10:00': 'yerushalayim', '2026-05-22T10:00': 'shavuot',
  '2026-07-23T10:00': 'tishabeav', '2025-08-02T10:00': null, '2025-08-03T10:00': 'tishabeav'   // 2025: 9 Av was Shabbat → Sunday
};
test('holiday dates and eves match the Israeli calendar', () => {
  for(const [s, exp] of Object.entries(cases)){ tlog('holiday', s, at(s)); assert.equal(at(s), exp, s); }
});
test('Hanukkah day count and quiet days', () => {
  assert.equal(hanukkahDay(new Date('2026-12-05T12:00')), 1);
  assert.equal(hanukkahDay(new Date('2026-12-12T12:00')), 8);
  assert.equal(hanukkahDay(new Date('2026-12-13T12:00')), 0);
  assert.ok(isQuiet('kippur') && isQuiet('zikaron') && isQuiet('shoah') && isQuiet('tishabeav') && !isQuiet('hanukkah'));
});
