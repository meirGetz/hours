// Debug logs. OFF by default, so regular use costs nothing.
// Turn on: open the app with ?debug=1 (stays on for this device), turn off with ?debug=0.
// Only the last 200 entries are kept in memory. Read them in the browser console with hoursLogs(),
// or download them with hoursLogs.download(). Tests switch logging on and save the entries to a file.
const MAX = 200;
const KEY = 'hours.debug';
const buf = [];

function readFlag(){
  try{
    const q = new URLSearchParams(location.search).get('debug');
    if(q === '1') localStorage.setItem(KEY, '1');
    if(q === '0') localStorage.removeItem(KEY);
    return globalThis.__TEST__ === true || localStorage.getItem(KEY) === '1';
  }catch(e){ return false; }
}
export const enabled = readFlag();

function add(level, scope, msg, data){
  if(!enabled) return;
  const e = {t: new Date().toISOString(), level, scope, msg};
  if(data !== undefined){ try{ e.data = JSON.parse(JSON.stringify(data)); }catch(x){ e.data = String(data); } }
  buf.push(e); if(buf.length > MAX) buf.shift();
  (level === 'error' ? console.error : level === 'warn' ? console.warn : console.debug)(`[${scope}] ${msg}`, data ?? '');
}

/** const log = logger('auth'); log.info('signed in', {uid}) */
export const logger = scope => ({
  info: (msg, data) => add('info', scope, msg, data),
  warn: (msg, data) => add('warn', scope, msg, data),
  error: (msg, data) => add('error', scope, msg, data)
});

export const getLogs = () => buf.slice();

if(enabled){
  const api = () => getLogs();
  api.clear = () => { buf.length = 0; };
  api.download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([buf.map(e => JSON.stringify(e)).join('\n')], {type: 'text/plain'}));
    a.download = 'hours-logs.txt'; a.click();
  };
  globalThis.hoursLogs = api;
  addEventListener('error', e => add('error', 'window', e.message, {src: e.filename, line: e.lineno}));
  addEventListener('unhandledrejection', e => add('error', 'promise', String(e.reason && (e.reason.code || e.reason.message) || e.reason)));
}
