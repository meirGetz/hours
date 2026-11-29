// Holiday decorations, drawn on top of the weather (or alone on quiet days).
// W/H = screen size, dark = night or dark theme, candles = Hanukkah day (1-8).
const rnd = (a, b) => a + Math.random() * (b - a);
const svg = (style, w, h, inner) => `<svg style="${style}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`;

function flame(cx, cy){
  return `<g style="transform-origin:${cx}px ${cy + 6}px;animation:hdFlick ${rnd(.8, 1.4)}s ease-in-out infinite;animation-delay:-${rnd(0, 1)}s">`
    + `<path d="M${cx} ${cy - 9} C${cx + 5} ${cy - 2} ${cx + 4} ${cy + 5} ${cx} ${cy + 6} C${cx - 4} ${cy + 5} ${cx - 5} ${cy - 2} ${cx} ${cy - 9}Z" fill="#ffb347"/>`
    + `<path d="M${cx} ${cy - 3} C${cx + 2} ${cy} ${cx + 2} ${cy + 4} ${cx} ${cy + 5} C${cx - 2} ${cy + 4} ${cx - 2} ${cy} ${cx} ${cy - 3}Z" fill="#fff3c4"/></g>`;
}
const glow = (style, rgba) => `<div style="${style};border-radius:50%;background:radial-gradient(ellipse,${rgba},rgba(0,0,0,0) 70%);animation:hdGlow 3s ease-in-out infinite"></div>`;
const falling = (W, n, item) => Array.from({length: n}, (_, i) => { const d = rnd(5, 12); return `<div style="left:${rnd(0, W)}px;top:0;${item(i)};animation:hdFall ${d}s linear infinite;animation-delay:-${rnd(0, d)}s"></div>`; }).join('');
const sway = (s = 5) => `animation:hdSway ${rnd(s - 1, s + 1)}s ease-in-out infinite;animation-delay:-${rnd(0, s)}s`;

/** Hanukkah menorah: the shamash plus `n` candles, added from right to left */
function hanukkiah(W, H, n){
  const xs = [36, 58, 80, 102, 158, 180, 202, 224];
  let g = '<rect x="20" y="96" width="220" height="8" rx="4" fill="#c9a24a"/><rect x="124" y="104" width="12" height="40" fill="#c9a24a"/><rect x="100" y="140" width="60" height="8" rx="4" fill="#c9a24a"/>'
    + '<rect x="127" y="52" width="6" height="44" rx="2" fill="#e8dcc0"/>' + flame(130, 44);
  xs.forEach((x, i) => {
    const lit = i >= 8 - n;
    g += `<rect x="${x - 3}" y="70" width="6" height="26" rx="2" fill="#9ec1ff" opacity="${lit ? 1 : .35}"/>`;
    if(lit) g += flame(x, 62);
  });
  const w = 208, h = 128, left = (W - w) / 2, top = H - h + 10;   // 80% size, base just above the tab bar
  return glow(`left:${left}px;top:${top - 30}px;width:${w}px;height:${h}px`, `rgba(255,180,70,${.12 + n * .025})`)
    + `<svg style="left:${left}px;top:${top}px" width="${w}" height="${h}" viewBox="0 0 260 160">${g}</svg>`;
}

/** Lulav, etrog, myrtle and willow */
function fourSpecies(H){
  const g = '<path d="M60 150 L60 10" stroke="#4f7a2c" stroke-width="6" stroke-linecap="round"/>'                        // lulav spine
    + Array.from({length: 9}, (_, k) => `<path d="M60 ${20 + k * 12} q${k % 2 ? 14 : -14} -6 ${k % 2 ? 18 : -18} -18" stroke="#6b9a3a" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('')
    + Array.from({length: 7}, (_, k) => `<ellipse cx="${46 - (k % 2) * 4}" cy="${60 + k * 11}" rx="5" ry="3" fill="#2f6b3a" transform="rotate(-30 46 ${60 + k * 11})"/>`).join('')   // myrtle
    + Array.from({length: 5}, (_, k) => `<ellipse cx="${76 + (k % 2) * 3}" cy="${55 + k * 14}" rx="2.5" ry="9" fill="#8fb36a" transform="rotate(20 76 ${55 + k * 14})"/>`).join('')       // willow
    + '<ellipse cx="100" cy="128" rx="17" ry="13" fill="#e8c21e"/><circle cx="114" cy="124" r="2.5" fill="#9a7a14"/><ellipse cx="95" cy="123" rx="5" ry="3" fill="#fff" opacity=".35"/>'; // etrog
  return svg(`left:6px;top:${H - 170}px;transform-origin:60px 150px;${sway(6)}`, 130, 160, g);
}

const DRAW = {
  rosh: (W, H) => [[16, H - 70, 0], [W - 140, H - 60, 1], [W - 76, H - 74, 0]].map(([x, y, pom]) => svg(`left:${x}px;top:${y}px;${sway(6)}`, 60, 60, pom
      ? '<circle cx="30" cy="32" r="22" fill="#b8323b"/><path d="M24 12 l6 -6 l6 6 z" fill="#8a2430"/><circle cx="22" cy="28" r="4" fill="#fff" opacity=".25"/>'
      : '<circle cx="30" cy="34" r="20" fill="#d9413a"/><path d="M30 14 q2 -8 10 -10" stroke="#5b3a1e" stroke-width="2.5" fill="none"/><ellipse cx="40" cy="10" rx="7" ry="3.5" fill="#6aa84f" transform="rotate(-25 40 10)"/><circle cx="23" cy="28" r="4" fill="#fff" opacity=".3"/>')).join('')
    + glow(`left:-40px;top:${H - 160}px;width:220px;height:220px`, 'rgba(230,170,60,.3)'),
  kippur: (W) => `<div style="left:${W / 2 - 130}px;top:-80px;width:260px;height:260px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.9),rgba(255,255,255,0) 70%)"></div>`,
  sukkot: (W, H) => svg('left:0;top:0', W, 60, Array.from({length: Math.ceil(W / 14)}, (_, i) => `<path d="M${i * 14} 0 q8 ${rnd(25, 45)} ${rnd(10, 20)} ${rnd(40, 58)}" stroke="${i % 2 ? '#5f8f3a' : '#7aa84a'}" stroke-width="4" fill="none" stroke-linecap="round"/>`).join(''))
    + [[.1, '#d94b4b'], [.3, '#e6b230'], [.68, '#4b7bd9'], [.88, '#d94b9a']].map(([x, c], i) => `<div style="left:${x * W}px;top:38px;width:2px;height:${30 + i * 10}px;background:#8a7a5a;transform-origin:top;${sway(5)}"><div style="position:absolute;left:-9px;bottom:-18px;width:20px;height:20px;border-radius:50%;background:${c}"></div></div>`).join('')
    + fourSpecies(H),
  hanukkah: (W, H, dark, n) => hanukkiah(W, H, n || 1),
  tubishvat: (W) => svg(`left:${W - 140}px;top:-10px`, 140, 150, '<path d="M140 0 Q90 40 70 90 M100 30 Q60 30 30 60 M85 60 Q50 80 40 120" stroke="#6b4b34" stroke-width="5" fill="none" stroke-linecap="round"/>'
      + Array.from({length: 16}, () => `<circle cx="${rnd(30, 140)}" cy="${rnd(10, 120)}" r="${rnd(5, 9)}" fill="#f6c6d6"/>`).join(''))
    + falling(W, 14, () => 'width:8px;height:6px;border-radius:60% 0;background:#f4b6ca'),
  purim: (W, H) => svg(`left:14px;top:${H - 60}px;${sway(4)}`, 80, 50, '<path d="M5 15 Q40 0 75 15 Q72 40 52 40 Q40 30 28 40 Q8 40 5 15Z" fill="#8e44ad"/><ellipse cx="25" cy="20" rx="9" ry="6" fill="#fff" opacity=".85"/><ellipse cx="55" cy="20" rx="9" ry="6" fill="#fff" opacity=".85"/>')
    + falling(W, 35, i => `width:${rnd(5, 8)}px;height:${rnd(8, 12)}px;background:${['#e74c3c', '#f1c40f', '#2ecc71', '#3498db', '#9b59b6', '#e67e22'][i % 6]}`),
  pesach: (W, H) => [[.08, '#f39c12'], [.26, '#e74c3c'], [.72, '#f1c40f'], [.88, '#e67e22']].map(([x, c]) => svg(`left:${x * W}px;top:${H - 70}px;transform-origin:20px 70px;${sway(5)}`, 40, 70,
      `<line x1="20" y1="20" x2="20" y2="70" stroke="#5f8f3a" stroke-width="3"/>${[0, 72, 144, 216, 288].map(a => `<ellipse cx="20" cy="10" rx="5" ry="9" fill="${c}" transform="rotate(${a} 20 20)"/>`).join('')}<circle cx="20" cy="20" r="4" fill="#fff3c4"/>`)).join(''),
  atzmaut: (W, H) => svg('left:0;top:14px', W, 20, `<path d="M0 6 Q${W / 2} 18 ${W} 6" stroke="#9aa3ad" fill="none"/>`)
    + Array.from({length: Math.ceil(W / 44)}, (_, i) => svg(`left:${i * 44 - 6}px;top:${18 + (i % 2) * 6}px;transform-origin:top;animation:hdWave ${rnd(2, 3)}s ease-in-out infinite`, 40, 30,
      '<rect width="40" height="30" fill="#fff" stroke="#d6dfea"/><rect y="4" width="40" height="4" fill="#0038b8"/><rect y="22" width="40" height="4" fill="#0038b8"/><path d="M20 9 L25 18 L15 18Z M20 21 L15 12 L25 12Z" fill="none" stroke="#0038b8" stroke-width="1.5"/>')).join('')
    + [[.2, .72, '#0038b8'], [.75, .8, '#7fb0ff'], [.5, .6, '#ffd27a']].map(([x, y, c], i) => `<div style="left:${x * W - 40}px;top:${y * H - 40}px;width:80px;height:80px;animation:hdBoom 3s ease-out infinite;animation-delay:-${i}s">`
      + svg('', 80, 80, Array.from({length: 12}, (_, k) => `<line x1="40" y1="40" x2="${40 + 34 * Math.cos(k * Math.PI / 6)}" y2="${40 + 34 * Math.sin(k * Math.PI / 6)}" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`).join('')) + '</div>').join(''),
  lag: (W, H) => { const x = W / 2 - 60, y = H - 120;
    return glow(`left:${x - 40}px;top:${y - 70}px;width:200px;height:170px`, 'rgba(255,140,42,.35)')
      + svg(`left:${x}px;top:${y + 30}px`, 120, 90, '<path d="M10 85 L110 70 M20 70 L100 88" stroke="#6b4b34" stroke-width="7" stroke-linecap="round"/>')
      + `<div style="left:${x + 20}px;top:${y}px;width:80px;height:80px;transform-origin:bottom;animation:hdFlick 1s ease-in-out infinite">${svg('', 80, 80, '<path d="M40 0 C62 26 70 50 60 70 C54 80 26 80 20 70 C10 50 18 26 40 0Z" fill="#ff8c2a"/><path d="M40 26 C52 42 54 56 48 68 C44 74 36 74 32 68 C26 56 28 42 40 26Z" fill="#ffd27a"/>')}</div>`
      + Array.from({length: 12}, () => { const d = rnd(2, 4); return `<div style="left:${x + rnd(30, 90)}px;top:${y + 10}px;width:3px;height:3px;border-radius:50%;background:#ffb347;animation:hdEmber ${d}s linear infinite;animation-delay:-${rnd(0, d)}s"></div>`; }).join(''); },
  yerushalayim: (W, H, dark) => {
    // Old City walls with crenellations, the Tower of David and a golden dome
    const c = dark ? '#b89a62' : '#d8c08a', y = H - 110;
    let wall = `<rect x="0" y="40" width="${W}" height="70" fill="${c}"/>`;
    for(let x = 0; x < W; x += 16) wall += `<rect x="${x}" y="30" width="9" height="12" fill="${c}"/>`;
    for(let x = 10; x < W; x += 34) wall += `<rect x="${x}" y="62" width="8" height="14" rx="4" fill="${dark ? '#6e5a34' : '#a88d58'}"/>`;
    wall += `<rect x="${W * .12}" y="0" width="34" height="50" fill="${c}"/>` + Array.from({length: 4}, (_, k) => `<rect x="${W * .12 + k * 9}" y="-10" width="6" height="12" fill="${c}"/>`).join('');
    wall += `<path d="M${W * .62} 40 a34 34 0 0 1 68 0Z" fill="#e2b43c"/><rect x="${W * .62 - 4}" y="38" width="76" height="8" fill="${c}"/>`;
    return glow(`left:${W * .5}px;top:${y - 60}px;width:180px;height:120px`, 'rgba(226,180,60,.3)') + svg(`left:0;top:${y}px`, W, 110, wall);
  },
  shavuot: (W, H) => Array.from({length: Math.ceil(W / 28) + 1}, (_, i) => svg(`left:${i * 28 - 6}px;top:${H - 120}px;transform-origin:15px 120px;${sway(4)}`, 30, 120,
      `<line x1="15" y1="40" x2="15" y2="120" stroke="#b08d3c" stroke-width="2"/>${Array.from({length: 6}, (_, k) => `<ellipse cx="${k % 2 ? 19 : 11}" cy="${8 + k * 6}" rx="4" ry="7" fill="#d9b04a" transform="rotate(${k % 2 ? 25 : -25} ${k % 2 ? 19 : 11} ${8 + k * 6})"/>`).join('')}`)).join('')
};
const memorialCandle = (W, H) => svg(`left:${W - 64}px;top:${H - 90}px`, 40, 70, `<rect x="10" y="30" width="20" height="36" rx="3" fill="#cfd4da" stroke="#9aa3ad"/>${flame(20, 18)}`);
DRAW.shoah = DRAW.zikaron = memorialCandle;
DRAW.tishabeav = (W, H) => memorialCandle(W, H);

/** Quiet days have their own calm sky instead of the weather */
export const QUIET_SKY = {light: '#eceef1', dark: '#1a1d22'};

export function holidayHtml(key, W, H, dark, candles){
  const f = DRAW[key];
  return f ? f(W, H, dark, candles) : '';
}
