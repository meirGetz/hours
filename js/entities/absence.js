// Absence types. A full absence day is worth the day's standard hours.
export const ABS = {
  sick:    {l: 'מחלה',      e: '🤒'},
  child:   {l: 'מחלת ילד',  e: '👶'},
  parent:  {l: 'מחלת הורה', e: '👵'},
  vac:     {l: 'חופש',      e: '🏖️'},
  course:  {l: 'קורס',      e: '📚'},
  holiday: {l: 'חג',        e: '🕯️'}
};
/** Which absence types count as vacation / sick days (child and parent sickness count as sick days) */
export const LEAVE_TYPES = {vac: ['vac'], sick: ['sick', 'child', 'parent']};
/** Absence types that may carry a sick note */
export const NOTE_TYPES = ['sick', 'child', 'parent'];
export const isNoteType = a => !!(a && NOTE_TYPES.includes(a.t));
/** Zero counter per absence type */
export const absCounter = () => Object.fromEntries(Object.keys(ABS).map(k => [k, 0]));

/** How the absence's extent reads: a time range for a partial absence, else half/full day */
export const absPortion = a => !a ? '' : (a.from && a.to) ? `${a.from}–${a.to}` : a.p === 0.5 ? 'חצי' : 'מלא';
