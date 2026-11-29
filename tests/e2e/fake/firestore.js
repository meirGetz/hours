// In-memory fake of the Firestore API surface used by the app (for tests only).
const G = globalThis;
G.__db = G.__db || new Map();       // path -> data
G.__writes = G.__writes || [];
const listeners = new Set();
export class Timestamp {
  constructor(ms){ this._ms = ms; }
  static fromDate(d){ return new Timestamp(d.getTime()); }
  static now(){ return new Timestamp(Date.now()); }
  toMillis(){ return this._ms; } toDate(){ return new Date(this._ms); }
  toJSON(){ return {__ts: this._ms}; }
}
const SERVER_TS = {__serverTs: true};
export const serverTimestamp = () => SERVER_TS;
function clone(v){
  if(v === SERVER_TS) return Timestamp.now();
  if(v instanceof Timestamp) return new Timestamp(v._ms);
  if(Array.isArray(v)) return v.map(clone);
  if(v && typeof v === 'object'){ const o = {}; for(const k in v) if(v[k] !== undefined) o[k] = clone(v[k]); return o; }
  return v;
}
// seed: plain objects, {__ts:ms} → Timestamp
function revive(v){
  if(v && typeof v === 'object' && '__ts' in v) return new Timestamp(v.__ts);
  if(Array.isArray(v)) return v.map(revive);
  if(v && typeof v === 'object'){ const o = {}; for(const k in v) o[k] = revive(v[k]); return o; }
  return v;
}
if(G.__seed && !G.__seeded){ G.__seeded = true; for(const [p, d] of Object.entries(G.__seed)) G.__db.set(p, revive(d)); }

let autoId = 0;
export function initializeFirestore(){ return {type: 'db'}; }
export const persistentLocalCache = () => ({}); export const persistentMultipleTabManager = () => ({});
export async function terminate(){} export async function clearIndexedDbPersistence(){}
const join = segs => segs.join('/');
export function doc(base, ...segs){
  if(base && base.type === 'col' && !segs.length) return {type: 'doc', path: base.path + '/auto' + String(++autoId).padStart(4, '0'), get id(){ return this.path.split('/').pop(); }};
  const path = base.type === 'db' ? join(segs) : base.path + '/' + join(segs);
  return {type: 'doc', path, id: path.split('/').pop()};
}
export function collection(base, ...segs){ const path = base.type === 'db' ? join(segs) : base.path + '/' + join(segs); return {type: 'col', path}; }
export const where = (f, op, v) => ({f, op, v});
export const limit = n => ({limit: n});
export function query(col, ...cs){ return {type: 'col', path: col.path, cs}; }
const snapDoc = (path) => { const d = G.__db.get(path); return {id: path.split('/').pop(), ref: {path}, exists: () => d !== undefined, data: () => d === undefined ? undefined : clone(d)}; };
function colDocs(q){
  const depth = q.path.split('/').length + 1;
  let ds = [...G.__db.keys()].filter(p => p.startsWith(q.path + '/') && p.split('/').length === depth).sort().map(snapDoc);
  for(const c of q.cs || []){
    if(c.f){ ds = ds.filter(s => { const v = s.data()[c.f]; return c.op === '==' ? v === c.v : c.op === 'array-contains' ? Array.isArray(v) && v.includes(c.v) : true; }); }
    if(c.limit) ds = ds.slice(0, c.limit);
  }
  return {docs: ds, empty: !ds.length, size: ds.length, forEach: f => ds.forEach(f), metadata: {fromCache: false, hasPendingWrites: false}};
}
export async function getDoc(r){ return snapDoc(r.path); }
export async function getDocs(q){ return colDocs(q); }
function notify(){ queueMicrotask(() => listeners.forEach(l => l.fire())); }
function write(op, path, data){ G.__writes.push({op, path, data: data === undefined ? null : JSON.parse(JSON.stringify(clone(data)))}); }
function applySet(path, data, opts){ const v = opts && opts.merge ? Object.assign(clone(G.__db.get(path) || {}), clone(data)) : clone(data); G.__db.set(path, v); write('set', path, data); }
function applyUpdate(path, data){ if(!G.__db.has(path)) throw Object.assign(new Error('not-found'), {code: 'not-found'}); G.__db.set(path, Object.assign(clone(G.__db.get(path)), clone(data))); write('update', path, data); }
function applyDelete(path){ G.__db.delete(path); write('delete', path); }
export async function setDoc(r, data, opts){ applySet(r.path, data, opts); notify(); }
export async function updateDoc(r, data){ applyUpdate(r.path, data); notify(); }
export async function deleteDoc(r){ applyDelete(r.path); notify(); }
export function writeBatch(){
  const ops = [];
  return {set: (r, d, o) => ops.push(() => applySet(r.path, d, o)), update: (r, d) => ops.push(() => applyUpdate(r.path, d)), delete: r => ops.push(() => applyDelete(r.path)),
    commit: async () => { ops.forEach(f => f()); notify(); }};
}
export function onSnapshot(target, a, b, c){
  let cb = a, err = b; if(typeof a === 'object' && typeof b === 'function'){ cb = b; err = c; }
  const l = {fire: () => { try{ cb(target.type === 'doc' ? snapDoc(target.path) : colDocs(target)); }catch(e){ console.error('listener', e); } }};
  listeners.add(l); setTimeout(l.fire, 30);
  return () => listeners.delete(l);
}
