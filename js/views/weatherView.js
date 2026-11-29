// HTML of the weather layer: sun, clouds, rain, lightning, snow, fog, moon and stars.
const rnd = (a, b) => a + Math.random() * (b - a);

function cloud(top, w, op, dur, del, fill = '#fff'){
  return `<svg style="left:0;top:${top}px;width:${w}px;animation:wxCloud ${dur}s linear infinite;animation-delay:-${del}s" viewBox="0 0 120 50"><g fill="${fill}" opacity="${op}"><ellipse cx="40" cy="32" rx="34" ry="16"/><ellipse cx="70" cy="24" rx="30" ry="20"/><ellipse cx="92" cy="34" rx="24" ry="14"/></g></svg>`;
}
function bolt(x, w, h, dur, del){
  const path = 'M34 0 L18 110 L36 112 L14 220 L30 222 L8 330';
  return `<svg style="left:${x}px;top:0;width:${w}px;height:${h}px;opacity:0;animation:wxBolt ${dur}s linear infinite;animation-delay:-${del}s" viewBox="0 0 60 330" preserveAspectRatio="none"><path d="${path}" fill="none" stroke="#fff6c2" stroke-width="4" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="#fffdf0" stroke-width="1.5" stroke-linejoin="round"/><path d="M18 110 L4 160 M14 220 L40 260" fill="none" stroke="#fff6c2" stroke-width="2"/></svg>`;
}
const arm = a => `<g transform="rotate(${a})"><line x1="0" y1="-9" x2="0" y2="9"/><line x1="0" y1="-6" x2="-2.5" y2="-8.5"/><line x1="0" y1="-6" x2="2.5" y2="-8.5"/><line x1="0" y1="6" x2="-2.5" y2="8.5"/><line x1="0" y1="6" x2="2.5" y2="8.5"/></g>`;
// On a light sky the flake gets a soft blue-gray outline so it stays visible
const flake = (s, o, dark) => `<svg width="${s}" height="${s}" viewBox="-10 -10 20 20" style="opacity:${o}">${dark ? '' : `<g stroke="#9fb2c8" stroke-width="2.6" stroke-linecap="round" opacity=".55">${arm(0)}${arm(60)}${arm(120)}</g>`}<g stroke="#fff" stroke-width="1.4" stroke-linecap="round">${arm(0)}${arm(60)}${arm(120)}</g></svg>`;
const flash = (dur, del) => `<div style="inset:0;background:#fff;opacity:0;animation:wxFlashB ${dur}s linear infinite;animation-delay:-${del}s"></div>`;

export function sceneHtml(k, dark, W, H){
  let h = '';
  if(k === 'clear') h = `<div style="top:-60px;left:-60px;width:220px;height:220px;border-radius:50%;background:rgba(245,184,0,${dark ? .18 : .32});animation:wxSun 6s ease-in-out infinite"></div>` + cloud(H * .6, 120, .6, 70, 25);
  if(k === 'cloud' || k === 'rain') for(let i = 0; i < 6; i++) h += cloud(rnd(10, H * .4), rnd(110, 190), dark ? .12 : (k === 'cloud' ? .95 : .8), rnd(40, 70), rnd(0, 60));
  if(k === 'storm') for(let i = 0; i < 6; i++) h += cloud(rnd(10, H * .35), rnd(120, 200), .5, rnd(40, 70), rnd(0, 60), '#9aa3b0');
  if(k === 'rain' || k === 'storm') for(let i = 0; i < (k === 'storm' ? 70 : 45); i++)
    h += `<div style="left:${rnd(0, W)}px;top:0;width:1.5px;height:${rnd(12, 20)}px;border-radius:2px;background:rgba(${dark ? '160,190,230,.35' : '60,90,130,.35'});animation:wxDrop ${rnd(.7, 1.2)}s linear infinite;animation-delay:-${rnd(0, 1.2)}s"></div>`;
  if(k === 'storm'){ const bh = Math.round(H * .55); h += bolt(W * .6, 46, bh, 6, 0) + flash(6, 0) + bolt(W * .15, 36, bh, 7.5, 2.7) + flash(7.5, 2.7); }
  if(k === 'snow'){
    // Six-armed flakes that turn while falling, with small snow dots between them
    for(let i = 0; i < 30; i++){ const z = rnd(2, 4); h += `<div style="left:${rnd(0, W)}px;top:0;width:${z}px;height:${z}px;border-radius:50%;background:#fff;box-shadow:0 0 0 .5px rgba(120,140,170,${dark ? 0 : .3});animation:wxSnow ${rnd(10, 16)}s linear infinite;animation-delay:-${rnd(0, 16)}s"></div>`; }
    for(let i = 0; i < 18; i++){ const s = rnd(10, 18), d = rnd(9, 15); h += `<div style="left:${rnd(0, W)}px;top:0;animation:wxSnowR ${d}s linear infinite;animation-delay:-${rnd(0, d)}s">${flake(s, rnd(.75, 1), dark)}</div>`; }
  }
  if(k === 'fog'){
    // Soft haze that thickens toward the bottom, plus wide blurred mist banks drifting slowly at different depths
    const a = dark ? .12 : .55;
    h += `<div style="inset:0;background:linear-gradient(to bottom, rgba(255,255,255,0) 0%, rgba(255,255,255,${a * .5}) 45%, rgba(255,255,255,${a}) 100%)"></div>`;
    for(let i = 0; i < 5; i++){
      const bh = rnd(160, 260), op = (dark ? .1 : .85) * (0.55 + i * 0.12);
      h += `<div style="left:-40%;width:180%;top:${(i / 5) * H + rnd(-40, 40) - bh / 3}px;height:${bh}px;background:radial-gradient(ellipse at center, rgba(255,255,255,${op}) 0%, rgba(255,255,255,${op * .5}) 35%, rgba(255,255,255,0) 70%);animation:wxMist ${rnd(28, 48)}s ease-in-out infinite alternate;animation-delay:-${rnd(0, 40)}s"></div>`;
    }
  }
  if(k === 'night'){
    h = `<div style="top:30px;left:34px;width:62px;height:62px;border-radius:50%;background:#f3e9c6;opacity:.85;animation:wxSun 7s ease-in-out infinite"></div>`;
    for(let i = 0; i < 50; i++){ const z = rnd(1.5, 3); h += `<div style="left:${rnd(0, W)}px;top:${rnd(0, H)}px;width:${z}px;height:${z}px;border-radius:50%;background:#fff;animation:wxTw ${rnd(2, 5)}s ease-in-out infinite;animation-delay:-${rnd(0, 5)}s"></div>`; }
  }
  return h;
}
