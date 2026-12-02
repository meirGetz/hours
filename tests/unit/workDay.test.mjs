import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanDay, cleanMonths, sessMin, workMin, absMin, absDays, findOpen, isEmptyDay, normalizeDay } from '../../js/entities/workDay.js';
import { stdFor, absDayMin, fixSettings } from '../../js/entities/settings.js';
import { tlog, S } from './helpers.mjs';

test('cleanDay drops bad data and keeps known flags', () => {
  const d = cleanDay({s: [{i: '08:00', o: '<b>'}, {i: 'x'}], a: {t: 'hack', p: 1}, n: 5, f: true, r: 'yes', e: true});
  tlog('workDay', 'cleanDay', d);
  assert.deepEqual(d, {s: [{i: '08:00', o: null}], a: null, n: '', f: true, e: true});
});
test('cleanMonths keeps only valid month and day keys', () => {
  const m = cleanMonths({'2026-11': {days: {'2026-11-01': {s: []}, 'bad': {}}}, 'nope': {}});
  assert.deepEqual(Object.keys(m), ['2026-11']);
  assert.deepEqual(Object.keys(m['2026-11'].days), ['2026-11-01']);
});
test('session minutes, including past midnight', () => {
  assert.equal(sessMin({i: '08:00', o: '16:30'}, '2026-11-26'), 510);
  assert.equal(sessMin({i: '22:00', o: '02:00'}, '2026-11-26'), 240);
  assert.equal(workMin({s: [{i: '08:00', o: '12:00'}, {i: '12:30', o: '17:00'}]}, '2026-11-23'), 510);
});
test('daily standard: 9h Sun-Wed, 8.5h Thursday, 0 on weekend', () => {
  assert.equal(stdFor('2026-11-29', S), 540);   // Sunday
  assert.equal(stdFor('2026-11-26', S), 510);   // Thursday
  assert.equal(stdFor('2026-11-27', S), 0);     // Friday
  assert.equal(absDayMin('2026-11-27', S), 540);
  assert.equal(absMin({a: {t: 'vac', p: 0.5}}, '2026-11-26', S), 255);
});
test('findOpen returns the latest open session', () => {
  const months = {'2026-11': {days: {'2026-11-28': {s: [{i: '08:00', o: null}]}, '2026-11-29': {s: [{i: '08:00', o: '09:00'}, {i: '10:00', o: null}]}}}};
  assert.deepEqual(findOpen(months), {dk: '2026-11-29', idx: 1});
  assert.equal(findOpen({}), null);
});
test('empty day detection and normalization', () => {
  assert.ok(isEmptyDay({s: [], a: null, n: '  '}));
  assert.ok(!isEmptyDay({s: [], a: null, n: '', f: true}));
  assert.deepEqual(normalizeDay({s: [{i: '08:00'}], n: 'x'}), {s: [{i: '08:00', o: null}], a: null, n: 'x'});
});
test('settings never contain wage or leave balances', () => {
  const s = fixSettings({std: '8,5', wage: 99, leave: {vac: {bal: 10}}});
  tlog('settings', 'fixSettings', s);
  assert.equal(s.std, 8.5); assert.equal(s.wage, undefined); assert.equal(s.leave, undefined);
});

import { wxScene } from '../../js/entities/weatherScene.js';
test('weather: measured rain overrides a fog / cloud code', () => {
  assert.equal(wxScene(45, true), 'fog');
  assert.equal(wxScene(45, true, {rain: true}), 'rain');
  assert.equal(wxScene(3, false, {rain: true}), 'rain');
  assert.equal(wxScene(95, true, {rain: true}), 'storm');
  assert.equal(wxScene(2, false), 'night');
  assert.equal(wxScene(3, true, {snow: true}), 'snow');
});

import { currentSession, activeSession } from '../../js/entities/workDay.js';
test('main button: a clock-out entered ahead of time keeps the session current until then', () => {
  const now = new Date(); now.setHours(9, 30, 0, 0);
  const dk = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const months = {[dk.slice(0, 7)]: {days: {[dk]: {s: [{i: '08:00', o: '12:20'}], a: null, n: ''}}}};
  const cur = currentSession(months, now);
  tlog('workDay', 'planned session', cur);
  assert.deepEqual([cur.planned, cur.idx, cur.minutes], [true, 0, 90]);
  const after = new Date(now); after.setHours(12, 20);
  assert.equal(currentSession(months, after), null);          // 12:20 itself: already out
  const open = {[dk.slice(0, 7)]: {days: {[dk]: {s: [{i: '08:00', o: null}], a: null, n: ''}}}};
  assert.equal(currentSession(open, now).planned, false);     // a normal open session
  assert.equal(activeSession({}, now), null);
});

test('partial absence by hours: absMin uses explicit minutes, works alongside attendance', () => {
  const dk = '2026-11-25';                       // a weekday, standard 9h = 540 min
  const full = absDayMin(dk, S);
  // attendance 07:30-15:00 (450 min) + 2.5h sick on the rest of the day
  const day = cleanDay({s: [{i: '07:30', o: '15:00'}], a: {t: 'sick', p: 1, h: 150}});
  assert.equal(day.a.h, 150, 'custom minutes preserved by cleanDay');
  assert.equal(workMin(day, dk), 450, 'attendance counted');
  assert.equal(absMin(day, dk, S), 150, 'absence = the explicit 2.5h, not a full/half day');
  // counts as a fraction of a standard day, not a whole day
  assert.ok(Math.abs(absDays(day, dk, S) - 150 / full) < 1e-9, 'absence counts as a day-fraction');
});

test('absence without custom hours still uses full/half portion', () => {
  const dk = '2026-11-25', full = absDayMin(dk, S);
  assert.equal(absMin(cleanDay({a: {t: 'vac', p: 1}}), dk, S), full, 'full day');
  assert.equal(absMin(cleanDay({a: {t: 'vac', p: 0.5}}), dk, S), full / 2, 'half day');
  assert.equal(absDays(cleanDay({a: {t: 'vac', p: 0.5}}), dk, S), 0.5, 'half day counts as 0.5');
});

test('cleanDay rejects absurd or invalid custom absence hours', () => {
  assert.equal(cleanDay({a: {t: 'sick', p: 1, h: -5}}).a.h, undefined, 'negative dropped');
  assert.equal(cleanDay({a: {t: 'sick', p: 1, h: 99999}}).a.h, 1440, 'capped at 24h');
});