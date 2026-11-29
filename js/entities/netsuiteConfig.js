// Business-wide NetSuite mapping (stored in businesses/{bid}/config/netsuite).
// No customer or project names live in the code – only in the database.
export const NS_TYPES = [['work', '💼 שעות עבודה'], ['sick', '🤒 מחלה'], ['child', '👶 מחלת ילד'], ['parent', '👵 מחלת הורה'], ['vac', '🏖️ חופש'], ['course', '📚 קורס'], ['holiday', '🕯️ חג']];
export const NS_DEFAULT = () => ({
  map: Object.fromEntries(NS_TYPES.map(([k]) => [k, {customer: '', task: ''}])),
  employees: {},  // uid -> {nsName, customer, task}
  options: []     // [{customer, task}] extra choices for work hours
});
export function normalizeNsCfg(v){
  const d = NS_DEFAULT();
  v = v || {};
  NS_TYPES.forEach(([k]) => d.map[k] = Object.assign(d.map[k], v.map && v.map[k] || {}));
  d.employees = v.employees || {};
  if(v.options) d.options = v.options.filter(o => o && (o.customer || o.task));
  return d;
}
export const NS_IMPORT_HINT = '<b>ייבוא ב-NetSuite</b> (למי שיש הרשאה): Setup ← Import/Export ← Import Tasks ← Import CSV Records ← Employees / Track Time ← קידוד UTF-8 ← העלאת הקובץ ← Add ← לחבר כל עמודה לשדה בשם שלה.';
