// Business join codes: 12 random characters, shown once, stored only as a SHA-256 hash.
export const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // 32 chars, without O/0/I/1
export const normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export function genCode(){
  const r = new Uint32Array(12); crypto.getRandomValues(r);    // 2^32 divides by 32 → no bias
  const c = [...r].map(x => CODE_ABC[x % 32]).join('');
  return c.slice(0, 4) + '-' + c.slice(4, 8) + '-' + c.slice(8);
}
export async function sha256hex(t){
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
export const codeHash = code => sha256hex(normCode(code));

/** The address of this app, without query or hash (so it works on any host) */
export function appUrl(){ return location.origin + location.pathname.replace(/index\.html$/, ''); }

/** A one-tap invite link that pre-fills the join code when the employee opens the app */
export function joinLink(code){ return appUrl() + '?join=' + encodeURIComponent(code); }

/** WhatsApp / mail / SMS invite: one message with the join link */
export function joinMessage(bizName, code){
  return `הוזמנת לדיווח השעות של ${bizName}.
להצטרפות לחץ/י על הקישור והתחבר/י עם חשבון Google:
${joinLink(code)}

הקישור מיועד לעובדי העסק בלבד, אין להעביר אותו הלאה.`;
}

const PJ = 'hours.join';
/** Called once at startup: stash any ?join=CODE and strip it from the URL (so a refresh/bookmark won't keep it) */
export function captureJoinCode(){
  const c = new URLSearchParams(location.search).get('join');
  if(!c) return;
  try{ sessionStorage.setItem(PJ, c); }catch(e){}
  try{ const u = new URL(location.href); u.searchParams.delete('join'); history.replaceState(null, '', u.pathname + u.search + u.hash); }catch(e){}
}
export function pendingJoinCode(){ try{ return sessionStorage.getItem(PJ) || ''; }catch(e){ return ''; } }
export function clearPendingJoinCode(){ try{ sessionStorage.removeItem(PJ); }catch(e){} }

