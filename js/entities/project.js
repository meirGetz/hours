// Customer + task pair (NetSuite "Customer" and "Case/Task/Event") that a session is reported on.
export const optKey = o => (o.customer || '') + '||' + (o.task || '');
export const keyOpt = k => { const [customer, task] = (k || '').split('||'); return {customer: customer || '', task: task || ''}; };
export function optLabel(o){ if(!o || (!o.customer && !o.task)) return '—'; return ((o.customer || '').split(' ')[0] || '?') + ' · ' + (o.task || '?'); }
/** The project a session was explicitly set to, or null for the user's default */
export const sessProj = s => (s.c || s.t) ? {customer: s.c, task: s.t} : null;
export const hasProj = o => !!(o && (o.customer || o.task));
