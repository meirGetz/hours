"""End-to-end tests: runs the real app in headless Chrome against an in-memory fake Firebase.

  python3 tests/e2e/run_all.py          (needs: pip install playwright, and Chrome)

expected.json was recorded from the single-file version before the refactor, so these tests prove
that screens, texts and database writes did not change.
Output: tests/logs/e2e.log (test steps + the app's own debug logs) and tests/screenshots/*.png
"""
import asyncio, json, os, sys, threading, functools, http.server, re, datetime
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__))
from seed import seed

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
LOGS = os.path.join(ROOT, 'tests', 'logs'); SHOTS = os.path.join(ROOT, 'tests', 'screenshots')
os.makedirs(LOGS, exist_ok=True); os.makedirs(SHOTS, exist_ok=True)
LOG = open(os.path.join(LOGS, 'e2e.log'), 'w', encoding='utf-8')
def log(msg): line = f'{datetime.datetime.now().isoformat(timespec="seconds")} {msg}'; print(line); LOG.write(line + '\n'); LOG.flush()
EXPECTED = json.load(open(os.path.join(HERE, 'expected.json'), encoding='utf-8'))
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
PORT = 8765
failures = []

def serve():
  class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
  http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Quiet, directory=ROOT)).serve_forever()

RECORD = os.environ.get('RECORD', '').split(',')   # RECORD=admin,ns → accept the current output as the new expectation
def check(name, actual, expected=None):
  if expected is None and name in RECORD:
    EXPECTED[name] = actual
    json.dump(EXPECTED, open(os.path.join(HERE, 'expected.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
  exp = EXPECTED.get(name) if expected is None else expected
  ok = actual == exp
  log(f'{"PASS" if ok else "FAIL"} {name}')
  if not ok: failures.append(name); log(f'   expected: {str(exp)[:300]}\n   actual:   {str(actual)[:300]}')

async def open_app(p, user={'uid': 'u1', 'email': 'meir@x.com', 'displayName': 'מאיר'}, extra='', suffix='', touch=False):
  b = await p.chromium.launch(executable_path=CHROME)
  ctx = await b.new_context(viewport={'width': 390, 'height': 844}, has_touch=touch, is_mobile=touch, timezone_id='Asia/Jerusalem', locale='he-IL')
  async def route(r):
    u = r.request.url
    if 'gstatic.com/firebasejs' in u:
      f = 'app.js' if 'firebase-app' in u else 'auth.js' if 'firebase-auth' in u else 'firestore.js'
      return await r.fulfill(path=os.path.join(HERE, 'fake', f), content_type='application/javascript')
    if u.startswith(f'http://127.0.0.1:{PORT}'): return await r.continue_()
    return await r.abort()
  await ctx.route('**/*', route)
  pg = await ctx.new_page()
  pg.on('pageerror', lambda e: (failures.append('pageerror'), log(f'PAGE ERROR {e}')))
  await pg.clock.set_fixed_time('2026-11-29T15:00:00+02:00')
  look = json.dumps({'theme': 'light', 'font': 'Heebo', 'size': 'm', 'wx': 'off'})
  await pg.add_init_script(f"""window.__TEST__=true; window.__seed={json.dumps(seed())}; window.__user={json.dumps(user)};
    if(!sessionStorage.getItem('init')){{sessionStorage.setItem('init','1');localStorage.setItem('hours.bid.u1','b1');localStorage.setItem('hours.look.v1',{json.dumps(look)});}}
    window.open=(u)=>({{}}); {extra}""")
  await pg.goto(f'http://127.0.0.1:{PORT}/index.html{suffix}')
  await pg.wait_for_timeout(1500)
  return b, pg

async def dump_app_logs(pg, title):
  for e in await pg.evaluate('hoursLogs()'): LOG.write(f'   app [{e["scope"]}] {e["level"]} {e["msg"]} {json.dumps(e.get("data", ""), ensure_ascii=False)[:200]}\n')
  log(f'--- end of app logs: {title}')

text = lambda pg, id: pg.evaluate(f"document.getElementById('{id}').innerText")
async def shot(pg, name): await pg.wait_for_timeout(300); await pg.screenshot(path=os.path.join(SHOTS, name + '.png'))

async def main_flow(p):
  log('== main flow: clock, edit, absence, month, export, restore, CSV, calculator, admin, owner')
  b, pg = await open_app(p)
  await shot(pg, '01_today'); check('today', await text(pg, 'paneToday'))
  await pg.click('#mainBtn'); await pg.wait_for_timeout(300); await pg.click('#mainBtn'); await pg.wait_for_timeout(300)
  check('today2', await text(pg, 'paneToday'))
  await pg.click('#tabbar [data-route=month]'); await pg.wait_for_timeout(400); await shot(pg, '02_month')
  check('month', await text(pg, 'paneMonth'))
  await pg.click('.day[data-dk="2026-11-25"]'); await pg.wait_for_timeout(300); check('edit', await text(pg, 'sheet'))
  await pg.fill('#note', 'עודכן בבדיקה'); await pg.click('#save'); await pg.wait_for_timeout(300)
  await pg.click('#tabbar [data-route=today]'); await pg.wait_for_timeout(300)
  await pg.click('#absToday'); await pg.wait_for_timeout(300)
  await pg.click('#absSeg button[data-t="vac"]'); await pg.click('#portSeg button[data-p="0.5"]'); await pg.wait_for_timeout(100)
  check('abs', await text(pg, 'sheet')); await pg.click('#save'); await pg.wait_for_timeout(300)
  check('today3', await text(pg, 'paneToday'))
  await pg.click('#tabbar [data-route=month]'); await pg.wait_for_timeout(300)
  await pg.click('.day[data-dk="2026-11-22"]'); await pg.wait_for_timeout(200); await pg.click('#addS'); await pg.wait_for_timeout(100)
  await pg.fill('.sess input[data-k="o"]', '17:15'); await pg.click('#save'); await pg.wait_for_timeout(300)
  await pg.click('.day[data-dk="2026-11-26"]'); await pg.wait_for_timeout(200); await pg.click('#clear'); await pg.click('#clear'); await pg.wait_for_timeout(300)
  check('month2', await text(pg, 'paneMonth'))
  await pg.click('#actBtn'); await pg.wait_for_timeout(200); await pg.click('#sheet button:has-text("ייצוא החודש")'); await pg.wait_for_timeout(300)
  exp = await pg.evaluate("document.getElementById('expTxt').textContent"); check('export', exp); await pg.click('#closeExp')
  await pg.click('#tabbar [data-route=settings]'); await pg.wait_for_timeout(400); check('settings', await text(pg, 'paneSettings'))
  await pg.click('#fullBk'); await pg.wait_for_timeout(300); check('full', await pg.evaluate("document.getElementById('expTxt').textContent")); await pg.click('#closeExp')
  await pg.click('#tabbar [data-route=month]'); await pg.wait_for_timeout(400)
  await pg.click('#actBtn'); await pg.wait_for_timeout(200); await pg.click('#sheet button:has-text("שחזור")'); await pg.wait_for_timeout(200)
  await pg.fill('#rTxt', exp); await pg.dispatch_event('#rTxt', 'input'); check('restorePrev', await text(pg, 'rPrev'))
  await pg.click('#rGo'); await pg.wait_for_timeout(300); check('month3', await text(pg, 'paneMonth'))
  await pg.click('#actBtn'); await pg.wait_for_timeout(200); await pg.click('#sheet button:has-text("CSV")'); await pg.wait_for_timeout(600)
  check('csv', await text(pg, 'sheet')); await pg.click('#cX')
  await pg.click('#actBtn'); await pg.wait_for_timeout(200); await pg.click('#sheet button:has-text("מחשבון")'); await pg.wait_for_timeout(200)
  await pg.fill('#calcRate', '50'); await pg.dispatch_event('#calcRate', 'input'); await pg.wait_for_timeout(100)
  check('calc', await text(pg, 'sheet')); await pg.click('#calcX')
  await pg.click('#tabbar [data-route=settings]'); await pg.wait_for_timeout(400); await pg.click('#lookBtn'); await pg.wait_for_timeout(200)
  await pg.click('#lkTheme [data-v="dark"]'); await pg.wait_for_timeout(200); await pg.click('#lkX')
  await pg.click('#tabbar [data-route=today]'); await shot(pg, '03_today_dark')
  await pg.click('#tabAdmin'); await pg.wait_for_timeout(800); await shot(pg, '04_admin'); check('admin', await text(pg, 'aBody'))
  # the "waiting for approval" alert must sit at the very top of the admin tab (above the presence card), seen without scrolling
  pend = await pg.evaluate("""(() => { const a = document.getElementById('aPend'), pr = document.getElementById('aPresence');
    if(!a) return 'missing'; return a.getBoundingClientRect().top < pr.getBoundingClientRect().top ? 'top' : 'below'; })()""")
  check('pending alert at top of admin', pend, 'top')
  check('presence', await text(pg, 'aPresence'))
  dots = await pg.evaluate("[...document.querySelectorAll('#aPresence .prow')].map(r => r.querySelector('.pname').textContent + ':' + (r.querySelector('.dot.in') ? 'in' : 'out'))")
  check('presence dots', dots, ['מאיר:in', 'דנה:out'])
  # live update: Dana clocks in from another device -> her dot turns green without refreshing
  await pg.evaluate("""(async () => { const m = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');
    const p = 'businesses/b1/users/u2/data/m-2026-11'; const d = JSON.parse(JSON.stringify(window.__db.get(p)));
    d.days['2026-11-29'] = {s: [{i: '14:00', o: null}], a: null, n: ''}; await m.setDoc({type: 'doc', path: p}, d); })()""")
  await pg.wait_for_timeout(500)
  dots = await pg.evaluate("[...document.querySelectorAll('#aPresence .prow')].map(r => r.querySelector('.pname').textContent + ':' + (r.querySelector('.dot.in') ? 'in' : 'out'))")
  check('presence live update', dots, ['דנה:in', 'מאיר:in'])
  await shot(pg, '04b_admin_presence')
  await pg.evaluate("document.querySelectorAll('#aBody details.days').forEach(d => d.open = true)")
  await shot(pg, '04c_admin_open')
  await pg.click('#aOrg'); await pg.wait_for_timeout(300); check('org', await text(pg, 'sheet'))
  await pg.click('#sheet [data-apr="u3"]'); await pg.select_option('select[data-mgr="u3"]', 'u2'); await pg.click('#orgSave'); await pg.wait_for_timeout(300)
  await pg.click('#aNs'); await pg.wait_for_timeout(500); check('ns', await text(pg, 'sheet')); await pg.click('#nsX')
  await pg.click('#aNsSet'); await pg.wait_for_timeout(500); await pg.click('#nsSave'); await pg.wait_for_timeout(300)
  await pg.click('#aAdmins'); await pg.wait_for_timeout(300); check('bizAdmins', await text(pg, 'sheet')); await pg.click('#adX')
  await pg.click('#aBody [data-hist="u1|2026-11-25"]'); await pg.wait_for_timeout(300); check('history', await text(pg, 'sheet')); await pg.click('#hX')
  await pg.click('#tabbar [data-route=today]'); await pg.wait_for_timeout(400); await pg.click('#bizBtn'); await pg.wait_for_timeout(200); check('biz', await text(pg, 'sheet')); await pg.click('#bzX')
  await pg.click('#ownerBtn'); await pg.wait_for_timeout(500); check('owner', await text(pg, 'sheet')); await pg.click('#owX')
  writes = [f"{w['op']} {re.sub(r'auto[0-9]{4}', 'AUTO', w['path'])}" for w in await pg.evaluate('window.__writes')]
  check('__writes', [w for w in writes if 'u2/data/m-2026-11' not in w])   # minus the simulated write from 'another device'
  await dump_app_logs(pg, 'main flow'); await b.close()

async def project_picker(p):
  log('== project button opens the picker and changes the open session')
  b, pg = await open_app(p)
  await pg.click('#projBtn'); await pg.wait_for_timeout(300); await pg.click('#ppSeg button:has-text("ACME")'); await pg.wait_for_timeout(300)
  day = await pg.evaluate("window.__db.get('businesses/b1/users/u1/data/m-2026-11').days['2026-11-29']")
  check('project on session', [day['s'][0].get('c'), day['s'][0].get('t')], ['ACME Ltd', 'Support'])
  await dump_app_logs(pg, 'project'); await b.close()

async def security(p):
  log('== security: malicious text in every field never runs, and attachments never open as a web page')
  poison = """window.__pwn=[];
    const PAY = t => 'X"\\'><img src=x onerror="__pwn.push(\\''+t+'\\')"><svg onload="__pwn.push(\\''+t+'\\')"></svg>';
    const KEEP = new Set(['i','o','at','createdAt','role','uid','bid','code','codeHash','type','data','action','by','manager','ancestors','dk']);
    const walk = (o, k) => Array.isArray(o) ? o.map(v => walk(v, k)) : o && typeof o === 'object'
      ? Object.fromEntries(Object.entries(o).map(([kk, v]) => [kk, KEEP.has(kk) || (kk === 't' && o.p != null) ? v : walk(v, kk)]))
      : typeof o === 'string' && o && !/^\\d/.test(o) ? PAY(k) : o;
    for(const k in window.__seed) window.__seed[k] = walk(window.__seed[k], k.split('/').pop());
    window.__seed['businesses/b1/users/u2/files/2026-11-25'] = {name: 'a.jpg', type: 'text/html', data: btoa('<script>opener.__pwn.push("attachment")</script>'), size: 9, at: '2026-11-25'};
    window.__opened = []; window.open = (u) => { window.__opened.push(u); return {}; };"""
  b, pg = await open_app(p, extra=poison)
  go = lambda *a: pg.evaluate("a => import('/js/routes/router.js').then(m => m.go(...a))", list(a))
  for s in [('month',), ('day', '2026-11-25'), ('day', '2026-11-23'), ('project',), ('export', '2026-11'), ('export', None), ('csv',), ('calc',),
            ('history', 'u1', '2026-11-25', 'x'), ('admin',), ('org',), ('nsSettings',), ('nsExport',), ('businesses',), ('bizAdmins',), ('owner',), ('settings',)]:
    await go(*s); await pg.wait_for_timeout(400)
  await pg.evaluate("document.querySelectorAll('#paneAdmin details').forEach(e => e.open = true)")
  await go('attachment', 'u2', '2026-11-25'); await pg.wait_for_timeout(500)
  check('injected text never runs', [await pg.evaluate('window.__pwn'), await pg.evaluate("document.querySelectorAll('img[src=x],svg[onload]').length")], [[], 0])
  check('attachment opens only as image/pdf', await pg.evaluate("Promise.all(__opened.map(u => fetch(u).then(r => r.headers.get('content-type'))))"), ['image/jpeg'])
  await b.close()

async def swipe_tabs(p):
  log('== swipe between the four tabs, and a swipe does not count as a tap')
  b, pg = await open_app(p)
  async def swipe(dx):
    await pg.mouse.move(200, 420); await pg.mouse.down()
    for k in range(1, 11): await pg.mouse.move(200 + dx * k / 10, 422); await pg.wait_for_timeout(16)
    await pg.mouse.up(); await pg.wait_for_timeout(500)
  seen = []
  for i in range(4):
    seen.append(await pg.evaluate("document.querySelector('#tabbar .on').dataset.route")); await swipe(220)
  check('swipe order', seen, ['today', 'month', 'admin', 'settings'])
  await swipe(-220); await swipe(-220)
  check('swipe back', await pg.evaluate("document.querySelector('#tabbar .on').dataset.route"), 'month')
  check('swipe did not open a day', await pg.evaluate("document.getElementById('ov').classList.contains('show')"), False)
  await b.close()
  # an employee without admin rights: the admin tab is skipped
  b, pg = await open_app(p, user={'uid': 'u2', 'email': 'dana@x.com', 'displayName': 'דנה'})
  seen = []
  for i in range(3):
    seen.append(await pg.evaluate("document.querySelector('#tabbar .on').dataset.route")); await swipe(220)
  check('swipe without admin', seen, ['today', 'month', 'settings'])
  await b.close()
  # a real finger (touch events), like on a phone, also slightly diagonal
  b, pg = await open_app(p, touch=True); cdp = await pg.context.new_cdp_session(pg)
  async def finger(dx, dy):
    pt = lambda x, y: [{'x': x, 'y': y, 'id': 1}]
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': pt(195, 430)})
    for k in range(1, 13):
      await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': pt(195 + dx * k / 12, 430 + dy * k / 12)}); await asyncio.sleep(0.016)
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(600)
    return await pg.evaluate("document.querySelector('#tabbar .on').dataset.route")
  seen = [await finger(160, 0), await finger(160, 40), await finger(160, 0), await finger(-160, 30)]
  check('finger swipe', seen, ['month', 'admin', 'settings', 'admin'])
  await pg.click('#tabbar [data-route=month]'); await pg.wait_for_timeout(500)
  before = await pg.evaluate("document.getElementById('paneMonth').scrollTop")
  await finger(0, -250)
  check('finger scrolls down, stays on tab', [await pg.evaluate("document.getElementById('paneMonth').scrollTop") > before, await pg.evaluate("document.querySelector('#tabbar .on').dataset.route")], [True, 'month'])
  await b.close()

async def invite_link(p):
  log('== invite link: ?join=CODE pre-fills the join field for a new employee, and is stripped from the URL')
  b, pg = await open_app(p, user={'uid': 'u9', 'email': 'newbie@x.com', 'displayName': 'עובד חדש'}, suffix='?join=K7PM-3QRX-9TLD')
  r = await pg.evaluate("""(() => ({
    joinBox: getComputedStyle(document.getElementById('joinBox')).display !== 'none',
    field: document.getElementById('joinCode').value,
    urlClean: location.search === '',
    stash: sessionStorage.getItem('hours.join')
  }))()""")
  check('invite link pre-fills code', [r['joinBox'], r['field'], r['urlClean'], r['stash']],
        [True, 'K7PM-3QRX-9TLD', True, 'K7PM-3QRX-9TLD'])
  await b.close()

async def access_states(p):
  log('== who sees what: signed out, waiting for approval, no business, blocked, deactivated')
  cases = [('signed out', None, '', 'התחברות עם Google'), ('waiting', {'uid': 'u3', 'email': 'yossi@x.com', 'displayName': 'יוסי'}, '', 'Waiting for admin approval'),
    ('no business', {'uid': 'u9', 'email': 'n@x.com', 'displayName': 'n'}, '', 'Join your business'),
    ('blocked', {'uid': 'u2', 'email': 'dana@x.com', 'displayName': 'דנה'}, "window.__seed['businesses/b1/org/u2'].blocked=true;", 'חסום'),
    ('deactivated', {'uid': 'u1', 'email': 'meir@x.com', 'displayName': 'מאיר'}, "window.__seed['businesses/b1'].active=false;window.__seed['businesses/b2'].active=false;", 'הושבת')]
  for name, user, extra, want in cases:
    b, pg = await open_app(p, user=user, extra=extra)
    shown = await pg.evaluate("document.getElementById('login').classList.contains('show')")
    t = await text(pg, 'login')
    check(f'access: {name}', shown and want in t, True)
    await b.close()

async def main():
  threading.Thread(target=serve, daemon=True).start()
  async with async_playwright() as p:
    await main_flow(p); await project_picker(p); await swipe_tabs(p); await security(p); await invite_link(p); await access_states(p)
  log(f'RESULT: {"ALL PASSED" if not failures else "FAILED: " + ", ".join(failures)}')
  sys.exit(1 if failures else 0)

asyncio.run(main())
