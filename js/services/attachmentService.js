// Sick notes: images are shrunk to JPEG, PDFs kept as is, and stored as base64 (one per day).
import { str } from '../core/format.js';

export const MAX_B64 = 900000;   // must match validFile() in firestore.rules
const toB64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });

export async function fileToPayload(file){
  if(file.type === 'application/pdf'){
    const data = await toB64(file);
    if(data.length > MAX_B64) throw new Error('הקובץ גדול מדי – PDF עד כ-650KB. אפשר לצלם את האישור במקום.');
    return {name: str(file.name, 120), type: 'application/pdf', data};
  }
  if(!/^image\//.test(file.type)) throw new Error('אפשר לצרף רק תמונה או PDF');
  let img;
  try{ img = await createImageBitmap(file, {imageOrientation: 'from-image'}); }catch(e){ img = await createImageBitmap(file); }
  let side = 1600, q = 0.75;
  for(let i = 0; i < 7; i++){
    const sc = Math.min(1, side / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
    const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', q));
    const data = await toB64(blob);
    if(data.length <= MAX_B64) return {name: str(file.name.replace(/\.[^.]+$/, ''), 110) + '.jpg', type: 'image/jpeg', data};
    side *= 0.8; q = Math.max(0.45, q - 0.07);
  }
  throw new Error('לא הצלחתי לכווץ את התמונה מספיק');
}

/** Stored payload → File */
export function payloadToFile(f, fallbackName){
  const bin = atob(f.data), arr = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  // Only the two types the app uploads. Never trust the stored type: a file saved as e.g. text/html
  // would open as a web page on the app's own address and could run code with the viewer's login.
  const type = f.type === 'application/pdf' ? 'application/pdf' : 'image/jpeg';
  const name = String(f.name || fallbackName).replace(/\.[^.]*$/, '') + (type === 'application/pdf' ? '.pdf' : '.jpg');
  return new File([arr], name, {type});
}
