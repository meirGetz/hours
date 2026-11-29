// Organization tree: every employee has a direct manager; a manager sees everyone below them.
export const MAX_DEPTH = 20;

/** Rows in tree order (managers before their reports), with depth. Members caught in a loop are listed at the end. */
export function treeOrder(team, managerOf){
  const byId = Object.fromEntries(team.map(u => [u.uid, u]));
  const kids = {}, out = [], seen = new Set();
  team.forEach(u => { const m = managerOf(u.uid); const k = (m && byId[m] && m !== u.uid) ? m : ''; (kids[k] = kids[k] || []).push(u); });
  const walk = (k, depth) => (kids[k] || []).sort((a, b) => a.name.localeCompare(b.name, 'he')).forEach(u => {
    if(seen.has(u.uid)) return; seen.add(u.uid); out.push({u, depth}); walk(u.uid, depth + 1);
  });
  walk('', 0);
  team.forEach(u => { if(!seen.has(u.uid)) out.push({u, depth: 0, loop: true}); });
  return out;
}

/** Ancestors list for each member (nearest manager first). Throws a Hebrew message on a loop or a too-deep tree. */
export function computeAncestors(team, managerOf){
  const byId = Object.fromEntries(team.map(u => [u.uid, u]));
  const anc = {};
  for(const u of team){
    const a = [], seen = new Set([u.uid]);
    let m = managerOf(u.uid);
    while(m && byId[m]){
      if(seen.has(m)) throw new Error(`⚠️ יש לולאה במבנה אצל ${u.name}: מנהל לא יכול להיות מתחת לעובד שלו.`);
      a.push(m); seen.add(m); m = managerOf(m);
      if(a.length > MAX_DEPTH) throw new Error('⚠️ העץ עמוק מדי (מעל 20 רמות).');
    }
    anc[u.uid] = a;
  }
  return anc;
}

/** Sanitized org entry from the database */
export function cleanOrg(og, str){
  return og ? {manager: str(og.manager, 128), ancestors: Array.isArray(og.ancestors) ? og.ancestors.filter(x => typeof x === 'string').slice(0, MAX_DEPTH) : [], blocked: og.blocked === true} : null;
}
