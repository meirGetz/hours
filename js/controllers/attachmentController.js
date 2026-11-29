// Sick notes: open, upload, remove.
import { state } from '../core/state.js';
import { toast } from '../core/dom.js';
import { openFileInTab } from '../core/files.js';
import { deepCopy } from '../core/format.js';
import { fileToPayload, payloadToFile } from '../services/attachmentService.js';
import { getFile, putFile, deleteFile } from '../infrastructure/repositories/fileRepository.js';
import { setDay, currentDay } from '../services/dayService.js';

export async function openAttachment(uid, dk){
  try{
    const f = await getFile(uid, dk);
    if(!f){ toast('האישור לא נמצא'); return; }
    openFileInTab(payloadToFile(f, 'אישור-' + dk));
  }catch(e){ toast('שגיאה בפתיחת האישור (' + (e.code || e.message) + ')'); }
}

export async function uploadAttachment(dk, file){
  const p = await fileToPayload(file);
  await putFile(state.uid, dk, p);
  const day = deepCopy(currentDay(dk)); day.f = true; setDay(dk, day, 'attach');
}

export async function removeAttachment(dk){
  try{ await deleteFile(state.uid, dk); }catch(e){}
  const day = currentDay(dk);
  if(day && day.f){ const d2 = deepCopy(day); delete d2.f; setDay(dk, d2, 'detach'); }
}
/** Deletes the stored file without waiting (when the day stops being a sick day or is deleted) */
export const dropFile = dk => { if(state.uid) deleteFile(state.uid, dk).catch(() => {}); };
