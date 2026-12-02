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

/** The invitation text an owner sends to a new employee, with the join code */
/** Instructions only (no code) — the code is sent as a separate WhatsApp message so it can be copied alone */
export function inviteText(bizName){
  return `הוזמנת לדיווח השעות של ${bizName}.
1. היכנס/י: ${appUrl()}
2. התחבר/י עם חשבון Google
3. הזן/י את קוד ההצטרפות שבהודעה הבאה.

הקוד מיועד לעובדי העסק בלבד, אין להעביר אותו הלאה.`;
}

export function joinMessage(bizName, code){
  return `הוזמנת לדיווח השעות של ${bizName}.
1. היכנס/י: ${appUrl()}
2. התחבר/י עם חשבון Google
3. הזן/י את הקוד: ${code}

הקוד מיועד לעובדי העסק בלבד, אין להעביר אותו הלאה.`;
}
