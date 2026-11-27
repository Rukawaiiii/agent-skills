/* Backgrounds: SVG strings, viewBox 0 0 1600 900 */
(function () {
  const W = (inner, defs) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs>${defs || ''}</defs>${inner}</svg>`;
  const lg = (id, stops, vertical) => `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical === false ? 1 : 0}" y2="${vertical === false ? 0 : 1}">${stops.map((s, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${s}"/>`).join('')}</linearGradient>`;
  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const win = (x, y, w, h, sky, frame) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${sky}"/><path d="M${x},${y + h * .25}Q${x + w / 2},${y - h * .1} ${x + w},${y + h * .25}" fill="none" stroke="${frame}" stroke-width="10"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${frame}" stroke-width="12"/><path d="M${x + w / 2},${y}V${y + h}M${x},${y + h / 2}H${x + w}" stroke="${frame}" stroke-width="6"/>`;
  const chandelier = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0,-200V0" stroke="${c}" stroke-width="3"/><ellipse cx="0" cy="10" rx="90" ry="18" fill="none" stroke="${c}" stroke-width="5"/><ellipse cx="0" cy="45" rx="60" ry="12" fill="none" stroke="${c}" stroke-width="4"/>${rep(9, i => `<path d="M${-80 + i * 20},14v${18 + (i % 2) * 14}" stroke="#fff6d8" stroke-width="3"/><circle cx="${-80 + i * 20}" cy="${36 + (i % 2) * 14}" r="5" fill="#fff6d8"/>`)}<circle cx="0" cy="70" r="10" fill="#fff6d8"/><circle cx="0" cy="20" r="140" fill="#fff4c8" opacity=".12"/></g>`;
  const tree = (x, y, s, c, t) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-10" y="0" width="20" height="120" fill="${t || '#5a4130'}"/><circle cx="0" cy="-20" r="70" fill="${c}"/><circle cx="-50" cy="10" r="50" fill="${c}"/><circle cx="50" cy="10" r="50" fill="${c}"/><circle cx="-20" cy="-60" r="40" fill="${c}" opacity=".85"/></g>`;
  const S = {};

  S.mansion = W(`<rect width="1600" height="900" fill="url(#mw)"/>
    ${rep(4, i => `<rect x="${120 + i * 360}" y="0" width="40" height="900" fill="#d9c7a6" opacity=".55"/>`)}
    ${rep(3, i => win(220 + i * 420, 140, 200, 420, 'url(#msky)', '#efe3c9'))}
    <rect x="0" y="640" width="1600" height="260" fill="url(#mfloor)"/>
    <path d="M0,640H1600" stroke="#b79a6a" stroke-width="6"/>
    ${chandelier(800, 120, 1.1, '#d6b468')}
    <g transform="translate(560 600)"><rect x="0" y="40" width="480" height="70" rx="20" fill="#7b2a3e"/><rect x="0" y="0" width="480" height="60" rx="26" fill="#93364e"/><rect x="-30" y="20" width="60" height="90" rx="20" fill="#7b2a3e"/><rect x="450" y="20" width="60" height="90" rx="20" fill="#7b2a3e"/></g>
    <ellipse cx="800" cy="800" rx="420" ry="60" fill="#8a1f36" opacity=".35"/>
    <g transform="translate(1380 470)"><rect x="-30" y="0" width="60" height="180" fill="#3a2a22"/><circle cx="0" cy="-30" r="70" fill="#4e7a52"/></g>`,
    lg('mw', ['#f6ead6', '#ead6b8']) + lg('msky', ['#bcd8ef', '#f4e7d3']) + lg('mfloor', ['#c9a97a', '#8f6e48']));

  S.bedroom = W(`<rect width="1600" height="900" fill="url(#bw)"/>
    ${rep(30, i => `<path d="M${i * 56},0V640" stroke="#f3d9e4" stroke-width="2"/>`)}
    ${win(1060, 130, 300, 400, 'url(#bsky)', '#fff')}
    <path d="M1030,110Q1110,330 1060,560L1020,560Z M1390,110Q1310,330 1360,560L1400,560Z" fill="#e7b9c8"/>
    <rect x="0" y="640" width="1600" height="260" fill="#cfa9b6"/>
    <g transform="translate(180 330)"><path d="M0,0Q200,-120 400,0V60H0Z" fill="#fff" opacity=".9"/><path d="M0,0Q-20,200 20,330H60Q40,150 60,40Z M400,0Q420,200 380,330H340Q360,150 340,40Z" fill="#f6dfe8"/><rect x="20" y="230" width="360" height="120" rx="20" fill="#fff7fb"/><rect x="20" y="210" width="360" height="40" rx="18" fill="#f2c4d3"/><ellipse cx="110" cy="232" rx="60" ry="18" fill="#fff"/><ellipse cx="290" cy="232" rx="60" ry="18" fill="#fff"/></g>
    <g transform="translate(760 390)"><ellipse cx="100" cy="40" rx="80" ry="100" fill="#fff" stroke="#e7c46f" stroke-width="8"/><ellipse cx="100" cy="40" rx="66" ry="86" fill="#dcebf6"/><rect x="0" y="140" width="200" height="110" fill="#fff" stroke="#e7c46f" stroke-width="4"/></g>`,
    lg('bw', ['#fcebf1', '#f6dbe6']) + lg('bsky', ['#a9cdea', '#ffe6ef']));

  S.ballroom = W(`<rect width="1600" height="900" fill="url(#brw)"/>
    ${rep(5, i => `<rect x="${60 + i * 360}" y="80" width="70" height="620" fill="#e8d6a8"/><rect x="${50 + i * 360}" y="70" width="90" height="24" fill="#d6bd7a"/>`)}
    ${rep(4, i => win(170 + i * 360, 150, 180, 380, 'url(#brsky)', '#d6bd7a'))}
    <rect x="0" y="700" width="1600" height="200" fill="url(#brfl)"/>
    ${rep(16, i => `<path d="M${i * 100},700L${i * 140 - 300},900" stroke="#fff" stroke-width="2" opacity=".15"/>`)}
    ${chandelier(400, 90, .9, '#e7c46f')}${chandelier(1200, 90, .9, '#e7c46f')}${chandelier(800, 60, 1.2, '#e7c46f')}
    ${rep(40, i => `<circle cx="${(i * 397) % 1600}" cy="${(i * 211) % 600}" r="${1 + (i % 3)}" fill="#fff6d8" opacity=".7"/>`)}`,
    lg('brw', ['#3a1f3a', '#5b2b49']) + lg('brsky', ['#1c1f4a', '#4b3b6e']) + lg('brfl', ['#d8c08a', '#6e4a3a']));

  S.gate = W(`<rect width="1600" height="900" fill="url(#gsk)"/>
    <g fill="#e9e1d4" stroke="#bfb3a0" stroke-width="3"><rect x="420" y="220" width="760" height="420"/><path d="M380,230L800,60L1220,230Z"/><rect x="300" y="300" width="160" height="340"/><rect x="1140" y="300" width="160" height="340"/><path d="M280,310L380,190L480,310Z M1120,310L1220,190L1320,310Z"/></g>
    ${rep(6, i => `<path d="M${500 + i * 110},300h60v120h-60z M${500 + i * 110},300q30,-50 60,0" fill="#7d93b4" stroke="#bfb3a0" stroke-width="3"/>`)}
    <circle cx="800" cy="170" r="40" fill="#f6f1e4" stroke="#bfb3a0" stroke-width="4"/><path d="M800,170v-26M800,170l18,10" stroke="#5b4b3b" stroke-width="4"/>
    <rect x="0" y="640" width="1600" height="260" fill="#cfc6b6"/>
    <path d="M560,900L740,640H860L1040,900Z" fill="#e2dacb"/>
    <g stroke="#2b2b33" stroke-width="7" fill="none"><path d="M180,640V380M1420,640V380"/>${rep(10, i => `<path d="M${200 + i * 30},640V430q15,-30 30,0"/>`)}${rep(10, i => `<path d="M${1100 + i * 30},640V430q15,-30 30,0"/>`)}</g>
    <rect x="150" y="360" width="60" height="30" fill="#2b2b33"/><rect x="1390" y="360" width="60" height="30" fill="#2b2b33"/>
    <text x="800" y="262" text-anchor="middle" font-family="Cormorant Garamond,serif" font-size="34" fill="#6b5a46" letter-spacing="8">HỌC VIỆN THÁNH LAN</text>
    ${tree(90, 560, 1.4, '#6f9a6a')}${tree(1520, 560, 1.4, '#6f9a6a')}
    ${rep(14, i => `<ellipse cx="${(i * 233) % 1600}" cy="${700 + (i * 37) % 180}" rx="8" ry="4" fill="#f4b9c8" opacity=".8"/>`)}`,
    lg('gsk', ['#9fc6e8', '#f7e8dc']));

  S.classroom = W(`<rect width="1600" height="900" fill="#efe6d6"/>
    <rect x="300" y="140" width="1000" height="360" fill="#2f4a3e" stroke="#8a6a4a" stroke-width="16"/>
    <text x="360" y="230" font-family="cursive" font-size="40" fill="#e9efe6" opacity=".85">Văn học — Tiết 3</text>
    <path d="M360,300q120,-40 260,0t260,0" stroke="#e9efe6" stroke-width="3" fill="none" opacity=".5"/>
    ${win(1360, 120, 200, 360, 'url(#csk)', '#fff')}${win(40, 120, 200, 360, 'url(#csk)', '#fff')}
    <rect x="0" y="640" width="1600" height="260" fill="#b99d78"/>
    ${rep(4, i => `<g transform="translate(${140 + i * 360} 620)"><rect width="260" height="26" fill="#a07a52"/><rect x="20" y="26" width="10" height="120" fill="#6a5a4a"/><rect x="230" y="26" width="10" height="120" fill="#6a5a4a"/></g>`)}
    <circle cx="800" cy="80" r="34" fill="#fff" stroke="#8a6a4a" stroke-width="5"/>`,
    lg('csk', ['#a9d0f0', '#fff1e0']));

  S.hallway = W(`<rect width="1600" height="900" fill="url(#hw)"/>
    <path d="M0,0L560,300V620L0,900Z" fill="#e2d6c2"/><path d="M1600,0L1040,300V620L1600,900Z" fill="#e8ddca"/>
    <rect x="560" y="300" width="480" height="320" fill="url(#hend)"/>
    <path d="M0,900L560,620H1040L1600,900Z" fill="#c9b08a"/>
    ${rep(5, i => `<path d="M${1100 + i * 100},${330 - i * 60}v${180 + i * 120}" stroke="#bda57e" stroke-width="${6 + i * 3}"/>`)}
    ${rep(5, i => `<rect x="${60 + i * 95}" y="${180 + i * 25}" width="${70 - i * 6}" height="${260 - i * 30}" fill="#9cc0e2" stroke="#fff" stroke-width="5"/>`)}
    ${rep(6, i => `<path d="M${560 + i * 96},620L${i * 320 - 160},900" stroke="#b0966e" stroke-width="2"/>`)}`,
    lg('hw', ['#f4ecdd', '#e9dcc5']) + lg('hend', ['#fff6e0', '#e8d8b8']));

  S.rooftop = W(`<rect width="1600" height="900" fill="url(#rsk)"/>
    <circle cx="1240" cy="260" r="80" fill="#ffd9a8" opacity=".8"/>
    ${rep(22, i => `<rect x="${i * 76}" y="${420 - (i * 53) % 180}" width="64" height="${(i * 53) % 180 + 200}" fill="#4a3b5e" opacity=".75"/>`)}
    ${rep(60, i => `<rect x="${(i * 76) % 1600 + 12}" y="${450 + (i * 37) % 120}" width="8" height="10" fill="#ffd98a" opacity=".7"/>`)}
    <rect x="0" y="640" width="1600" height="260" fill="#8a8494"/>
    <g stroke="#d9d4de" stroke-width="6"><path d="M0,560H1600M0,600H1600"/>${rep(33, i => `<path d="M${i * 50},560V640"/>`)}</g>`,
    lg('rsk', ['#f2a4a8', '#f6c9a0', '#8a6fa8']));

  S.library = W(`<rect width="1600" height="900" fill="#4a3226"/>
    ${rep(5, c => `<g transform="translate(${30 + c * 320} 60)"><rect width="290" height="600" fill="#5e3f2e"/>${rep(6, r => `<rect x="0" y="${r * 100 + 90}" width="290" height="10" fill="#3a271d"/>${rep(14, b => `<rect x="${8 + b * 20}" y="${r * 100 + 20 + (b * 7) % 18}" width="16" height="${70 - (b * 7) % 18}" fill="${['#8a2f3a', '#2f4a6a', '#6a7a3a', '#c4a46a', '#5a3a6a', '#2a5a4a'][(b + r + c) % 6]}"/>`)}`)}</g>`)}
    <rect x="0" y="660" width="1600" height="240" fill="#6a4a36"/>
    <g transform="translate(560 600)"><rect width="480" height="30" fill="#7a5238"/><rect x="20" y="30" width="16" height="120" fill="#4a3226"/><rect x="444" y="30" width="16" height="120" fill="#4a3226"/></g>
    <circle cx="800" cy="560" r="160" fill="#ffd98a" opacity=".12"/><path d="M780,600h40l-10,-60h-20z" fill="#2a5a4a"/><circle cx="800" cy="530" r="14" fill="#fff1c0"/>`);

  S.garden = W(`<rect width="1600" height="900" fill="url(#gdsk)"/>
    ${tree(200, 380, 1.6, '#7aa36a')}${tree(1420, 380, 1.6, '#7aa36a')}${tree(560, 340, 1, '#8fb87a')}${tree(1060, 340, 1, '#8fb87a')}
    <rect x="0" y="560" width="1600" height="340" fill="#9bc183"/>
    <ellipse cx="800" cy="700" rx="320" ry="70" fill="#d9d2c4"/><ellipse cx="800" cy="690" rx="280" ry="54" fill="#8cc4e0"/>
    <rect x="780" y="520" width="40" height="170" fill="#d9d2c4"/><ellipse cx="800" cy="520" rx="80" ry="18" fill="#d9d2c4"/>
    <path d="M800,500q-40,-60 -90,20M800,500q40,-60 90,20M800,500v-60" stroke="#bfe4f6" stroke-width="5" fill="none" opacity=".8"/>
    ${rep(30, i => `<circle cx="${(i * 173) % 1600}" cy="${600 + (i * 61) % 280}" r="5" fill="${['#f4b9c8', '#fff', '#f7d36b'][i % 3]}"/>`)}`,
    lg('gdsk', ['#a9d3f2', '#eef6e6']));

  S.mall = W(`<rect width="1600" height="900" fill="#f4efe9"/>
    ${rep(3, i => `<g transform="translate(${80 + i * 500} 140)"><rect width="440" height="460" fill="#fff" stroke="#d9c7a6" stroke-width="6"/><rect x="20" y="70" width="400" height="370" fill="url(#mlg)"/><text x="220" y="48" text-anchor="middle" font-family="Cormorant Garamond,serif" font-size="34" letter-spacing="6" fill="#5a4636">${['MAISON LUNE', 'ATELIER VY', 'ROSÉ'][i]}</text>${rep(3, k => `<g transform="translate(${80 + k * 120} 160)"><circle cx="0" cy="0" r="14" fill="#e9d9c9"/><path d="M-26,24Q0,10 26,24L34,${170 + k * 20}H-34Z" fill="${['#e7a4b4', '#2b2730', '#c8ad83', '#9fc4ea', '#f6efe2'][(i + k) % 5]}"/></g>`)}</g>`)}
    <rect x="0" y="640" width="1600" height="260" fill="#e6ddd3"/>${rep(8, i => `<path d="M${i * 220},640V900" stroke="#d6cbbd" stroke-width="3"/>`)}
    ${rep(8, i => `<circle cx="${100 + i * 200}" cy="60" r="18" fill="#fff6d8"/>`)}`,
    lg('mlg', ['#fbf6ef', '#efe4d6']));

  S.beach = W(`<rect width="1600" height="900" fill="url(#bsk2)"/>
    <circle cx="800" cy="470" r="110" fill="#ffd6a0"/>
    <rect x="0" y="470" width="1600" height="200" fill="url(#sea)"/>
    ${rep(14, i => `<path d="M${(i * 137) % 1600},${500 + (i * 29) % 150}h${60 + (i % 3) * 30}" stroke="#fff" stroke-width="3" opacity=".5"/>`)}
    <path d="M0,640Q400,610 800,650T1600,630V900H0Z" fill="#f2dcb4"/>
    <path d="M0,660Q400,630 800,670T1600,650" stroke="#fff" stroke-width="5" fill="none" opacity=".7"/>
    <g transform="translate(1380 420)"><path d="M0,240Q20,120 -10,0" stroke="#7a5a3a" stroke-width="14" fill="none"/>${rep(6, i => `<path d="M-10,0q${-80 + i * 32},${-30 + (i % 2) * 20} ${-140 + i * 56},${30 + (i % 3) * 10}" stroke="#4e8a52" stroke-width="14" fill="none" stroke-linecap="round"/>`)}</g>`,
    lg('bsk2', ['#f6a99a', '#fbd3a6', '#ffe9c9']) + lg('sea', ['#5aa6c8', '#2f7aa2']));

  S.forest = W(`<rect width="1600" height="900" fill="url(#fsk)"/>
    ${rep(14, i => `<g transform="translate(${i * 120 - 20} ${300 + (i % 3) * 40})" opacity="${.5 + (i % 3) * .2}"><rect x="-12" y="0" width="24" height="600" fill="#1d2420"/><path d="M0,-180L-90,40H90Z M0,-260L-70,-60H70Z" fill="#1f3a2e"/></g>`)}
    <rect x="0" y="720" width="1600" height="180" fill="#1a231e"/>`,
    lg('fsk', ['#1a2230', '#2e3a44', '#3f4a4a']));

  S.villa = W(`<rect width="1600" height="900" fill="#f6f2ec"/>
    ${win(120, 120, 520, 460, 'url(#vsk)', '#fff')}
    <path d="M90,100Q200,350 120,620H60V100Z" fill="#fff" opacity=".9"/><path d="M670,100Q560,350 640,620H700V100Z" fill="#fff" opacity=".9"/>
    <rect x="0" y="640" width="1600" height="260" fill="#d9cbb8"/>
    <g transform="translate(820 420)"><rect width="680" height="70" fill="#8a6a4a"/><rect y="70" width="680" height="160" fill="#fff"/><path d="M20,90q120,-30 220,10t220,-10t200,20V230H20Z" fill="#eef1f6"/><ellipse cx="120" cy="80" rx="90" ry="30" fill="#fff" stroke="#e6e0d8"/><ellipse cx="320" cy="80" rx="90" ry="30" fill="#fff" stroke="#e6e0d8"/></g>`,
    lg('vsk', ['#cfe4f4', '#fff2de']));

  S.village = W(`<rect width="1600" height="900" fill="url(#vlsk)"/>
    <path d="M0,520Q300,380 600,500T1200,460T1600,480V900H0Z" fill="#8fb86a"/>
    <path d="M0,600Q400,520 800,600T1600,580V900H0Z" fill="#a6c97a"/>
    ${rep(18, i => `<path d="M${i * 100},${640 + (i % 2) * 20}q20,-20 40,0" stroke="#6f9a4a" stroke-width="4" fill="none"/>`)}
    <g transform="translate(1120 330)"><rect x="-30" y="40" width="60" height="320" fill="#6a4a30"/><circle cx="0" cy="0" r="160" fill="#5f8f4a"/><circle cx="-120" cy="60" r="100" fill="#5f8f4a"/><circle cx="120" cy="60" r="100" fill="#6f9f5a"/>${rep(20, i => `<circle cx="${-150 + (i * 47) % 300}" cy="${-80 + (i * 31) % 180}" r="6" fill="#f6efc8"/>`)}</g>
    <g transform="translate(260 470)"><path d="M0,0L90,-70L180,0Z" fill="#8a4a3a"/><rect x="20" y="0" width="140" height="100" fill="#e9dcc4"/><rect x="70" y="40" width="40" height="60" fill="#6a4a30"/></g>`,
    lg('vlsk', ['#ffd9a0', '#ffeccb', '#dfeccb']));

  S.hospital = W(`<rect width="1600" height="900" fill="#eef3f6"/>
    ${win(1060, 140, 380, 380, 'url(#hsk)', '#fff')}
    <rect x="0" y="640" width="1600" height="260" fill="#cfd9df"/>
    <g transform="translate(200 470)"><rect width="640" height="40" fill="#b8c4cc"/><rect y="40" width="640" height="130" fill="#fff"/><rect x="0" y="-80" width="30" height="250" fill="#9aa8b2"/><rect x="610" y="-40" width="30" height="210" fill="#9aa8b2"/><path d="M40,60h560v90h-560z" fill="#dbe8f2"/></g>
    <g transform="translate(940 300)"><rect x="-4" y="0" width="8" height="340" fill="#9aa8b2"/><rect x="-26" y="0" width="52" height="70" rx="12" fill="#dfeaf2" stroke="#9aa8b2"/></g>`,
    lg('hsk', ['#bcd8ec', '#fff']));

  S.stage = W(`<rect width="1600" height="900" fill="#1a0f1c"/>
    <path d="M0,0H1600V120Q800,180 0,120Z" fill="#7a1a2e"/>
    <path d="M0,0Q120,400 60,900H0Z M1600,0Q1480,400 1540,900H1600Z" fill="#8f2236"/>
    ${rep(8, i => `<path d="M${20 + i * 12},0Q${140 + i * 10},400 ${80 + i * 8},900" stroke="#6a1426" stroke-width="3" fill="none"/>`)}
    <path d="M500,0L300,900H1300L1100,0Z" fill="#fff4cc" opacity=".14"/>
    <rect x="0" y="680" width="1600" height="220" fill="#5a3a2a"/>${rep(16, i => `<path d="M${i * 100},680V900" stroke="#4a2e20" stroke-width="3"/>`)}
    <g transform="translate(800 470)" opacity=".85"><path d="M-260,210V-60L0,-220L260,-60V210Z" fill="#c9b6d8"/><rect x="-60" y="60" width="120" height="150" fill="#6a4a7a"/><path d="M-60,60q60,-80 120,0" fill="#6a4a7a"/></g>
    ${rep(30, i => `<circle cx="${(i * 191) % 1600}" cy="${(i * 97) % 300 + 140}" r="2" fill="#fff6d8"/>`)}`);

  S.hall = W(`<rect width="1600" height="900" fill="url(#hlw)"/>
    ${rep(5, i => `<rect x="${100 + i * 340}" y="60" width="60" height="640" fill="#f2ead8"/>`)}
    <g transform="translate(800 320)"><path d="M-300,380V0Q0,-300 300,0V380" fill="none" stroke="#fff" stroke-width="40"/>${rep(26, i => { const a = Math.PI * (i / 25); return `<circle cx="${-300 * Math.cos(a)}" cy="${-300 * Math.sin(a) * 1}" r="${22 + (i % 3) * 6}" fill="${['#fff', '#f6d6de', '#f2e6cf'][i % 3]}"/>`; })}</g>
    <rect x="0" y="700" width="1600" height="200" fill="#e9dccb"/><path d="M700,900L760,700H840L900,900Z" fill="#b8243e"/>
    ${chandelier(800, 40, 1, '#e7c46f')}
    ${rep(40, i => `<circle cx="${(i * 397) % 1600}" cy="${(i * 211) % 700}" r="2" fill="#fff" opacity=".8"/>`)}`,
    lg('hlw', ['#fbf4ea', '#f1e2cf']));

  S.airport = W(`<rect width="1600" height="900" fill="#e9eef2"/>
    <rect x="0" y="80" width="1600" height="480" fill="url(#ask)"/>
    ${rep(9, i => `<path d="M${i * 200},80V560" stroke="#8a96a2" stroke-width="10"/>`)}<path d="M0,320H1600" stroke="#8a96a2" stroke-width="6"/>
    <g transform="translate(1080 260) rotate(-12)" fill="#fff"><rect x="-160" y="-14" width="320" height="28" rx="14"/><path d="M-20,-10L-80,-90H-50L40,-10Z M-20,10L-80,90H-50L40,10Z M120,-10L150,-50H165L150,0Z"/></g>
    <rect x="0" y="560" width="1600" height="340" fill="#cfd6dc"/>${rep(10, i => `<path d="M${i * 180},560L${i * 260 - 400},900" stroke="#bcc4cb" stroke-width="3"/>`)}
    <rect x="80" y="20" width="520" height="56" fill="#1d2430"/><text x="100" y="58" font-family="monospace" font-size="26" fill="#ffd36a">PARIS CDG · 09:45 · CỔNG 12</text>`,
    lg('ask', ['#9fc6e8', '#e6eef6']));

  S.temple = W(`<rect width="1600" height="900" fill="url(#tsk)"/>
    <path d="M0,520L300,300L560,480L860,240L1200,470L1600,320V900H0Z" fill="#9db0a6" opacity=".7"/>
    <g transform="translate(800 330)"><path d="M-360,60Q0,-40 360,60L300,40Q0,-60 -300,40Z" fill="#7a2a22"/><rect x="-280" y="60" width="560" height="200" fill="#f0e2c4"/><path d="M-320,160Q0,80 320,160L280,140Q0,60 -280,140Z" fill="#8a3a2a"/>${rep(6, i => `<rect x="${-240 + i * 90}" y="170" width="20" height="90" fill="#9a3a2a"/>`)}<rect x="-50" y="180" width="100" height="80" fill="#5a2a1a"/></g>
    <rect x="0" y="600" width="1600" height="300" fill="#cdbf9e"/>${rep(8, i => `<rect x="${560 - i * 40}" y="${600 + i * 36}" width="${480 + i * 80}" height="36" fill="${i % 2 ? '#c4b592' : '#d6c9aa'}"/>`)}
    ${tree(180, 480, 1.3, '#4e7a52')}${tree(1420, 480, 1.3, '#4e7a52')}`,
    lg('tsk', ['#dfe9ee', '#f6efe2']));

  S.paris = W(`<rect width="1600" height="900" fill="url(#psk)"/>
    <g transform="translate(1180 120)" stroke="#5a4a5a" fill="none" stroke-width="5"><path d="M0,0L-90,520M0,0L90,520M-60,340H60M-36,200H36M-75,430Q0,380 75,430"/>${rep(12, i => `<path d="M${-6 - i * 6},${40 + i * 40}L${6 + i * 6},${80 + i * 40}"/>`)}</g>
    ${rep(14, i => `<rect x="${i * 120}" y="${430 - (i % 4) * 30}" width="110" height="${220 + (i % 4) * 30}" fill="#e6d8c6" stroke="#cbb9a4" stroke-width="3"/><path d="M${i * 120},${430 - (i % 4) * 30}l55,-40l55,40z" fill="#6a7a8a"/>`)}
    <rect x="0" y="640" width="1600" height="90" fill="#7aa6b8"/>
    <path d="M0,640Q800,520 1600,640V680Q800,560 0,680Z" fill="#c9b9a4"/>
    <rect x="0" y="730" width="1600" height="170" fill="#b8a890"/>
    ${rep(8, i => `<g transform="translate(${100 + i * 200} 560)"><path d="M0,0V-70" stroke="#2b2b33" stroke-width="4"/><circle cx="0" cy="-76" r="9" fill="#ffe6a6"/></g>`)}
    ${rep(30, i => `<circle cx="${(i * 233) % 1600}" cy="${(i * 97) % 400}" r="${2 + i % 3}" fill="#fff" opacity=".6"/>`)}`,
    lg('psk', ['#f6c7c9', '#fbe2d0', '#dfe6f0']));

  S.street = W(`<rect width="1600" height="900" fill="url(#ssk)"/>
    ${rep(12, i => `<rect x="${i * 140}" y="${200 + (i * 47) % 160}" width="130" height="700" fill="#2a2638"/>${rep(8, k => `<rect x="${i * 140 + 14 + (k % 3) * 38}" y="${240 + (i * 47) % 160 + Math.floor(k / 3) * 70}" width="22" height="34" fill="#ffd98a" opacity="${.3 + ((i + k) % 3) * .2}"/>`)}`)}
    <rect x="0" y="660" width="1600" height="240" fill="#2b2b36"/>
    ${rep(10, i => `<ellipse cx="${80 + i * 170}" cy="${740 + (i % 3) * 40}" rx="70" ry="8" fill="#ffd98a" opacity=".18"/>`)}
    ${rep(4, i => `<g transform="translate(${200 + i * 400} 660)"><path d="M0,0V-300" stroke="#1a1a22" stroke-width="8"/><circle cx="0" cy="-306" r="16" fill="#ffe2a0"/><circle cx="0" cy="-306" r="70" fill="#ffe2a0" opacity=".15"/></g>`)}`,
    lg('ssk', ['#151628', '#2c2a48']));

  S.black = W(`<rect width="1600" height="900" fill="#0d0a10"/>`);
  S.white = W(`<rect width="1600" height="900" fill="#fbf7f2"/>`);
  S.cafe = W(`<rect width="1600" height="900" fill="#e9d8c4"/>
    ${win(140, 120, 600, 440, 'url(#cfsk)', '#5a3a2a')}
    ${rep(30, i => `<path d="M${150 + (i * 37) % 580},${130 + (i * 53) % 420}v18" stroke="#fff" stroke-width="2" opacity=".6"/>`)}
    <rect x="0" y="640" width="1600" height="260" fill="#8a6248"/>
    <g transform="translate(900 200)"><rect width="560" height="360" fill="#5a3a2a"/>${rep(3, r => `<rect x="20" y="${30 + r * 110}" width="520" height="12" fill="#3a271d"/>${rep(8, k => `<rect x="${40 + k * 62}" y="${r * 110 - 20 + 30}" width="30" height="46" rx="6" fill="${['#f6efe2', '#c8ad83', '#6a8a6a', '#e7a4b4'][(k + r) % 4]}"/>`)}`)}</g>
    <g transform="translate(560 600)"><ellipse cx="0" cy="0" rx="140" ry="24" fill="#6a4a36"/><rect x="-8" y="0" width="16" height="140" fill="#4a3226"/><rect x="-30" y="-30" width="22" height="26" rx="4" fill="#fff"/><path d="M-20,-36q4,-10 0,-20" stroke="#fff" stroke-width="2" opacity=".6" fill="none"/></g>
    ${rep(5, i => `<circle cx="${200 + i * 300}" cy="60" r="16" fill="#ffe2a0"/>`)}`,
    lg('cfsk', ['#7f93a8', '#b8c4cc']));

  window.SCENES = S;
})();
