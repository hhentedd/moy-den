'use strict';
/* Рисунки: значки, точечные цифры, стакан, песочные часы, пейзаж, смайлы */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ICONS = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400"/>',
  tasks: '<path d="M9 11.500l2.800 2.800L20 6M20 12a8 8 0 1 1-4.500-7.200"/>',
  ring: '<circle cx="12" cy="12" r="8" stroke-dasharray="1.500 2.690"/>',
  drop: '<path d="M12 3.500s6 6.200 6 10.500a6 6 0 0 1-12 0c0-4.300 6-10.500 6-10.500z"/>',
  moon: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>',
  timer: '<circle cx="12" cy="13.500" r="7"/><path d="M12 10v3.500M9.500 3h5"/>',
  book: '<path d="M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500v13"/>',
  cap: '<path d="M2.500 9.500 12 5l9.500 4.500L12 14zM6.500 11.500V16c3 2.500 8 2.500 11 0v-4.500"/>',
  dumbbell: '<path d="M4 9.500v5M7 7v10M17 7v10M20 9.500v5M7 12h10"/>',
  fork: '<path d="M7 3.500v6a2 2 0 0 0 4 0v-6M9 11.500v9M16.500 20.500v-7H14c0-5 1-9 2.500-10z"/>',
  scale: '<rect x="4" y="4.500" width="16" height="15" rx="3"/><path d="M8.300 10.200a5.200 5.200 0 0 1 7.400 0l-2.200 2.200a2.100 2.100 0 0 0-3 0z"/>',
  flag: '<path d="M6 21V4M6 4.500h11.500l-2.300 4 2.300 4H6"/>',
  pill: '<path d="M10.900 19.700a4.700 4.700 0 0 1-6.600-6.600l8.800-8.800a4.700 4.700 0 0 1 6.600 6.600zM8.700 8.700l6.600 6.600"/>',
  calendar: '<rect x="4" y="5.500" width="16" height="14.500" rx="2.500"/><path d="M4 10.500h16M8.500 3.500v4M15.500 3.500v4M9 15.300l2 2 4-3.800"/>',
  inbox: '<path d="M4 13l2.500-8h11L20 13v6H4zM4 13h4.500l1.500 2.500h4l1.500-2.500H20"/>',
  pen: '<path d="M5 19l1-4L16.500 4.500l3 3L9 18z"/>',
  chart: '<path d="M5 20v-8M12 20V5M19 20v-6"/>',
  sliders: '<path d="M4 7h8M17 7h3M4 17h3M12 17h8"/><circle cx="14.500" cy="7" r="2.500"/><circle cx="9.500" cy="17" r="2.500"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M6.500 12.500l3.700 3.700 7.500-8"/>',
  dots: '<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="2.600"/>',
  left: '<path d="M14.500 6l-6 6 6 6"/>', right: '<path d="M9.500 6l6 6-6 6"/>', up: '<path d="M6 14.500l6-6 6 6"/>', down: '<path d="M6 9.500l6 6 6-6"/>',
  undo: '<path d="M8.500 5 4.500 9l4 4M4.500 9h9a5.500 5.500 0 0 1 0 11H9"/>',
  play: '<path d="M8 5.500v13l10.500-6.500z"/>', pause: '<path d="M8.500 6v12M15.500 6v12"/>', stop: '<rect x="7" y="7" width="10" height="10" rx="1.500"/>',
  trash: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13"/>', repeat: '<path d="M5 11V9.500A2.500 2.500 0 0 1 7.500 7H19l-3-3M19 13v1.500a2.500 2.500 0 0 1-2.500 2.500H5l3 3"/>',
  star: '<path d="M12 4l2.400 5.100 5.600.7-4.100 3.800 1.100 5.500L12 16.400 7 19.100l1.100-5.500L4 9.800l5.600-.7z"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>',
  save: '<path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M5 19.500h14"/>', open: '<path d="M12 15V4M7.500 8.500 12 4l4.500 4.500M5 19.500h14"/>',
  rise: '<path d="M4 18.500h16M7 15a5 5 0 0 1 10 0M12 4v4M9.500 6 12 3.500 14.500 6"/>',
  walk: '<circle cx="13" cy="4.800" r="1.800"/><path d="M8 20.500l2.500-5 .5-5.500-3 1.800V15M11 10l2-1 2.500 3 3 .8M10.800 14l3.200 2.500 1 4"/>',
  stretch: '<circle cx="6.500" cy="6.500" r="1.800"/><path d="M6.500 9.500v6h12M6.500 11.500l6 1.500 5-3.500M4 19.500h16"/>',
  lotus: '<path d="M12 5c3 3 3.500 8 0 13-3.500-5-3-10 0-13zM12 18c-5 .5-8.500-2.500-9-7 2.500-.3 4.500.5 6 2M12 18c5 .5 8.500-2.500 9-7-2.500-.3-4.500.5-6 2"/>',
  cup: '<path d="M5 8.500h11v6a4.500 4.500 0 0 1-4.500 4.500h-2A4.500 4.500 0 0 1 5 14.500zM16 10h1.500a2.500 2.500 0 0 1 0 5H16M8.500 3.500v2M12.500 3.500v2"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M10.500 17.800h3"/>',
  bolt: '<path d="M13 3 5.500 13.500H11L10 21l8-11h-5.500z"/>',
  wallet: '<path d="M4 7.500A2.500 2.500 0 0 1 6.500 5H17v3M4 7.500V17a2.500 2.500 0 0 0 2.500 2.500H20V8H5M16 13.800h.01"/>',
  apple: '<path d="M12 8c-2-1.800-7-1.500-7 4 0 4.500 3 8 5 8 1 0 1.200-.5 2-.5s1 .5 2 .5c2 0 5-3.500 5-8 0-5.500-5-5.800-7-4zM12 8c0-2 .8-4 3-4.500"/>',
  leaf: '<path d="M5 19c0-9 5-14 15-14 0 10-5 14.500-12 13.500M5 19c2-5 5-7.500 9-9"/>',
  heart: '<path d="M12 19.500C6 15.500 3.500 12.500 3.500 9A4.300 4.300 0 0 1 12 7.500 4.300 4.300 0 0 1 20.500 9c0 3.500-2.500 6.500-8.500 10.500z"/>',
  candy: '<circle cx="12" cy="9" r="5.500"/><path d="M12 14.500V21M12 6.500A2.500 2.500 0 1 1 9.500 9"/>',
  snow: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500"/>',
  home: '<path d="M4 11.500 12 4.500l8 7M6.500 10v9.500h11V10M10 19.500V14h4v5.500"/>',
  mountain: '<path d="M2.500 19 9 7l4 7 2.500-4 6 9zM7 10.700l2 1.300 2-1.300"/>',
  smile: '<circle cx="12" cy="12" r="8.500"/><path d="M8.500 14c1.500 2.500 5.500 2.500 7 0M9 9.500h.01M15 9.500h.01"/>',
  music: '<path d="M9 17.500V6l10-2v11.500"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/>',
  code: '<path d="M8 7.500 3.500 12 8 16.500M16 7.500l4.500 4.500-4.500 4.500M13.500 5l-3 14"/>',
};
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ICONS.star}</svg>`;
const TRACKER_ICONS = ['walk', 'stretch', 'lotus', 'dumbbell', 'heart', 'bolt', 'cup', 'apple', 'candy', 'snow', 'leaf', 'home', 'phone', 'wallet', 'book', 'cap', 'code', 'music', 'pen', 'moon', 'sun', 'smile', 'star', 'flag'];

/* Точечный шрифт, как на табло */
const GLYPH = {
  0: '01110 10001 10001 10001 10001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00110 01000 10000 11111',
  3: '11110 00001 00001 01110 00001 00001 11110', 4: '10001 10001 10001 11111 00001 00001 00001', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '01110 10000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 00100 00100 00100', 8: '01110 10001 10001 01110 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00001 01110', ':': '0 0 1 0 1 0 0', ',': '0 0 0 0 0 1 1', '–': '000 000 000 111 000 000 000', ' ': '00 00 00 00 00 00 00',
  'л': '00000 00000 01111 01001 01001 01001 10001', 'ч': '0000 0000 1001 1001 0111 0001 0001', 'м': '00000 00000 10001 11011 10101 10001 10001',
  'и': '00000 00000 10001 10011 10101 11001 10001', 'н': '0000 0000 1001 1001 1111 1001 1001', 'к': '0000 0000 1001 1010 1100 1010 1001', 'г': '0000 0000 1111 1000 1000 1000 1000',
  'К': '10001 10010 10100 11000 10100 10010 10001', 'М': '10001 11011 10101 10101 10001 10001 10001', 'Б': '11111 10000 10000 11110 10001 10001 11110',
};
function dots(text, cls = '') {
  let x = 0, d = '';
  for (const ch of String(text)) {
    const rows = (GLYPH[ch] || GLYPH[' ']).split(' ');
    rows.forEach((r, y) => [...r].forEach((b, i) => { if (b === '1') d += `M${x + i + .5} ${y + .5}h.01`; }));
    x += rows[0].length + 1;
  }
  const w = Math.max(1, x - 1);
  return `<span class="num ${cls}" role="img" aria-label="${esc(text)}"><svg class="dots" viewBox="0 0 ${w} 7" style="--w:${w}" aria-hidden="true"><path d="${d}"/></svg><b aria-hidden="true">${esc(text)}</b></span>`;
}

/* Лица настроения; для стиля «Терминал» рядом лежат текстовые смайлы */
const FACE = [['var(--f1)', 'M8 17q4-4 8 0', 'ужасно', '>:('], ['var(--f2)', 'M8.500 16.500q3.500-2 7 0', 'плохо', ':('], ['var(--f3)', 'M8.500 15.800h7', 'нормально', ':|'], ['var(--f4)', 'M8.500 15q3.500 2.800 7 0', 'хорошо', ':)'], ['var(--f5)', 'M7.500 14.500q4.500 5 9 0', 'отлично', ':D']];
const face = (i, cls = '') => `<span class="fc ${cls}" style="--fc:${FACE[i][0]}" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="${FACE[i][0]}"/><circle cx="12" cy="12" r="11" fill="url(#gFace)" style="opacity:var(--gloss)"/><path d="M8.800 9.800v1M15.200 9.800v1${FACE[i][1]}" fill="none" stroke="var(--fink)" stroke-width="1.500" stroke-linecap="round"/></svg><b>${esc(FACE[i][3])}</b></span>`;
const faces = (act, val, label) => `<div class="faces ${val ? 'has' : ''}" role="group" aria-label="${label}">${FACE.map((f, i) => `<button data-act="${act}" data-arg="${i + 1}" aria-pressed="${val === i + 1}" aria-label="${f[2]}">${face(i)}</button>`).join('')}</div>`;

function glass(level) {
  const y = level > 0 ? (1 - clamp(level, 0, 1)) * 112 / 156 * 100 : 80;   // проценты, чтобы уровень не зависел от масштаба страницы
  return `<svg class="glass" viewBox="0 0 120 156" aria-hidden="true">
    <ellipse cx="60" cy="143" rx="44" ry="9" fill="url(#gGlow)"/>
    <g clip-path="url(#cGlass)"><g class="lvl" style="transform:translateY(${y.toFixed(2)}%)"><rect x="0" y="22" width="120" height="130" fill="url(#gWater)"/><ellipse cx="60" cy="22" rx="41" ry="5" fill="var(--wt)"/><ellipse cx="60" cy="23" rx="37" ry="3.500" fill="var(--w1)"/></g></g>
    <path d="M18 14 25 130q1 9 11 9h48q10 0 11-9l7-116" fill="url(#gShine)" stroke="var(--gl)" stroke-width="1.600" stroke-linejoin="round"/>
    <ellipse cx="60" cy="14" rx="42" ry="5.500" fill="none" stroke="var(--gl)" stroke-width="1.600"/>
    <path d="M29 26l5.500 96" stroke="var(--gs)" stroke-width="4" stroke-linecap="round" opacity=".45"/><path d="M90 28l-5.500 92" stroke="var(--gs)" stroke-width="2" stroke-linecap="round" opacity=".35"/>
    <path d="M30 134q30 6 60 0" stroke="var(--gs)" stroke-width="2.500" fill="none" opacity=".7"/></svg>`;
}
function hourglass(left, run) {
  return `<svg class="hourglass ${run ? 'run' : ''}" viewBox="0 0 120 172" aria-hidden="true">
    <ellipse cx="60" cy="160" rx="46" ry="8" fill="url(#gGlow)"/>
    <g clip-path="url(#cTop)"><rect class="sand" x="20" y="34" width="80" height="54" fill="url(#gSand)" style="transform:translateY(${((1 - left) * 50 / 172 * 100).toFixed(2)}%)"/></g>
    <g clip-path="url(#cBot)"><path class="sand" d="M10 118q50-26 100 0v60H10z" fill="url(#gSand)" style="transform:translateY(${(left * 52 / 172 * 100).toFixed(2)}%)"/></g>
    <path class="stream" d="M60 84v66" stroke="var(--s1)" stroke-width="1.600" stroke-dasharray="3 3"/>
    <path d="M27 16c0 42 29 50 30 70-1 20-30 28-30 70h66c0-42-29-50-30-70 1-20 30-28 30-70z" fill="url(#gShine)" stroke="var(--gl)" stroke-width="1.800" stroke-linejoin="round"/>
    <ellipse cx="60" cy="16" rx="33" ry="5" fill="none" stroke="var(--gl)" stroke-width="1.800"/><ellipse cx="60" cy="156" rx="33" ry="5" fill="none" stroke="var(--gl)" stroke-width="1.800"/>
    <path d="M34 27c2 22 12 32 19 42M34 145c1-14 6-23 12-30" stroke="var(--gs)" stroke-width="3" stroke-linecap="round" fill="none" opacity=".5"/></svg>`;
}

/* Дуга сна: 0…16 часов */
const ARC = { cx: 150, cy: 132, r: 112, from: 194, sweep: 208, max: 960 };
const arcXY = (f, r = ARC.r) => { const a = (ARC.from - ARC.sweep * f) * Math.PI / 180; return [ARC.cx + r * Math.cos(a), ARC.cy - r * Math.sin(a)]; };
function arcPaths(len) {
  const N = 64, f = clamp(len / ARC.max, 0, 1); let on = '', off = '';
  for (let i = 0; i <= N; i++) {
    const [a, b] = arcXY(i / N, ARC.r - 9), [c, d] = arcXY(i / N, ARC.r + 9), s = `M${a.toFixed(1)} ${b.toFixed(1)}L${c.toFixed(1)} ${d.toFixed(1)}`;
    if (i / N <= f) on += s; else off += s;
  }
  return { on, off, a: arcXY(0), b: arcXY(f) };
}

function rng(seed) { let s = 0; for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
/* Пейзаж: краски берутся из стиля, солнце, луна и оттенок неба из времени суток. hero — большой вид за шапкой телефона */
function scene(h, hero) {
  const p = h < 5 || h >= 22 ? 0 : h < 9 ? 1 : h < 17 ? 2 : 3, R = rng('лес'), W = hero ? 393 : 720, H = hero ? 178 : 122;
  const [x, y, r] = (hero ? [[214, 34, 12], [206, 62, 13], [216, 34, 13], [212, 58, 14]] : [[560, 30, 11], [170, 70, 17], [545, 28, 14], [330, 78, 19]])[p];
  let firs = '', stars = '';
  for (let i = -6; i < W + 6; i += 7 + R() * 9) { const s = hero ? .8 : 1, t = (10 + R() * 20 + (i > W * .6 ? 10 : 0)) * s, b = hero ? 150 : 122; firs += `M${i.toFixed(0)} ${b}l${(t * .24).toFixed(1)}-${t.toFixed(1)}l${(t * .24).toFixed(1)} ${t.toFixed(1)}z`; }
  if (!p) for (let i = 0; i < 40; i++) stars += `M${(R() * W).toFixed(0)} ${(R() * (hero ? 74 : 56)).toFixed(0)}h.01`;
  const land = hero ? `<path class="far" d="M0 112l40-14 30 8 44-18 30 10 34-20 40-22 26 12 28-26 34 26 20-8 34 24 33-10v104H0z"/><path class="cap" d="M272 42l-19 18 11-3 8 6 7-7 10 4 9-5z"/><path class="mid" d="M0 128l50-14 40 8 56-16 50 14 48-16 50 14 52-20 47 18v62H0z"/><path class="near" d="${firs}M0 148h393v30H0z"/>`
    : `<path class="far" d="M0 96 60 70l44 14 66-48 38 26 30-14 62 44 56-34 40 18 70-54 48 34 34-16 60 40 52-26 60 30v48H0z"/><path class="cap" d="M170 36l-26 19 14-3 9 7 8-8 11 5 8-4zM466 22l-31 24 16-4 11 9 10-10 14 6 10-6z"/><path class="mid" d="M0 108l70-20 60 12 90-28 74 26 80-18 78 20 96-30 72 24 100-14v42H0z"/><path class="near" d="${firs}M0 118h720v6H0z"/>`;
  const orb = p ? `<circle class="halo" cx="${x}" cy="${y}" r="${r * 2.300}"/><circle class="orb" cx="${x}" cy="${y}" r="${r}"/>` : `<path class="orb" d="M${x + r * .3} ${y - r * .95}A${r} ${r} 0 1 0 ${x + r * .95} ${y + r * .3}A${r * .8} ${r * .8} 0 0 1 ${x + r * .3} ${y - r * .95}z"/>`;
  return `<svg class="scene p${p}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidY${hero ? 'Max' : 'Mid'} slice" aria-hidden="true"><defs><linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--k1)"/><stop offset="1" stop-color="var(--k2)"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#gSky)"/>${land}<rect class="tint" width="${W}" height="${H}"/><path class="stars" d="${stars}"/>${orb}</svg>`;
}
/* Кольцо из точек для процента дня */
function dotRing(v, n = 22, r = 27) {
  let on = '', off = '';
  for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2 - Math.PI / 2, s = `M${(32 + r * Math.cos(a)).toFixed(1)} ${(32 + r * Math.sin(a)).toFixed(1)}h.01`; if (j < Math.round(v * n)) on += s; else off += s; }
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke-width="4.600" stroke-linecap="round"><path d="${off}" stroke="var(--track)"/><path d="${on}" stroke="var(--mark)"/></g></svg>`;
}
function cover(b) {
  const pal = [['#f7b267', '#d1495b', '#5b1a32'], ['#9ff0d6', '#1f8a70', '#073b30'], ['#c1baff', '#5b5fc7', '#1d1e52'], ['#ffd9a0', '#e07a3f', '#5e2412'], ['#a8e6ff', '#2f86b8', '#0b2f4a']];
  const c = pal[Math.floor(rng(b.title || '?')() * pal.length)];
  return `<div class="cover" style="background:linear-gradient(${c[0]},${c[1]})"><svg viewBox="0 0 80 112" preserveAspectRatio="none" aria-hidden="true"><circle cx="54" cy="26" r="9" fill="#fff6dc"/><path d="M0 64q22-18 42-4t38-8v60H0z" fill="${c[1]}"/><path d="M0 84q30-24 52-6t28-4v38H0z" fill="${c[2]}"/><path d="M5 0v112" stroke="#fff" stroke-opacity=".35" stroke-width="1.500"/></svg><b>${esc(b.title)}</b></div>`;
}
const capsule = c => `<svg class="capsule" viewBox="0 0 60 60" aria-hidden="true"><g transform="rotate(-38 30 30)"><rect x="5" y="19" width="50" height="22" rx="11" fill="#f6fffb"/><path d="M30 19h14a11 11 0 0 1 0 22H30z" fill="${COLORS[c] || COLORS.lilac}"/><rect x="11" y="22.500" width="38" height="5" rx="2.500" fill="#fff" opacity=".65"/><path d="M12 37h36" stroke="#0b2b20" stroke-opacity=".18" stroke-width="3" stroke-linecap="round"/></g></svg>`;
