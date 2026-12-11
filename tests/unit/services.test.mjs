import test from 'node:test';
import assert from 'node:assert/strict';
import { monthStats, usedDays } from '../../js/services/statsService.js';
import { payBreakdown, sickPositions, sickFactor, globalBreakdown, stdMinInRange } from '../../js/services/payrollService.js';
import { csvSafe, excelCsv } from '../../js/services/csvService.js';
import { nsCsv, nsEmp, allOptions } from '../../js/services/netsuiteService.js';
import { monthText, parseMessage, fullBackupText } from '../../js/services/messageService.js';
import { userRows, sumRows, dayMatch } from '../../js/services/reportService.js';
import { normalizeNsCfg } from '../../js/entities/netsuiteConfig.js';
import { computeAncestors, treeOrder } from '../../js/entities/orgTree.js';
import { normCode, CODE_ABC } from '../../js/entities/joinCode.js';
import { tlog, S } from './helpers.mjs';

const months = {'2026-11': {days: {
  '2026-11-22': {s: [{i: '08:00', o: '17:00'}], a: null, n: ''},
  '2026-11-23': {s: [{i: '08:00', o: '12:00', c: 'ACME Ltd', t: 'Support'}, {i: '12:30', o: '17:00'}], a: null, n: 'x'},
  '2026-11-24': {s: [], a: {t: 'child', p: 1}, n: '', f: true},
  '2026-11-25': {s: [], a: {t: 'sick', p: 1}, n: ''},
  '2026-11-26': {s: [{i: '08:00', o: '19:00'}], a: null, n: '', r: true},
  '2026-11-27': {s: [{i: '10:00', o: '12:00'}], a: null, n: ''},
  '2026-11-20': {s: [{i: '08:00', o: '12:30'}], a: {t: 'vac', p: 0.5}, n: ''}
}}};
const user = {uid: 'u1abcdefgh', name: 'מאיר', email: 'm@x.com', months, settings: {...S, nsUser: {name: '100 Meir', customer: '', task: ''}}};
const ns = normalizeNsCfg({map: {work: {customer: 'BIZ', task: 'Std'}, child: {customer: 'BIZ', task: 'Child'}, sick: {customer: 'BIZ', task: 'Sick'}, vac: {customer: 'BIZ', task: 'Vac'}}, options: [{customer: 'ACME Ltd', task: 'Support'}]});

test('month statistics', () => {
  const st = monthStats(months, S, '2026-11');
  tlog('stats', 'monthStats', st);
  assert.equal(st.worked, 5);
  assert.equal(st.a.child, 1); assert.equal(st.a.vac, 0.5);
  assert.equal(usedDays(months, 'sick', '2026-11-01', '2026-11-30'), 2);   // child counts as sick
  assert.equal(usedDays(months, 'vac', '2026-11-01', '2026-11-30'), 0.5);
});
test('sick pay by law: day 1 unpaid, days 2-3 half, then full', () => {
  const pos = sickPositions(months);
  assert.deepEqual([pos['2026-11-24'], pos['2026-11-25']], [1, 2]);
  assert.deepEqual([1, 2, 3, 4].map(sickFactor), [0, 0.5, 0.5, 1]);
  const b = payBreakdown(months, S, '2026-11-01', '2026-11-30', 'law');
  tlog('payroll', 'breakdown', b);
  assert.equal(b.sick0, 540); assert.equal(b.sick50, 540);
  assert.equal(b.ot125, 120); assert.equal(b.ot150, 30);   // Thursday 11h vs 8.5h standard
  assert.equal(b.weekend, 390);   // Friday 27th (2h) + Friday 20th (4.5h)
});
test('CSV cells cannot run Excel formulas', () => {
  for(const v of ['=1+1', '+cmd', '-2+3+cmd', '@SUM(A1)', '  =x']) assert.ok(csvSafe(v).startsWith("'"), v);
  for(const v of ['-0:15', '8.50', '+1:30']) assert.equal(csvSafe(v), v);
  const csv = excelCsv(userRows(user, '2026-11-01', '2026-11-30', 'all'));
  tlog('csv', 'excel lines', csv.split('\r\n').length);
  assert.equal(csv.split('\r\n').length, 8);
});
test('NetSuite CSV groups sessions by project and maps absences', () => {
  const {csv, count, warn} = nsCsv(ns, userRows(user, '2026-11-01', '2026-11-30', 'all'));
  tlog('netsuite', 'csv', {count, warn});
  assert.ok(csv.includes('"ACME Ltd","Support"'));
  assert.ok(csv.includes('"BIZ","Child"'));
  assert.ok(csv.includes('"T","Actual Time"'));   // reserve duty
  assert.equal(nsEmp(ns, user).nsName, '100 Meir');
  assert.equal(allOptions(ns, user.settings).length, 2);
  assert.deepEqual(warn, []);   // everything is mapped
});
test('WhatsApp report round-trips through restore', () => {
  const txt = monthText(months, S, '2026-11', {leave: true});
  tlog('message', 'month text', txt.split('\n').length);
  const back = parseMessage(txt);
  for(const dk of Object.keys(months['2026-11'].days)){
    const a = months['2026-11'].days[dk], b = back.months['2026-11'].days[dk];
    assert.deepEqual(b.s.map(s => [s.i, s.o]), a.s.map(s => [s.i, s.o]), dk);
    assert.deepEqual(b.a, a.a, dk);
  }
  assert.deepEqual(parseMessage(fullBackupText(months, {...S, std: 8})).settings.std, 8);
});
test('report filters and sums', () => {
  const rows = userRows(user, '2026-11-01', '2026-11-30', 'sick');
  assert.equal(rows.length, 1);
  assert.ok(dayMatch('short', '2026-11-20', months['2026-11'].days['2026-11-20'], S) === false);
  const r = sumRows(userRows(user, '2026-11-01', '2026-11-30', 'all'));
  assert.equal(r.days, 5);
});
test('org tree: ancestors, loops and order', () => {
  const team = [{uid: 'a', name: 'א'}, {uid: 'b', name: 'ב'}, {uid: 'c', name: 'ג'}];
  const mgr = {a: '', b: 'a', c: 'b'};
  assert.deepEqual(computeAncestors(team, id => mgr[id]).c, ['b', 'a']);
  assert.deepEqual(treeOrder(team, id => mgr[id]).map(x => x.u.uid + x.depth), ['a0', 'b1', 'c2']);
  assert.throws(() => computeAncestors(team, id => ({a: 'c', b: 'a', c: 'b'})[id]), /לולאה/);
});
test('join codes use an unambiguous alphabet', () => {
  assert.equal(CODE_ABC.length, 32);
  assert.ok(!/[O0I1]/.test(CODE_ABC));
  assert.equal(normCode(' abcd-efgh-jklm '), 'ABCDEFGHJKLM');
});

import { presenceOf, presenceList } from '../../js/services/presenceService.js';
test('presence: open session today = present, older open session = forgotten clock-out', () => {
  const now = new Date(), dk = d => d.toISOString().slice(0, 10), mk = s => s.slice(0, 7);
  const local = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const t = local(now), old = local(new Date(now.getTime() - 5 * 864e5));
  const mo = (k, day) => ({[mk(k)]: {days: {[k]: day}}});
  const inNow = {uid: 'a', name: 'א', org: {blocked: false}, months: mo(t, {s: [{i: '00:00', o: null}]})};
  const left = {uid: 'b', name: 'ב', org: {blocked: false}, months: mo(t, {s: [{i: '00:00', o: '00:01'}]})};
  const stale = {uid: 'c', name: 'ג', org: {blocked: false}, months: mo(old, {s: [{i: '08:00', o: null}]})};
  const blocked = {uid: 'd', name: 'ד', org: {blocked: true}, months: {}};
  assert.equal(presenceOf(inNow).present, true);
  assert.deepEqual([presenceOf(left).present, presenceOf(left).lastOut], [false, '00:01']);
  assert.deepEqual([presenceOf(stale).present, presenceOf(stale).staleDk], [false, old]);
  const list = presenceList([left, stale, inNow, blocked]);
  tlog('presence', 'list', list.map(x => x.u.name + ':' + x.p.present));
  assert.deepEqual(list.map(x => x.u.uid), ['a', 'b', 'c']);   // present first, blocked excluded
});

test('presence: a clock-out entered ahead of time keeps the member present until then', () => {
  const now = new Date(); now.setHours(9, 30, 0, 0);
  const t = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const u = {uid: 'x', name: 'x', org: {blocked: false}, months: {[t.slice(0, 7)]: {days: {[t]: {s: [{i: '08:00', o: '12:20'}]}}}}};
  const p = presenceOf(u, now);
  tlog('presence', 'planned exit', p);
  assert.deepEqual([p.present, p.since, p.plannedOut, p.minutes], [true, '08:00', '12:20', 90]);
  const later = new Date(now); later.setHours(12, 21);
  assert.deepEqual([presenceOf(u, later).present, presenceOf(u, later).lastOut], [false, '12:20']);
  const before = new Date(now); before.setHours(7, 0);
  assert.deepEqual([presenceOf(u, before).present, presenceOf(u, before).lastOut], [false, null]);
});

// ---- join invitation message (owner sends the join code to a new employee) ----
test('joinMessage: includes the business name, the code, and the app link', async () => {
  globalThis.location = { origin: 'https://meirgetz.github.io', pathname: '/hours/index.html', search: '', hash: '' };
  const { joinMessage, appUrl } = await import('../../js/entities/joinCode.js');
  assert.equal(appUrl(), 'https://meirgetz.github.io/hours/');     // query/hash/index.html stripped
  const msg = joinMessage('מוסך כהן', 'K7PM-3QRX-9TLD');
  assert.ok(msg.includes('מוסך כהן'), 'business name');
  assert.ok(msg.includes('K7PM-3QRX-9TLD'), 'code');
  assert.ok(msg.includes('https://meirgetz.github.io/hours/'), 'app link');
});

test('joinLink + joinMessage: one message carrying an invite link with the code', async () => {
  globalThis.location = { origin: 'https://meirgetz.github.io', pathname: '/hours/index.html', search: '', hash: '' };
  const { joinLink, joinMessage } = await import('../../js/entities/joinCode.js');
  assert.equal(joinLink('K7PM-3QRX-9TLD'), 'https://meirgetz.github.io/hours/?join=K7PM-3QRX-9TLD');
  const m = joinMessage('מוסך כהן', 'K7PM-3QRX-9TLD');
  assert.ok(m.includes('מוסך כהן'), 'business name');
  assert.ok(m.includes('?join=K7PM-3QRX-9TLD'), 'invite link with code');
});

test('excelCsv shows a partial absence as its time range, not "מלא"', async () => {
  const { S } = await import('./helpers.mjs');
  const u = {name: 'מאיר', email: 'm@x.com', settings: S};
  const row = {u, dk: '2026-11-24', d: {s: [{i: '07:30', o: '15:00'}], a: {t: 'sick', p: 1, from: '15:00', to: '17:30'}}, w: 450, ab: 150, tot: 600, std: 540};
  const line = excelCsv([row]).split('\r\n')[1];
  assert.ok(line.includes('15:00\u201317:30'), 'range in the "part of day" column');
  assert.ok(!line.includes('מלא'), 'not labelled a full day');
  assert.ok(line.includes('2:30'), 'absence hours shown');
});

// ---- global monthly-salary calculator ----
const DAY9 = {s: [{i: '08:00', o: '17:00'}], a: null, n: ''};   // exactly a 9h standard day
test('stdMinInRange: sums Sun–Thu standards across the range (adapts to the month)', () => {
  assert.equal(stdMinInRange(S, '2026-11-22', '2026-11-26'), 9 * 60 * 4 + 8.5 * 60);   // Sun–Wed 9h + Thu 8.5h
  assert.equal(stdMinInRange(S, '2026-11-27', '2026-11-28'), 0);                        // Fri+Sat: no standard
});

test('global: a month all exactly at standard adds nothing beyond the salary', () => {
  const m = {'2026-11': {days: {'2026-11-22': DAY9, '2026-11-23': DAY9, '2026-11-24': DAY9, '2026-11-25': DAY9}}};
  const b = globalBreakdown(m, S, '2026-11-01', '2026-11-30', 'law');
  assert.deepEqual([b.ot125, b.ot150, b.weekend, b.short, b.sickDeduct], [0, 0, 0, 0, 0]);
});

test('global: overtime on one day and a shortfall on another are not netted', () => {
  const m = {'2026-11': {days: {
    '2026-11-22': {s: [{i: '08:00', o: '19:00'}], a: null},   // 11h -> 2h overtime
    '2026-11-23': {s: [{i: '08:00', o: '14:00'}], a: null}    // 6h  -> 3h shortfall
  }}};
  const b = globalBreakdown(m, S, '2026-11-01', '2026-11-30', 'law');
  assert.equal(b.ot125, 120);   // first 2h over standard
  assert.equal(b.ot150, 0);
  assert.equal(b.short, 180);   // the shortfall stands on its own, not cancelled by the overtime
});

test('global: full vacation/course days change nothing; weekend work is 150%', () => {
  const m = {'2026-11': {days: {
    '2026-11-22': {s: [], a: {t: 'vac', p: 1}},
    '2026-11-23': {s: [], a: {t: 'course', p: 1}},
    '2026-11-27': {s: [{i: '09:00', o: '13:00'}], a: null}    // Friday, 4h
  }}};
  const b = globalBreakdown(m, S, '2026-11-01', '2026-11-30', 'law');
  assert.equal(b.short, 0); assert.equal(b.sickDeduct, 0);
  assert.equal(b.weekend, 240);
});

test('global sick deduction: law deducts the unpaid part; full mode deducts nothing; partial is proportional', () => {
  const full = {'2026-11': {days: {'2026-11-22': {s: [], a: {t: 'sick', p: 1}}}}};        // full sick day, day 1 of streak
  assert.equal(globalBreakdown(full, S, '2026-11-01', '2026-11-30', 'law').sickDeduct, 540);  // day 1 unpaid -> full standard deducted
  assert.equal(globalBreakdown(full, S, '2026-11-01', '2026-11-30', 'full').sickDeduct, 0);   // paid in full -> no deduction
  const partial = {'2026-11': {days: {'2026-11-22': {s: [{i: '08:00', o: '14:30'}], a: {t: 'sick', p: 1, from: '14:30', to: '17:00'}}}}};  // worked + 2.5h sick, day 1
  assert.equal(globalBreakdown(partial, S, '2026-11-01', '2026-11-30', 'law').sickDeduct, 150);  // only the 2.5h sick, day 1 unpaid
});
