// Downloading and sharing generated files (CSV, attachments).
import { toast } from './dom.js';

export function downloadFile(file){
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/** Uses the share sheet (mail / WhatsApp) when the browser supports files; otherwise downloads. */
export async function shareFile(file, text){
  try{
    if(navigator.canShare && navigator.canShare({files: [file]})){ await navigator.share({files: [file], title: file.name, text}); return true; }
  }catch(e){ if(e && e.name === 'AbortError') return false; }
  downloadFile(file);
  toast('אין שיתוף קבצים בדפדפן הזה – הקובץ ירד, צרף אותו למייל או לוואטסאפ');
  return true;
}

export function openFileInTab(file){
  const url = URL.createObjectURL(file);
  const w = window.open(url, '_blank');
  if(!w) downloadFile(file);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
