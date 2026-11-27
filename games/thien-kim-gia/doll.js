/* Doll renderer: layered SVG paper-doll. viewBox 0 0 200 480 */
(function () {
  const SKIN = { light: '#f8dfcd', warm: '#efc6a6', tan: '#cf9a72', deep: '#93603f' };

  function shade(hex, amt) {
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    const n = parseInt(c, 16);
    const ch = [n >> 16, (n >> 8) & 255, n & 255].map(v =>
      Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt / 100) : v + (255 - v) * amt / 100))));
    return '#' + ch.map(v => v.toString(16).padStart(2, '0')).join('');
  }
  const P = (x, y) => (+x).toFixed(1) + ',' + (+y).toFixed(1);
  function lerpK(k, y) {
    if (y <= k[0][0]) return k[0][1];
    for (let i = 0; i < k.length - 1; i++) {
      const a = k[i], b = k[i + 1];
      if (y <= b[0]) return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]);
    }
    return k[k.length - 1][1];
  }
  const ep = s => (s.length === 2 ? s : s[0] === 'L' ? [s[1], s[2]] : [s[3], s[4]]);
  // build a left-to-center outline then mirror to make symmetric closed path
  function sym(segs) {
    let d = 'M' + P(segs[0][0], segs[0][1]);
    for (let i = 1; i < segs.length; i++) {
      const s = segs[i];
      d += s[0] === 'L' ? 'L' + P(s[1], s[2]) : 'Q' + P(s[1], s[2]) + ' ' + P(s[3], s[4]);
    }
    const m = x => 200 - x;
    const last = ep(segs[segs.length - 1]);
    d += 'L' + P(m(last[0]), last[1]);
    for (let i = segs.length - 1; i >= 1; i--) {
      const s = segs[i], prev = ep(segs[i - 1]);
      d += s[0] === 'L' ? 'L' + P(m(prev[0]), prev[1]) : 'Q' + P(m(s[1]), s[2]) + ' ' + P(m(prev[0]), prev[1]);
    }
    return d + 'Z';
  }
  const MIR = inner => inner + '<g transform="matrix(-1 0 0 1 200 0)">' + inner + '</g>';

  // ---------- body geometry ----------
  const GEO = {
    f: {
      body: [[116, 68], [124, 66], [134, 66], [143, 69], [160, 74], [175, 78], [190, 81], [205, 77], [218, 74], [228, 73], [245, 74], [270, 74]],
      sh: [67, 119], ap: [69, 143],
      armO: [[118, 66], [128, 59], [142, 56], [190, 52], [250, 51]],
      armI: [[142, 74], [160, 71], [190, 66], [250, 63]],
      wrist: 250, hand: [57, 259, 6.5, 10],
      legO: [[224, 73], [260, 72], [300, 74], [340, 77], [400, 80], [440, 83]],
      legI: [[246, 100], [262, 99], [300, 98], [340, 95], [400, 94], [440, 93]],
      ankle: 438, foot: [88, 446],
      neckTop: 108
    },
    m: {
      body: [[118, 62], [126, 59], [136, 59], [146, 63], [170, 73], [192, 79], [210, 79], [230, 78], [250, 78], [270, 78]],
      sh: [60, 121], ap: [63, 146],
      armO: [[120, 60], [130, 52], [146, 49], [192, 45], [254, 45]],
      armI: [[146, 68], [194, 60], [254, 58]],
      wrist: 254, hand: [51, 264, 7.5, 11.5],
      legO: [[226, 78], [300, 79], [340, 80], [440, 84]],
      legI: [[248, 100], [300, 99], [340, 97], [440, 96]],
      ankle: 440, foot: [90, 448],
      neckTop: 108
    }
  };
  const bx = (B, y) => lerpK(B.body, y);
  function side(B, y0, y1, off) {
    const out = [];
    for (let y = y0; y < y1; y += 6) out.push(['L', bx(B, y) - off, y]);
    out.push(['L', bx(B, y1) - off, y1]);
    return out;
  }

  // ---------- paint helpers ----------
  let PATS = null, UID = '';
  function paint(c) {
    if (!c) return { fill: '#ccc', base: '#ccc' };
    if (c.indexOf(':') < 0) return { fill: c, base: c };
    const [type, a, b, c3] = c.split(':');
    const id = UID + 'p' + Object.keys(PATS).length;
    let body = '';
    if (type === 'plaid') body = `<rect width="16" height="16" fill="${a}"/><rect x="0" y="5" width="16" height="5" fill="${b}" opacity=".45"/><rect x="5" y="0" width="5" height="16" fill="${b}" opacity=".45"/><path d="M0 12.5H16M12.5 0V16" stroke="${c3 || '#e9cf6b'}" stroke-width=".8" opacity=".9"/>`;
    else if (type === 'stripe') body = `<rect width="8" height="8" fill="${a}"/><rect y="0" width="8" height="3.2" fill="${b}"/>`;
    else if (type === 'dot') body = `<rect width="10" height="10" fill="${a}"/><circle cx="3" cy="3" r="1.5" fill="${b}"/><circle cx="8" cy="8" r="1.5" fill="${b}"/>`;
    else if (type === 'floral') body = `<rect width="18" height="18" fill="${a}"/><g fill="${b}"><circle cx="5" cy="4" r="1.6"/><circle cx="7.6" cy="5.2" r="1.6"/><circle cx="6.6" cy="7.7" r="1.6"/><circle cx="3.6" cy="7.6" r="1.6"/><circle cx="2.8" cy="5" r="1.6"/></g><circle cx="5.2" cy="6" r="1" fill="${c3 || '#f7d36b'}"/><g fill="${b}" opacity=".7"><circle cx="14" cy="14" r="1.3"/><circle cx="16" cy="15.4" r="1.3"/><circle cx="12.4" cy="15.8" r="1.3"/></g><path d="M9 12q2-1 3 1" stroke="${c3 || '#7aa36a'}" fill="none" stroke-width=".8"/>`;
    else if (type === 'gingham') body = `<rect width="10" height="10" fill="${a}"/><rect width="5" height="10" fill="${b}" opacity=".5"/><rect width="10" height="5" fill="${b}" opacity=".5"/>`;
    else if (type === 'tweed') body = `<rect width="6" height="6" fill="${a}"/><path d="M0 0L6 6M6 0L0 6" stroke="${b}" stroke-width=".7" opacity=".7"/><circle cx="3" cy="3" r=".7" fill="${c3 || '#fff'}"/>`;
    else if (type === 'sparkle') body = `<rect width="14" height="14" fill="${a}"/><g fill="${b}"><circle cx="3" cy="4" r=".8"/><circle cx="10" cy="2" r=".6"/><circle cx="7" cy="9" r=".9"/><circle cx="12" cy="12" r=".6"/><circle cx="2" cy="12" r=".5"/></g>`;
    else if (type === 'denim') body = `<rect width="6" height="6" fill="${a}"/><path d="M0 6L6 0" stroke="${b}" stroke-width=".8" opacity=".5"/>`;
    else if (type === 'tartan') body = `<rect width="20" height="20" fill="${a}"/><rect x="0" y="0" width="8" height="20" fill="${b}" opacity=".55"/><rect x="0" y="0" width="20" height="8" fill="${b}" opacity=".55"/><path d="M13 0V20M0 13H20" stroke="${c3 || '#e9e2cf'}" stroke-width=".7" opacity=".85"/><path d="M4 0V20M0 4H20" stroke="${c3 || '#e9e2cf'}" stroke-width=".35" opacity=".6"/>`;
    else if (type === 'knit') body = `<rect width="4" height="6" fill="${a}"/><path d="M1 0L2 3L3 0M1 3L2 6L3 3" stroke="${b}" stroke-width=".5" fill="none" opacity=".55"/>`;
    const sz = type === 'tartan' ? 20 : type === 'knit' ? 4 : type === 'floral' ? 18 : type === 'plaid' ? 16 : type === 'sparkle' ? 14 : type === 'dot' || type === 'gingham' ? 10 : type === 'stripe' ? 8 : 6;
    PATS[id] = `<pattern id="${id}" width="${sz}" height="${type === 'knit' ? 6 : sz}" patternUnits="userSpaceOnUse">${body}</pattern>`;
    return { fill: `url(#${id})`, base: a };
  }
  function G(d, c, extra) {
    const p = paint(c);
    return `<path d="${d}" fill="${p.fill}" stroke="${shade(p.base, -32)}" stroke-width="1.1" stroke-linejoin="round" ${extra || ''}/><path d="${d}" fill="url(#${UID}sh)" pointer-events="none"/>`;
  }
  const baseOf = c => (c.indexOf(':') < 0 ? c : c.split(':')[1]);
  const line = (d, col, w, extra) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w || 1}" stroke-linecap="round" stroke-linejoin="round" ${extra || ''}/>`;

  // ---------- garment shapes ----------
  function neckSegs(B, type) {
    const [sx, sy] = B.sh, m = B === GEO.m;
    switch (type) {
      case 'v': return [[100, 142], ['L', 90, 110], ['Q', sx + 12, 112, sx, sy]];
      case 'deepv': return [[100, 158], ['L', 91, 110], ['Q', sx + 12, 112, sx, sy]];
      case 'square': return [[100, 128], ['L', 85, 128], ['L', 84, 114], ['L', sx + 3, sy - 1]];
      case 'high': return [[100, 93], ['L', 91, 93], ['L', 90, 110], ['Q', sx + 12, 112, sx, sy]];
      case 'off': return [[100, 130], ['Q', 86, 125, 63, 129]];
      case 'sweet': return [[100, 137], ['Q', 95, 126, 86, 126], ['Q', 76, 127, 70, 135]];
      case 'cami': return [[100, 131], ['Q', 90, 124, 77, 127], ['L', 71, 140]];
      case 'halter': return [[100, 130], ['Q', 94, 118, 93, 101], ['L', 89, 104], ['Q', 84, 124, 72, 141]];
      default: return [[100, m ? 107 : 106], ['Q', 93, 106, 90, 110], ['Q', sx + 11, 112, sx, sy]];
    }
  }
  function torsoPath(B, neck, hem, loose) {
    loose = loose || 0;
    const segs = neckSegs(B, neck);
    const shoulderBased = ['off', 'sweet', 'halter', 'cami'].indexOf(neck) < 0;
    if (shoulderBased) segs.push(['Q', B.sh[0] - 4 - loose, B.sh[1] + 9, B.ap[0] - loose, B.ap[1]]);
    const y0 = neck === 'off' ? 134 : neck === 'sweet' ? 139 : neck === 'cami' ? 144 : neck === 'halter' ? 146 : B.ap[1] + 5;
    side(B, y0, hem, loose).forEach(s => segs.push(s));
    segs.push(['L', 100, hem + 1]);
    return sym(segs);
  }
  function sleevePath(B, len, loose) {
    loose = loose || 0;
    const o = [], inn = [];
    for (let y = B.sh[1] - 1; y < len; y += 8) o.push([lerpK(B.armO, y) - 1.5 - loose, y]);
    o.push([lerpK(B.armO, len) - 1.5 - loose, len]);
    for (let y = len; y > B.ap[1]; y -= 8) inn.push([lerpK(B.armI, y) + 1.5 + loose * 0.6, y]);
    let d = 'M' + P(B.sh[0] + 9, B.sh[1] - 5);
    o.forEach(p => d += 'L' + P(p[0], p[1]));
    inn.forEach(p => d += 'L' + P(p[0], p[1]));
    d += 'L' + P(B.ap[0] + 3, B.ap[1] - 2) + 'Z';
    return d;
  }
  function sleeves(B, len, c, opt) {
    opt = opt || {};
    if (!len) return '';
    let s = '';
    if (opt.puff) s += G(`M${B.sh[0] + 8},${B.sh[1] - 6} C${B.sh[0] - 18},${B.sh[1] - 6} ${B.sh[0] - 20},${B.sh[1] + 30} ${B.sh[0] - 6},${B.sh[1] + 34} C${B.sh[0] + 4},${B.sh[1] + 36} ${B.sh[0] + 10},${B.sh[1] + 24} ${B.sh[0] + 10},${B.sh[1] + 10}Z`, c);
    if (!opt.puffOnly) s = G(sleevePath(B, len, opt.loose), c) + s;
    if (opt.cuff) {
      const xo = lerpK(B.armO, len) - 1.5 - (opt.loose || 0), xi = lerpK(B.armI, len) + 1.5;
      s += line(`M${xo},${len - 5}L${xi},${len - 5}`, shade(baseOf(c), -28), 1);
    }
    return MIR(s);
  }
  function skirtPath(B, kind, w, hem, half) {
    const xw = bx(B, w) - 1;
    const segs = [[100, w], ['L', xw, w]];
    if (kind === 'pleat') {
      segs.push(['Q', bx(B, w + 22) - 5, w + 26, 100 - half, hem]);
      const n = 7;
      for (let i = 1; i <= n; i++) { const x = 100 - half + half * i / n; segs.push(['L', x, hem + (i % 2 ? 4 : 0) + i * 0.6]); }
      return sym(segs);
    }
    if (kind === 'pencil') { segs.push(['Q', 70, 214, 72, 232]); segs.push(['L', 78, hem]); segs.push(['L', 100, hem]); return sym(segs); }
    if (kind === 'ball') { segs.push(['Q', 64, w + 26, 100 - half, hem]); segs.push(['Q', 100 - half * 0.5, hem + 8, 100, hem + 8]); return sym(segs); }
    if (kind === 'mermaid') { segs.push(['Q', 71, 212, 73, 236]); segs.push(['Q', 80, 320, 82, 360]); segs.push(['Q', 74, 420, 100 - half, hem]); segs.push(['Q', 80, hem + 5, 100, hem + 5]); return sym(segs); }
    if (kind === 'slip') { segs.push(['Q', 72, 214, 73, 232]); segs.push(['L', 100 - half, hem]); segs.push(['Q', 90, hem + 3, 100, hem + 3]); return sym(segs); }
    // aline / pleat / flare
    segs.push(['Q', bx(B, w + 26) - 4, w + 30, 100 - half, hem]);
    segs.push(['Q', 100 - half * 0.5, hem + 5, 100, hem + 5]);
    return sym(segs);
  }
  function pleats(B, w, hem, half, col, n) {
    let s = '';
    n = n || 6;
    const xw = bx(B, w) - 1;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const x0 = xw + (200 - 2 * xw) * t, x1 = (100 - half) + (2 * half) * t;
      s += line(`M${x0},${w + 6}L${x1},${hem + 3}`, col, 0.8, 'opacity=".55"');
    }
    return s;
  }
  function pantsPath(B, kind, w) {
    const m = B === GEO.m;
    const xw = bx(B, w) - 1;
    const segs = [[100, w], ['L', xw, w]];
    const hipX = bx(B, 226) - 1;
    if (kind === 'shorts') { segs.push(['L', hipX, 226]); segs.push(['L', 70, 274]); segs.push(['L', 99, 278]); segs.push(['L', 100, 256]); return sym(segs); }
    if (kind === 'wide') { segs.push(['L', hipX, 226]); segs.push(['Q', 66, 330, 63, 444]); segs.push(['L', 98.5, 446]); segs.push(['L', 100, 254]); return sym(segs); }
    if (kind === 'slim') {
      segs.push(['L', hipX, 226]);
      for (let y = 250; y <= B.ankle; y += 30) segs.push(['L', lerpK(B.legO, y) - 2, y]);
      segs.push(['L', lerpK(B.legO, B.ankle) - 2, B.ankle]); segs.push(['L', lerpK(B.legI, B.ankle) + 2, B.ankle]);
      for (let y = B.ankle - 30; y > 252; y -= 30) segs.push(['L', lerpK(B.legI, y) + 1.5, y]);
      segs.push(['L', 100, 252]); return sym(segs);
    }
    // straight
    segs.push(['L', hipX, 226]); segs.push(['L', m ? 76 : 74, B.ankle + 2]); segs.push(['L', m ? 98 : 97, B.ankle + 2]); segs.push(['L', 100, 252]);
    return sym(segs);
  }
  function legPath(B) {
    let d = 'M' + P(lerpK(B.legO, B.legO[0][0]), B.legO[0][0]);
    for (let y = B.legO[0][0] + 10; y <= B.ankle; y += 12) d += 'L' + P(lerpK(B.legO, y), y);
    d += 'L' + P(lerpK(B.legO, B.ankle), B.ankle) + 'L' + P(lerpK(B.legI, B.ankle), B.ankle);
    for (let y = B.ankle - 12; y >= 246; y -= 12) d += 'L' + P(lerpK(B.legI, y), y);
    d += 'L100,240Z';
    return d;
  }
  function legBand(B, y0, y1, off, c) {
    let d = 'M' + P(lerpK(B.legO, y0) - off, y0);
    for (let y = y0 + 10; y < y1; y += 10) d += 'L' + P(lerpK(B.legO, y) - off, y);
    d += 'L' + P(lerpK(B.legO, y1) - off, y1) + 'L' + P(lerpK(B.legI, y1) + off, y1);
    for (let y = y1 - 10; y > y0; y -= 10) d += 'L' + P(lerpK(B.legI, y) + off, y);
    d += 'L' + P(lerpK(B.legI, y0) + off, y0) + 'Z';
    return G(d, c);
  }
  function armPath(B) { return sleevePath(B, B.wrist, -1.6); }

  // ---------- items ----------
  const ITEMS = {};
  function def(id, cat, name, tags, col, draw, opt) {
    opt = opt || {};
    ITEMS[id] = { id, cat, name, tags, col, draw, body: opt.body || 'f', unlock: opt.unlock || 0, hidden: !!opt.hidden };
  }
  const F = GEO.f, M = GEO.m;

  // tops (female)
  function top(B, neck, hem, c, sl, extra, opt) {
    opt = opt || {};
    let s = sleeves(B, sl, c, opt);
    s += G(torsoPath(B, neck, hem, opt.loose), c);
    if (opt.straps) s += MIR(line(`M78,127L85,${B.neckTop + 3}`, shade(baseOf(c), -20), 1.6));
    return s + (extra || '');
  }
  const collar = (c) => MIR(`<path d="M99.5,113L91,106L83,119L96,125Z" fill="${c}" stroke="${shade(c, -25)}" stroke-width="1"/>`);
  const buttons = (y0, y1, c) => line(`M100,${y0}L100,${y1}`, shade(c, -20), .8) + [0, 1, 2, 3].map(i => `<circle cx="100" cy="${y0 + 8 + i * (y1 - y0 - 10) / 3.2}" r="1.1" fill="${shade(c, -30)}"/>`).join('');

  def('t_school_shirt', 'top', 'Sơ mi trắng Thánh Lan', ['school', 'preppy'], '#fbfbf7', (c) => top(F, 'crew', 190, c, 246, collar(c) + buttons(114, 188, c), { cuff: 1 }), { unlock: 2 });
  def('t_sailor', 'top', 'Áo thủy thủ', ['school', 'cute'], '#fdfdf9', (c) => top(F, 'v', 192, c, 160, MIR(`<path d="M100,142L90,108L68,118L66,134L86,138Z" fill="#26304f" stroke="#151b30"/><path d="M93,120L71,126" stroke="#fff" stroke-width="1.2"/>`) , { cuff: 1 }), { unlock: 2 });
  def('t_blouse_puff', 'top', 'Blouse tay phồng', ['sweet', 'elegant', 'vintage'], '#f8eedd', (c) => top(F, 'square', 192, c, 150, line('M86,128Q100,134 114,128', shade(c, -15), .8), { puff: 1, cuff: 1 }), { unlock: 0 });
  def('t_knit', 'top', 'Len vặn thừng', ['cozy', 'casual', 'winter', 'sweet'], '#cdb9df', (c) => top(F, 'crew', 214, c, 246, line('M86,150L84,212M100,148L100,214M114,150L116,212', shade(c, -18), 2, 'stroke-dasharray="3 3"') + line('M76,208L124,208', shade(c, -22), 1.2), { loose: 3, cuff: 1 }), { unlock: 1 });
  def('t_turtle', 'top', 'Cổ lọ đen', ['chic', 'cool', 'winter', 'dark'], '#1e1b22', (c) => top(F, 'high', 192, c, 246, line('M91,98L109,98M91,103L109,103', '#3a3540', .8), { cuff: 1 }), { unlock: 6 });
  def('t_cami', 'top', 'Cami lụa', ['sexy', 'summer', 'chic'], '#ecd8b8', (c) => top(F, 'cami', 192, c, 0, '', { straps: 1 }), { unlock: 5 });
  def('t_offshoulder', 'top', 'Trễ vai bèo', ['summer', 'sweet', 'cute'], '#fffaf3', (c) => top(F, 'off', 186, c, 0, G('M60,126Q100,140 140,126L142,140Q100,154 58,140Z', c)), { unlock: 5 });
  def('t_croptee', 'top', 'Croptop basic', ['casual', 'street', 'sporty'], '#f4f4f0', (c) => top(F, 'crew', 172, c, 160), { unlock: 4 });
  def('t_stripe', 'top', 'Áo sọc Breton', ['casual', 'vintage', 'chic'], 'stripe:#f8f5ee:#26304f', (c) => top(F, 'crew', 200, c, 246, '', { cuff: 1, loose: 1 }), { unlock: 1 });
  def('t_corset', 'top', 'Corset đen', ['cool', 'party', 'sexy', 'dark'], '#17151a', (c) => top(F, 'sweet', 196, c, 0, line('M100,140L100,194', '#555', .8) + line('M94,150L106,156M106,150L94,156M94,164L106,170M106,164L94,170M94,178L106,184M106,178L94,184', '#777', .7)), { unlock: 6 });
  def('t_shirt_oversize', 'top', 'Sơ mi oversize sọc', ['casual', 'chic'], 'stripe:#eef3fb:#9fb6dc', (c) => top(F, 'crew', 236, c, 200, collar('#eef3fb') + buttons(114, 232, '#9fb6dc'), { loose: 6, cuff: 1 }), { unlock: 4 });
  def('t_halter', 'top', 'Halter đỏ rượu', ['party', 'sexy'], '#a3203a', (c) => top(F, 'halter', 192, c, 0), { unlock: 7 });

  // bottoms (female)
  const sk = (kind, w, hem, half, c, pl, extra) => G(skirtPath(F, kind, w, hem, half), c) + (pl ? pleats(F, w, hem, half, shade(baseOf(c), -35), pl) : '') + (extra || '');
  def('b_pleat_plaid', 'bottom', 'Váy xếp ly kẻ caro', ['school', 'preppy'], 'tartan:#232a46:#4a5378:#e9e2cf', (c) => sk('pleat', 188, 272, 44, c, 12) + G('M81,186L119,186L119,194L81,194Z', c), { unlock: 2 });
  def('b_plaid_red', 'bottom', 'Mini caro đỏ', ['preppy', 'cute', 'vintage'], 'plaid:#8f1d2c:#2b2032:#e8d27c', (c) => sk('aline', 188, 258, 36, c, 7), { unlock: 2 });
  def('b_pleat_white', 'bottom', 'Váy tennis trắng', ['sporty', 'cute', 'summer'], '#f9f9f6', (c) => sk('aline', 188, 256, 37, c, 8), { unlock: 5 });
  def('b_aline_midi', 'bottom', 'Chân váy chữ A midi', ['elegant', 'vintage', 'sweet'], '#d9c3a3', (c) => sk('aline', 188, 360, 50, c, 0), { unlock: 0 });
  def('b_pencil', 'bottom', 'Chân váy bút chì', ['chic', 'formal', 'cool'], '#232027', (c) => sk('pencil', 188, 322, 0, c, 0, line('M100,290L100,322', '#000', .8)), { unlock: 4 });
  def('b_leather_mini', 'bottom', 'Mini da', ['cool', 'party', 'dark', 'street'], '#121014', (c) => sk('slip', 188, 250, 31, c, 0), { unlock: 6 });
  def('b_maxi_floral', 'bottom', 'Maxi hoa nhí', ['summer', 'sweet', 'vintage'], 'floral:#f3ead8:#e7a4b4:#f6cf5e', (c) => sk('aline', 188, 438, 56, c, 0), { unlock: 5 });
  def('b_jeans', 'bottom', 'Jeans ống đứng', ['casual', 'street'], 'denim:#5b78a6:#3e5a85', (c) => G(pantsPath(F, 'straight', 188), c) + line('M84,192Q86,206 80,212', '#2f4a72', .8), { unlock: 1 });
  def('b_wide', 'bottom', 'Quần ống rộng kem', ['chic', 'elegant'], '#efe4d0', (c) => G(pantsPath(F, 'wide', 186), c) + line('M86,250L80,440M114,250L120,440', shade(c, -15), .8), { unlock: 1 });
  def('b_shorts', 'bottom', 'Short denim', ['summer', 'casual'], 'denim:#7b98c4:#5b78a6', (c) => G(pantsPath(F, 'shorts', 188), c), { unlock: 5 });
  def('b_cargo', 'bottom', 'Cargo kaki', ['street', 'cool'], '#7a7458', (c) => G(pantsPath(F, 'straight', 188), c) + MIR(G('M73,290L88,290L88,316L74,316Z', shade(c, -8))), { unlock: 6 });

  // dresses (female)
  def('d_birthday', 'dress', 'Váy tulle sinh nhật', ['party', 'sweet', 'elegant'], '#f5c9d4', (c) => sk('ball', 186, 332, 66, c, 0, pleats(F, 186, 332, 66, '#fff', 10)) + top(F, 'sweet', 190, c, 140, line('M70,140Q100,150 130,140', '#fff', .8, 'opacity=".7"'), { puff: 1, puffOnly: 1 }) + `<g fill="#fff" opacity=".8"><circle cx="82" cy="250" r="1"/><circle cx="118" cy="280" r="1"/><circle cx="96" cy="300" r="1"/><circle cx="70" cy="300" r="1"/><circle cx="128" cy="240" r="1"/></g>`, { unlock: 0 });
  def('d_ballgown_blue', 'dress', 'Dạ hội xanh băng', ['formal', 'elegant', 'party', 'luxe'], 'sparkle:#bcd6ea:#ffffff', (c) => sk('ball', 186, 456, 92, c, 0, pleats(F, 186, 456, 92, '#fff', 9)) + top(F, 'off', 190, c, 0, G('M58,126Q100,138 142,126L143,138Q100,150 57,138Z', c)), { unlock: 3 });
  def('d_black_gown', 'dress', 'Hắc thiên nga', ['formal', 'dark', 'party', 'sexy', 'luxe'], '#141217', (c) => G(skirtPath(F, 'slip', 188, 452, 54), c) + `<path d="M108,300L118,452L104,452Z" fill="#f0d3bf" opacity="0"/>` + line('M110,290L116,452', '#3a3640', .8) + top(F, 'deepv', 192, c, 0, '', {}), { unlock: 3 });
  def('d_qipao', 'dress', 'Sườn xám nhung', ['elegant', 'vintage', 'formal'], '#7b1d34', (c) => G(skirtPath(F, 'pencil', 188, 372, 0), c) + top(F, 'high', 192, c, 140, line('M100,110Q110,118 118,124', '#e7c46f', 1.2) + line('M76,372L79,330', '#e7c46f', .9)), { unlock: 3 });
  def('d_mermaid_wine', 'dress', 'Đuôi cá rượu vang', ['formal', 'sexy', 'dark', 'luxe'], '#5a1229', (c) => G(skirtPath(F, 'mermaid', 188, 456, 66), c) + top(F, 'sweet', 192, c, 0), { unlock: 3 });
  def('d_velvet_green', 'dress', 'Nhung lục bảo', ['party', 'elegant', 'vintage'], '#1f5b49', (c) => G(skirtPath(F, 'aline', 188, 352, 52), c) + top(F, 'off', 190, c, 0, G('M58,126Q100,138 142,126L143,138Q100,150 57,138Z', c)), { unlock: 0 });
  def('d_babydoll_lilac', 'dress', 'Babydoll tím khoai môn', ['cute', 'sweet'], '#d8c3ef', (c) => sk('aline', 160, 262, 50, c, 9) + top(F, 'square', 162, c, 146, line('M70,160L130,160', '#fff', 1.6), { puff: 1, cuff: 1 }), { unlock: 0 });
  def('d_sundress', 'dress', 'Váy hoa nắng', ['summer', 'sweet', 'casual'], 'floral:#fbe7a6:#ffffff:#e98a5a', (c) => sk('aline', 188, 330, 52, c, 0) + top(F, 'cami', 192, c, 0, '', { straps: 1 }), { unlock: 5 });
  def('d_white_bridal', 'dress', 'Đầm đính hôn', ['bridal', 'formal', 'elegant', 'luxe'], 'sparkle:#fffaf5:#e9d9b8', (c) => sk('ball', 186, 458, 96, c, 0, pleats(F, 186, 458, 96, '#e9dccb', 11)) + top(F, 'sweet', 190, c, 0, line('M72,170Q100,178 128,170', '#e9d9b8', 1)) + `<path d="M70,136Q100,128 130,136" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>`, { unlock: 9 });
  def('d_princess', 'dress', 'Váy công chúa lễ hội', ['costume', 'formal', 'cute'], 'sparkle:#f6c0d0:#f7e3a3', (c) => sk('ball', 186, 456, 94, c, 0, G('M60,300Q100,290 140,300L150,456L50,456Z', '#fbe6ee', 'opacity=".55"')) + top(F, 'sweet', 190, c, 150, line('M100,140L100,190', '#e8c877', 1.6), { puff: 1, cuff: 1 }), { unlock: 8 });
  def('d_shirtdress', 'dress', 'Đầm sơ mi xanh sage', ['casual', 'chic', 'vintage'], '#a8b89a', (c) => G(skirtPath(F, 'aline', 188, 350, 46), c) + top(F, 'crew', 192, c, 170, collar('#a8b89a') + buttons(114, 340, c) + G('M78,186L122,186L122,194L78,194Z', '#7d8b6e'), { cuff: 1 }), { unlock: 1 });
  def('d_knit_dress', 'dress', 'Đầm len xám', ['winter', 'cozy', 'chic'], '#9c9aa3', (c) => G(skirtPath(F, 'slip', 188, 360, 38), c) + top(F, 'high', 192, c, 246, line('M84,200L86,356M116,200L114,356', shade(c, -14), 1.4, 'stroke-dasharray="3 3"'), { cuff: 1 }), { unlock: 7 });
  def('d_tennis', 'dress', 'Đầm tennis', ['sporty', 'summer', 'cute'], '#ffffff', (c) => sk('aline', 196, 262, 38, c, 8) + top(F, 'v', 198, c, 0, MIR(line('M90,112L100,140', '#2c6b4e', 1.4))), { unlock: 5 });
  def('d_slip_black', 'dress', 'Slip dress đen', ['sexy', 'chic', 'party', 'dark'], '#18161b', (c) => G(skirtPath(F, 'slip', 188, 352, 40), c) + top(F, 'cami', 192, c, 0, '', { straps: 1 }), { unlock: 6 });
  def('x_plain', 'dress', 'Váy cũ', ['casual'], '#8f887a', (c) => G(skirtPath(F, 'aline', 188, 340, 44), c) + top(F, 'crew', 192, c, 160, collar('#e9e4da')), { hidden: 1 });
  def('x_hospital', 'dress', 'Áo bệnh nhân', ['casual'], 'stripe:#eaf1f7:#a9c3db', (c) => G(skirtPath(F, 'aline', 188, 330, 44), c) + top(F, 'v', 192, c, 160, '', { loose: 4 }), { hidden: 1 });

  // outerwear (female)
  function outer(B, hem, c, opt) {
    opt = opt || {};
    const [sx, sy] = B.sh, off = 3 + (opt.loose || 0);
    let d = `M90,108Q${sx + 11},111 ${sx - 2},${sy}Q${sx - 7},${sy + 10} ${B.ap[0] - off},${B.ap[1] + 2}`;
    const flare = opt.flare || 0;
    for (let y = B.ap[1] + 8; y <= hem; y += 8) d += 'L' + P(bx(B, Math.min(y, 232)) - off - (y > 232 ? (y - 232) * flare : 0), y);
    d += `L${opt.open || 96},${hem}L${opt.open || 96},${opt.lapelY || 170}L${opt.collarless ? 92 : 88},${opt.collarless ? 120 : 140}L91,110Z`;
    let s = G(sleevePath(B, B.wrist - 2, 3 + (opt.loose || 0)), c);
    s += G(d, c);
    if (!opt.collarless) s += `<path d="M91,110L88,140L96,${opt.lapelY || 170}L95,150L82,127Z" fill="${shade(baseOf(c), -16)}" stroke="${shade(baseOf(c), -35)}" stroke-width=".8"/>`;
    if (opt.trim) s += line(d, opt.trim, 1.6, 'opacity=".9"');
    return MIR(s) + (opt.extra || '');
  }
  def('o_blazer_navy', 'outer', 'Blazer Thánh Lan', ['school', 'preppy', 'formal'], '#232c4b', (c) => outer(F, 232, c, { extra: `<path d="M118,160l7,0l0,9l-3.5,3l-3.5,-3z" fill="#d9b85c"/>` + `<circle cx="96" cy="196" r="1.6" fill="#d9b85c"/><circle cx="96" cy="214" r="1.6" fill="#d9b85c"/>` }), { unlock: 2 });
  def('o_blazer_black', 'outer', 'Blazer oversize đen', ['chic', 'cool', 'formal'], '#1b1a1f', (c) => outer(F, 250, c, { loose: 4 }), { unlock: 6 });
  def('o_cardigan_cream', 'outer', 'Cardigan kem', ['sweet', 'cozy', 'casual'], '#f2e6cf', (c) => outer(F, 226, c, { collarless: 1, lapelY: 226, extra: [0, 1, 2, 3].map(i => `<circle cx="95" cy="${150 + i * 20}" r="1.6" fill="#b89f78"/>`).join('') }), { unlock: 1 });
  def('o_trench', 'outer', 'Trench coat be', ['chic', 'vintage', 'winter'], '#c8ad83', (c) => outer(F, 350, c, { flare: .1, loose: 2, extra: G('M70,190L130,190L130,198L70,198Z', '#b29770') }), { unlock: 7 });
  def('o_leather', 'outer', 'Biker da', ['cool', 'street', 'dark'], '#1a181c', (c) => outer(F, 204, c, { lapelY: 150, extra: line('M104,150L106,204', '#9a9aa0', 1) }), { unlock: 6 });
  def('o_furcoat', 'outer', 'Măng tô lông', ['winter', 'elegant', 'luxe'], '#f4efe9', (c) => outer(F, 336, c, { loose: 6, flare: .08, collarless: 1, extra: MIR(`<path d="M90,106Q70,108 64,124Q74,136 90,150Q96,130 92,108Z" fill="#fff" stroke="#ddd5cc"/>`) }), { unlock: 10 });
  def('o_tweed', 'outer', 'Áo tweed hồng', ['elegant', 'chic', 'preppy'], 'tweed:#e9b9c4:#a8576c:#fff', (c) => outer(F, 206, c, { collarless: 1, lapelY: 206, trim: '#fff5f0' }), { unlock: 4 });

  // shoes (female)
  const shoeL = (c, kind) => {
    const s = shade(c, -35);
    if (kind === 'heel') return `<path d="M82,437L94,437L95,447Q93,458 88,462Q83,458 81,447Z" fill="${c}" stroke="${s}"/><path d="M84,439Q88,444 92,439" fill="none" stroke="${shade(c, 25)}" stroke-width=".8"/>`;
    if (kind === 'sneaker') return `<path d="M79,433L97,433Q100,446 99,453Q89,463 78,453Q77,446 79,433Z" fill="${c}" stroke="${s}"/><path d="M78,452Q89,460 99,452" fill="none" stroke="#d9d4cf" stroke-width="3"/><path d="M83,440L94,440M84,445L93,445" stroke="#bbb" stroke-width=".8"/>`;
    if (kind === 'flat') return `<path d="M81,438L96,438Q97,450 95,455Q88,462 81,455Q79,448 81,438Z" fill="${c}" stroke="${s}"/>`;
    return '';
  };
  const socksL = (y0, c) => legBand(F, y0, 440, -0.8, c);
  def('s_loafer', 'shoes', 'Loafer + tất cao', ['school', 'preppy'], '#1c1a1e', (c) => MIR(socksL(350, '#fbfbf9') + shoeL(c, 'flat') + line('M83,444L94,444', '#888', .8)), { unlock: 2 });
  def('s_mary', 'shoes', 'Mary Jane đỏ mận', ['cute', 'vintage', 'school', 'sweet'], '#6e1f33', (c) => MIR(socksL(420, '#ffffff') + shoeL(c, 'flat') + line('M81,442L96,442', shade(c, -30), 1.6)), { unlock: 0 });
  def('s_heels_nude', 'shoes', 'Cao gót nude', ['elegant', 'formal', 'chic'], '#dcb59a', (c) => MIR(shoeL(c, 'heel')), { unlock: 0 });
  def('s_heels_black', 'shoes', 'Stiletto đen', ['sexy', 'party', 'cool', 'formal', 'dark'], '#141216', (c) => MIR(shoeL(c, 'heel') + line('M82,432L94,432', c, 1.4)), { unlock: 3 });
  def('s_glass', 'shoes', 'Giày pha lê', ['formal', 'bridal', 'party', 'luxe', 'costume'], '#d7ecf7', (c) => MIR(shoeL(c, 'heel') + '<circle cx="88" cy="446" r="1" fill="#fff"/>'), { unlock: 0 });
  def('s_sneaker', 'shoes', 'Sneaker trắng', ['casual', 'sporty', 'street'], '#fbfbfb', (c) => MIR(shoeL(c, 'sneaker')), { unlock: 1 });
  def('s_boots', 'shoes', 'Boots cao cổ', ['cool', 'winter', 'chic', 'dark'], '#1b191d', (c) => MIR(legBand(F, 352, 440, -1.8, c) + shoeL(c, 'heel')), { unlock: 6 });
  def('s_ankle', 'shoes', 'Boots cổ ngắn nâu', ['vintage', 'casual', 'winter'], '#6b4a33', (c) => MIR(legBand(F, 412, 440, -1.6, c) + shoeL(c, 'flat')), { unlock: 4 });
  def('s_sandal', 'shoes', 'Sandal dây', ['summer', 'casual'], '#c9a27a', (c) => MIR(line('M82,440L95,446M95,440L82,446M83,452L94,452', c, 1.8)), { unlock: 5 });
  def('s_ballet', 'shoes', 'Búp bê hồng', ['sweet', 'cute'], '#f2bfcb', (c) => MIR(shoeL(c, 'flat') + `<circle cx="88" cy="441" r="1.8" fill="${shade(c, -20)}"/>`), { unlock: 0 });

  // head accessories
  def('h_tiara', 'head', 'Vương miện nhỏ', ['formal', 'party', 'bridal', 'luxe', 'costume'], '#e7c873', (c) => `<path d="M80,22L86,12L92,20L100,6L108,20L114,12L120,22Q100,16 80,22Z" fill="${c}" stroke="${shade(c, -30)}"/><circle cx="100" cy="12" r="2" fill="#a8d8f0"/>`, { unlock: 0 });
  def('h_bow_pink', 'head', 'Nơ hồng', ['cute', 'sweet'], '#f19bb5', (c) => `<g transform="translate(122 26) rotate(18)"><path d="M0,0L-14,-9Q-17,0 -14,9Z M0,0L14,-9Q17,0 14,9Z" fill="${c}" stroke="${shade(c, -30)}"/><circle r="3.4" fill="${shade(c, -15)}"/><path d="M-2,2L-6,16M2,2L6,16" stroke="${c}" stroke-width="3"/></g>`, { unlock: 0 });
  def('h_bow_black', 'head', 'Nơ đen to', ['cool', 'cute', 'school', 'dark'], '#1b1a1f', (c) => `<g transform="translate(100 12)"><path d="M0,0L-20,-10Q-23,2 -19,11Z M0,0L20,-10Q23,2 19,11Z" fill="${c}" stroke="#000"/><circle r="4" fill="${shade(c, 15)}"/></g>`, { unlock: 2 });
  def('h_headband', 'head', 'Bờm ngọc trai', ['elegant', 'preppy'], '#f2ece2', (c) => `<path d="M70,44Q72,14 100,12Q128,14 130,44" fill="none" stroke="#2b2730" stroke-width="5"/>` + [0, 1, 2, 3, 4, 5, 6].map(i => { const a = Math.PI * (0.15 + i * 0.117); return `<circle cx="${100 - Math.cos(a) * 30}" cy="${44 - Math.sin(a) * 31}" r="2.6" fill="${c}"/>`; }).join(''), { unlock: 0 });
  def('h_beret', 'head', 'Beret đỏ', ['vintage', 'chic', 'winter'], '#8e1f2f', (c) => `<path d="M66,30Q70,6 104,6Q138,8 136,28Q104,38 66,30Z" fill="${c}" stroke="${shade(c, -30)}"/><circle cx="104" cy="6" r="2" fill="${c}"/>`, { unlock: 4 });
  def('h_sunhat', 'head', 'Mũ cói rộng vành', ['summer', 'vintage'], '#e8d3a6', (c) => `<ellipse cx="100" cy="28" rx="56" ry="11" fill="${c}" stroke="${shade(c, -25)}"/><path d="M74,26Q76,2 100,2Q124,2 126,26Z" fill="${c}" stroke="${shade(c, -25)}"/><path d="M75,22Q100,28 125,22" stroke="#2b2b2b" stroke-width="3" fill="none"/>`, { unlock: 5 });
  def('h_ribbon_white', 'head', 'Ruy băng trắng', ['sweet', 'school'], '#fffaf5', (c) => `<g transform="translate(78 30) rotate(-20)"><path d="M0,0L-9,-6Q-11,0 -9,6Z M0,0L9,-6Q11,0 9,6Z" fill="${c}" stroke="#cfc6bb"/><circle r="2.4" fill="${c}" stroke="#cfc6bb"/></g>`, { unlock: 2 });
  def('h_butterfly', 'head', 'Kẹp tóc hình bướm', ['sweet', 'cute', 'vintage'], '#9fc4ea', (c) => `<g transform="translate(124 38) rotate(14)"><path d="M0,0C-6,-12 -16,-10 -14,-2C-13,4 -6,4 0,0Z M0,0C6,-12 16,-10 14,-2C13,4 6,4 0,0Z" fill="${c}" stroke="${shade(c, -35)}"/><path d="M0,0C-4,6 -10,10 -8,4Z M0,0C4,6 10,10 8,4Z" fill="${shade(c, 20)}" stroke="${shade(c, -35)}"/><path d="M0,-4L0,6" stroke="#4b3a2a" stroke-width="1.6"/><circle cx="-8" cy="-4" r="1.2" fill="#fff"/><circle cx="8" cy="-4" r="1.2" fill="#fff"/></g>`, { unlock: 7 });
  def('h_glasses', 'head', 'Kính gọng tròn', ['vintage', 'casual'], '#3b2f2a', (c) => `<g fill="none" stroke="${c}" stroke-width="1.6"><circle cx="87" cy="67" r="9"/><circle cx="113" cy="67" r="9"/><path d="M96,66Q100,63 104,66"/></g>`, { hidden: 1 });

  // neck
  def('n_tie_school', 'neck', 'Cà vạt sọc', ['school', 'preppy'], 'stripe:#26304f:#8f1d2c', (c) => G('M96,112L104,112L102,120L98,120Z', c) + G('M98,120L102,120L106,166L100,173L94,166Z', c), { unlock: 2 });
  def('n_ribbon_red', 'neck', 'Nơ cổ đỏ', ['school', 'cute'], '#a8203a', (c) => `<g transform="translate(100 116)"><path d="M0,0L-12,-7Q-14,0 -12,7Z M0,0L12,-7Q14,0 12,7Z" fill="${c}" stroke="${shade(c, -30)}"/><path d="M-2,3L-7,20M2,3L7,20" stroke="${c}" stroke-width="3.4"/><circle r="3" fill="${shade(c, -10)}"/></g>`, { unlock: 2 });
  def('n_pearls', 'neck', 'Chuỗi ngọc trai', ['elegant', 'vintage', 'luxe'], '#f6f1e7', (c) => Array.from({ length: 15 }, (_, i) => { const a = Math.PI * (0.12 + i * 0.054); return `<circle cx="${100 - Math.cos(a) * 15}" cy="${108 + Math.sin(a) * 13}" r="1.9" fill="${c}" stroke="#cbbfae" stroke-width=".4"/>`; }).join(''), { unlock: 0 });
  def('n_choker', 'neck', 'Choker nhung', ['cool', 'party', 'dark', 'sexy'], '#141216', (c) => `<path d="M92,100Q100,104 108,100L108,105Q100,109 92,105Z" fill="${c}"/><circle cx="100" cy="108" r="1.8" fill="#d9d9e0"/>`, { unlock: 3 });
  def('n_pendant', 'neck', 'Dây chuyền Diệp Phong tặng', ['chic', 'elegant'], '#e1c06b', (c) => `<path d="M90,108Q100,128 110,108" fill="none" stroke="${c}" stroke-width=".9"/><path d="M100,123l3,4l-3,4l-3,-4z" fill="#d84d6a" stroke="${c}" stroke-width=".7"/>`, { unlock: 1 });
  def('n_scarf', 'neck', 'Khăn len caro', ['winter', 'vintage', 'cozy'], 'plaid:#b85a3c:#3c2a2a:#e8cf8a', (c) => G('M82,104Q100,116 118,104L120,116Q100,128 80,116Z', c) + G('M106,116L116,118L114,170L104,168Z', c), { unlock: 7 });
  def('n_diamond', 'neck', 'Kim cương giọt lệ', ['formal', 'bridal', 'luxe'], '#e9f4fb', (c) => `<path d="M86,112Q100,130 114,112" fill="none" stroke="#e0e3ea" stroke-width="1.6" stroke-dasharray="1.6 1.2"/><path d="M100,126l4,6l-4,7l-4,-7z" fill="${c}" stroke="#9fb7c9" stroke-width=".7"/>`, { unlock: 9 });

  // bags
  def('g_handbag', 'bag', 'Túi xách cứng đen', ['chic', 'elegant', 'formal'], '#1d1a1f', (c) => `<path d="M136,260Q146,246 156,260" fill="none" stroke="${c}" stroke-width="2.4"/><rect x="132" y="258" width="28" height="22" rx="3" fill="${c}" stroke="#000"/><rect x="143" y="262" width="6" height="3" fill="#d9b85c"/>`, { unlock: 4 });
  def('g_chain', 'bag', 'Túi xích hồng', ['cute', 'sweet', 'party'], '#f2b6c6', (c) => `<path d="M126,118L76,212" stroke="#d9b85c" stroke-width="1.4" stroke-dasharray="2 1.4"/><rect x="62" y="208" width="26" height="18" rx="4" fill="${c}" stroke="${shade(c, -30)}"/><path d="M62,214L88,214" stroke="${shade(c, -20)}"/>`, { unlock: 0 });
  def('g_clutch', 'bag', 'Clutch bạc', ['party', 'formal', 'luxe'], 'sparkle:#cfd3dc:#ffffff', (c) => G('M136,250L162,250L162,266L136,266Z', c) + line('M136,256L162,256', '#9aa0aa', .8), { unlock: 0 });
  def('g_tote', 'bag', 'Tote canvas', ['casual', 'summer'], '#efe6d2', (c) => `<path d="M140,236Q148,220 156,236" fill="none" stroke="#8a6f4f" stroke-width="2"/>` + G('M134,236L162,236L166,282L130,282Z', c) + `<text x="148" y="262" font-size="6" text-anchor="middle" fill="#8a6f4f" font-family="serif">L</text>`, { unlock: 1 });
  def('g_school', 'bag', 'Cặp da Thánh Lan', ['school', 'preppy'], '#6b4026', (c) => `<path d="M126,118L74,214" stroke="#4a2c1a" stroke-width="2.4"/>` + G('M56,206L90,206L90,236L56,236Z', c) + G('M56,206L90,206L88,220L58,220Z', shade(c, -10)) + '<rect x="71" y="218" width="4" height="4" fill="#d9b85c"/>', { unlock: 2 });

  // ---------- reference-style items ----------
  const bowShape = (c, x, y, s) => { const p = paint(c), st = shade(p.base, -30); return `<g transform="translate(${x} ${y}) scale(${s || 1})"><path d="M-2,2C-6,12 -9,22 -11,31L-5,30C-4,21 -2,11 0,3Z M2,2C6,12 9,22 11,31L5,30C4,21 2,11 0,3Z" fill="${p.fill}" stroke="${st}" stroke-width=".8"/><path d="M0,0C-8,-9 -21,-10 -21,-1C-21,7 -8,6 0,0Z M0,0C8,-9 21,-10 21,-1C21,7 8,6 0,0Z" fill="${p.fill}" stroke="${st}" stroke-width=".8"/><path d="M-6,-2Q-12,-4 -16,-1M6,-2Q12,-4 16,-1" stroke="${st}" stroke-width=".6" fill="none" opacity=".7"/><ellipse rx="3.6" ry="3.2" fill="${p.fill}" stroke="${st}" stroke-width=".8"/></g>`; };
  def('n_bow_navy', 'neck', 'Nơ cổ kẻ navy', ['school', 'preppy', 'cute'], 'tartan:#232a46:#4a5378:#e9e2cf', (c) => bowShape(c, 100, 118, .8), { unlock: 2 });
  def('t_blouse_bow', 'top', 'Sơ mi nơ lụa trắng', ['sweet', 'elegant', 'preppy', 'school'], '#fbfaf6', (c) => top(F, 'crew', 190, c, 246, collar(c) + bowShape('#f7f2e8', 100, 118, .9), { cuff: 1, loose: 1 }), { unlock: 0 });
  def('o_cardigan_blue', 'outer', 'Cardigan len xanh sương', ['sweet', 'cozy', 'casual', 'preppy'], 'knit:#adc4e6:#8aa6cf', (c) => outer(F, 204, c, { collarless: 1, lapelY: 204, loose: 6, extra: MIR(line('M76,200L96,200', '#8aa6cf', 3, 'opacity=".7"')) + [0, 1, 2, 3].map(i => `<circle cx="95" cy="${140 + i * 18}" r="1.8" fill="#f1ebdf" stroke="#9a8f80" stroke-width=".5"/>`).join('') }), { unlock: 0 });
  def('b_floral_pleat', 'bottom', 'Chân váy xếp ly hoa xanh', ['sweet', 'vintage', 'elegant', 'casual'], 'floral:#f4eee2:#a9bde0:#7f98c6', (c) => sk('pleat', 186, 374, 60, c, 14) + G('M81,184L119,184L119,193L81,193Z', '#ece4d4'), { unlock: 0 });
  def('s_loafer_cream', 'shoes', 'Loafer kem + tất trắng', ['sweet', 'preppy', 'casual', 'vintage'], '#efe6d6', (c) => MIR(socksL(408, '#fbfbf9') + shoeL(c, 'flat') + line('M83,443L93,443', '#c9a24a', 1.4) + '<ellipse cx="86" cy="448" rx="2" ry="1" fill="#fff" opacity=".7"/>'), { unlock: 0 });
  def('s_loafer_navy', 'shoes', 'Loafer nâu + tất navy cao', ['school', 'preppy'], '#3a2218', (c) => MIR(socksL(344, '#262c47') + shoeL(c, 'flat') + line('M83,443L94,443', '#1c0f0a', 1) + '<ellipse cx="86" cy="448" rx="2.2" ry="1.1" fill="#fff" opacity=".45"/>'), { unlock: 2 });
  def('t_tee_white', 'top', 'Áo thun trắng', ['casual', 'street', 'summer'], '#fbfbf8', (c) => top(F, 'crew', 194, c, 158), { unlock: 1 });
  def('b_jeans_light', 'bottom', 'Jeans ống suông xanh nhạt', ['casual', 'street'], 'denim:#aec5e0:#8eaacd', (c) => G(pantsPath(F, 'wide', 188), c) + line('M84,192Q86,206 80,212M116,192Q114,206 120,212', '#7f9cc2', .8) + line('M88,250L84,440M112,250L116,440', '#94afd2', .7), { unlock: 1 });
  def('o_bomber_cream', 'outer', 'Bomber kem sọc tay', ['casual', 'street', 'sporty', 'cozy'], '#f1ebde', (c) => {
    let st = ''; for (let y = 128; y <= 236; y += 12) st += (y === 128 ? 'M' : 'L') + P(lerpK(F.armO, y) - 6, y);
    let st2 = ''; for (let y = 128; y <= 236; y += 12) st2 += (y === 128 ? 'M' : 'L') + P(lerpK(F.armO, y) - 3, y);
    return outer(F, 214, c, { collarless: 1, lapelY: 214, loose: 6, extra: MIR(line(st, '#2b3150', 1.8) + line(st2, '#2b3150', 1.8) + G('M74,208L96,208L96,216L74,216Z', '#e2dccd')) + line('M100,120L100,214', '#c9c0ad', .8) });
  }, { unlock: 1 });

  // ---------- male items ----------
  const mtop = (neck, hem, c, sl, extra, opt) => top(M, neck, hem, c, sl, extra, opt);
  const mcollar = (c) => MIR(`<path d="M99.5,114L90,106L82,120L96,126Z" fill="${c}" stroke="${shade(c, -25)}" stroke-width="1"/>`);
  def('m_shirt', 'top', 'Sơ mi nam', ['school'], '#fbfbf8', (c) => mtop('crew', 228, c, 252, mcollar(c) + buttons(114, 226, c), { cuff: 1 }), { body: 'm', hidden: 1 });
  def('m_turtle', 'top', 'Cổ lọ nam', ['chic'], '#26232a', (c) => mtop('high', 228, c, 252, '', { cuff: 1 }), { body: 'm', hidden: 1 });
  def('m_tee', 'top', 'Áo thun nam', ['casual'], '#f2efe8', (c) => mtop('crew', 230, c, 168, '', { loose: 2 }), { body: 'm', hidden: 1 });
  def('m_pants', 'bottom', 'Quần âu', ['school'], '#2a2f45', (c) => G(pantsPath(M, 'straight', 200), c) + line('M86,254L84,436M114,254L116,436', shade(c, -18), .7), { body: 'm', hidden: 1 });
  def('m_blazer', 'outer', 'Blazer nam', ['school'], '#232c4b', (c) => outer(M, 246, c, { extra: `<path d="M118,162l7,0l0,9l-3.5,3l-3.5,-3z" fill="#d9b85c"/>` }), { body: 'm', hidden: 1 });
  def('m_suit', 'outer', 'Vest nam', ['formal'], '#18171c', (c) => outer(M, 250, c, {}), { body: 'm', hidden: 1 });
  def('m_cardigan', 'outer', 'Cardigan nam', ['cozy'], '#8a6a4a', (c) => outer(M, 240, c, { collarless: 1, lapelY: 240, loose: 2 }), { body: 'm', hidden: 1 });
  def('m_coat', 'outer', 'Măng tô nam', ['winter'], '#3d3a40', (c) => outer(M, 360, c, { flare: .08, loose: 3 }), { body: 'm', hidden: 1 });
  def('m_tie', 'neck', 'Cà vạt nam', ['school'], 'stripe:#26304f:#8f1d2c', (c) => G('M96,113L104,113L102,121L98,121Z', c) + G('M98,121L102,121L106,180L100,188L94,180Z', c), { body: 'm', hidden: 1 });
  def('m_oxford', 'shoes', 'Giày tây', ['formal'], '#1f1a18', (c) => MIR(`<path d="M82,439L98,439Q100,452 98,458Q90,464 81,458Q80,449 82,439Z" fill="${c}" stroke="#000"/>`), { body: 'm', hidden: 1 });
  def('m_sneaker', 'shoes', 'Sneaker nam', ['casual'], '#f4f4f4', (c) => MIR(`<path d="M80,436L99,436Q102,450 100,456Q90,465 79,456Q78,448 80,436Z" fill="${c}" stroke="#999"/><path d="M79,455Q90,462 100,455" stroke="#ccc" stroke-width="3" fill="none"/>`), { body: 'm', hidden: 1 });
  def('m_robe', 'dress', 'Áo cà sa', ['monk'], '#d98a2b', (c) => G(sym([[100, 108], ['Q', 90, 110, 62, 121], ['Q', 50, 140, 56, 200], ['L', 62, 452], ['L', 100, 455]]), '#8a5a2b') + G('M100,110L138,121Q150,140 144,200L138,452L70,452Q66,330 74,240Q84,170 100,110Z', c) + line('M74,240Q104,200 138,150', shade(c, -25), 1.2) + line('M70,320Q106,280 140,250', shade(c, -25), 1.2), { body: 'm', hidden: 1 });

  // ---------- hair ----------
  const HAIR_F = {
    long: { name: 'Thẳng dài', back: 'M68,48C60,80 60,170 62,252Q100,264 138,252C140,170 140,80 132,48Z', front: 'curtain' },
    curls: { name: 'Xoăn bồng dài', back: 'M64,42C36,70 40,112 32,152C26,190 44,216 34,250C30,274 44,292 40,308Q72,322 100,316Q128,322 160,308C156,292 170,274 166,250C156,216 174,190 168,152C160,112 164,70 136,42Z', front: 'curtain', locks: 1 },
    wavy: { name: 'Xoăn sóng', back: 'M68,48C54,90 64,130 56,170C50,204 66,232 58,264Q100,280 142,264C134,232 150,204 144,170C136,130 146,90 132,48Z', front: 'curtain', waves: 1 },
    halfup: { name: 'Buộc nửa', back: 'M68,48C60,80 60,170 62,246Q100,258 138,246C140,170 140,80 132,48Z', front: 'side' },
    pony: { name: 'Đuôi ngựa cao', back: 'M106,20C144,6 160,40 150,92C146,130 152,170 136,214C132,172 128,132 125,102C122,70 116,42 106,28Z', front: 'slick' },
    bun: { name: 'Búi cao', back: '', front: 'slick', bun: 1 },
    bob: { name: 'Bob ngang vai', back: 'M66,50C58,74 58,100 63,118Q100,126 137,118C142,100 142,74 134,50Z', front: 'blunt' },
    twin: { name: 'Hai bím', back: '', front: 'blunt', twin: 1 },
    braid: { name: 'Tết lệch vai', back: 'M68,48C62,70 62,110 66,130L134,130C138,110 138,70 132,48Z', front: 'side', braid: 1 }
  };
  const HAIR_M = {
    short: { name: 'Ngắn', front: 'M67,68C62,26 84,8 102,10C126,10 138,30 133,68C131,56 128,50 125,46C112,52 96,50 86,42C80,48 74,56 72,68Z' },
    side: { name: 'Mái lệch', front: 'M66,70C60,26 84,8 104,10C126,10 140,30 134,70C132,58 128,50 124,46C112,58 92,60 74,58C72,62 70,66 69,72Z' },
    messy: { name: 'Rối', front: 'M66,68C60,26 82,6 102,8C128,8 140,28 134,68L130,54L126,60L120,46L112,56L104,44L96,56L88,46L80,58L74,50L70,62Z' },
    slick: { name: 'Vuốt ngược', front: 'M68,60C66,26 84,10 100,10C118,10 134,26 132,60C128,42 116,28 100,28C84,28 72,42 68,60Z' },
    bald: { name: 'Trọc', front: '' }
  };
  function hairFront(type, col) {
    const d = shade(col, -30), hi = shade(col, 22);
    let p = '';
    if (type === 'curtain') p = MIR(`<path d="M100,12C82,12 66,26 65,60L65,108C70,88 72,70 78,56C84,44 92,32 100,25Z" fill="${col}" stroke="${d}" stroke-width="1"/>`);
    else if (type === 'blunt') p = `<path d="M65,66C63,28 84,10 100,10C116,10 137,28 135,66L133,100C131,82 129,66 127,55L120,51L114,56L106,51L100,56L92,51L86,56L80,51L73,55C71,66 69,82 67,100Z" fill="${col}" stroke="${d}" stroke-width="1"/>`;
    else if (type === 'side') p = `<path d="M65,72C61,28 84,9 104,11C124,11 139,30 135,68L133,104C131,76 125,54 117,45C104,56 88,60 72,61C70,72 68,88 67,104Z" fill="${col}" stroke="${d}" stroke-width="1"/>`;
    else if (type === 'slick') p = `<path d="M67,64C65,28 84,12 100,12C116,12 135,28 133,64C130,46 118,32 100,32C82,32 70,46 67,64Z" fill="${col}" stroke="${d}" stroke-width="1"/>` + MIR(`<path d="M68,56Q66,74 70,86L72,60Z" fill="${col}"/>`);
    p += `<path d="M80,20Q96,12 114,16" fill="none" stroke="${hi}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
    return p;
  }
  function renderHair(B, h, layer) {
    const col = h.color, d = shade(col, -30);
    if (B === GEO.m) {
      const st = HAIR_M[h.style] || HAIR_M.short;
      if (layer === 'back') return h.style === 'bald' ? '' : `<path d="M67,56C64,82 70,98 74,104L126,104C130,98 136,82 133,56Z" fill="${d}"/>`;
      if (h.style === 'bald') return `<path d="M71,58C69,30 84,16 100,16C116,16 131,30 129,58" fill="none" stroke="${shade(col, -10)}" stroke-width=".8"/><ellipse cx="92" cy="26" rx="10" ry="4" fill="#fff" opacity=".35"/>`;
      return `<path d="${st.front}" fill="${col}" stroke="${d}" stroke-width="1"/><path d="M82,18Q98,12 116,16" fill="none" stroke="${shade(col, 22)}" stroke-width="3" stroke-linecap="round" opacity=".6"/>`;
    }
    const st = HAIR_F[h.style] || HAIR_F.long;
    if (layer === 'back') {
      let s = '';
      if (st.back) s += `<path d="${st.back}" fill="${col}" stroke="${d}" stroke-width="1"/><path d="${st.back}" fill="url(#${UID}hs)"/>` + (st.locks ? MIR(`<path d="M62,120C54,150 62,176 54,204C50,224 58,246 54,270M70,140C64,170 70,200 64,230" stroke="${d}" stroke-width=".9" fill="none" opacity=".8"/>`) : '');
      if (st.bun) s += `<circle cx="100" cy="10" r="15" fill="${col}" stroke="${d}"/><path d="M90,6Q100,0 110,8" stroke="${shade(col, 22)}" stroke-width="2" fill="none"/>`;
      if (st.twin) s += MIR(`<path d="M72,40C46,58 40,120 50,190C54,214 62,228 58,244C72,220 76,182 74,140C72,100 76,70 82,50Z" fill="${col}" stroke="${d}"/><circle cx="72" cy="46" r="4" fill="#d84d6a"/>`);
      return s;
    }
    let s = hairFront(st.front, col);
    if (st.braid) s += Array.from({ length: 9 }, (_, i) => `<ellipse cx="${72 + i * 0.6}" cy="${104 + i * 13}" rx="7" ry="8" fill="${col}" stroke="${d}"/>`).join('') + `<circle cx="77" cy="222" r="3" fill="#d84d6a"/>`;
    if (st.locks) {
      const lock = `<path d="M70,40C54,50 46,74 48,98C50,118 40,134 44,156C48,176 38,194 44,214C48,232 40,244 48,256C56,262 64,252 64,240C66,224 58,210 62,192C66,172 58,156 64,136C68,118 64,90 72,60Z" fill="${col}" stroke="${d}" stroke-width=".9"/>`
        + `<path d="M58,100C52,120 58,140 52,160C48,180 56,198 50,220M64,150C60,170 64,186 58,206" stroke="${d}" stroke-width=".9" fill="none" opacity=".75"/><path d="M62,62C54,84 58,100 54,118M56,170C52,186 56,196 52,210" stroke="${shade(col, 32)}" stroke-width="1.8" fill="none" opacity=".45"/>`;
      s = MIR(lock) + s;
    }
    if (st.waves) s += MIR(`<path d="M66,100Q62,112 68,122Q64,132 70,140" fill="none" stroke="${d}" stroke-width="1"/>`);
    return s;
  }

  // ---------- face ----------
  function faceF(expr, skin) {
    const ink = '#3a2226';
    let s = '';
    s += MIR(`<ellipse cx="82" cy="80" rx="7.5" ry="4" fill="#f2919f" opacity="${expr === 'bl' ? .6 : .3}"/>`);
    const browD = { ang: 'M80,53Q87,52 94.5,56', sad: 'M80,56Q87,52 94.5,52', sh: 'M80,51Q87,47 94.5,50', cry: 'M80,56Q87,52 94.5,52' }[expr] || 'M80,54.5Q87,51 94.5,53.5';
    s += MIR(`<path d="${browD}" stroke="#5a3a30" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".85"/>`);
    if (expr === 'h') s += MIR(line('M80,67Q87,62 95.5,66.5', ink, 1.9) + line('M80,67L78,65.6', ink, 1.2) + line('M95.5,66.5L97.4,65', ink, 1.2));
    else {
      const wide = expr === 'sh', low = expr === 'cold' || expr === 'smk' || expr === 'sad' || expr === 'cry';
      const top = wide ? 'M79,66.5Q87,57.5 96,65' : 'M79,67Q87,59 96,65.5';
      const eyeD = top + (wide ? 'Q88,75.5 79,66.5Z' : 'Q88,74 79,67Z');
      const cid = UID + 'ec';
      let e = `<path d="${eyeD}" fill="#fbf7f4"/><clipPath id="${cid}"><path d="${eyeD}"/></clipPath><g clip-path="url(#${cid})"><circle cx="87.6" cy="66.8" r="${wide ? 4.2 : 5.5}" fill="url(#${UID}iris)"/><circle cx="87.6" cy="66.8" r="${wide ? 1.6 : 2.4}" fill="#1a0f10"/><circle cx="85.8" cy="64.6" r="1.6" fill="#fff"/><circle cx="89.6" cy="69" r=".7" fill="#fff" opacity=".85"/>${low ? `<rect x="78" y="56" width="20" height="${expr === 'smk' || expr === 'cold' ? 8.6 : 7.4}" fill="${shade(skin, -6)}"/>` : ''}</g>`;
      e += `<path d="${low ? (expr === 'smk' || expr === 'cold' ? 'M79,66.6Q87,62.6 96,65.4' : 'M79,66.8Q87,61.4 96,65.6') : top}" stroke="${ink}" stroke-width="2.1" fill="none" stroke-linecap="round"/>`;
      e += line('M95.5,65.8L97.6,64.2', ink, 1.4) + line('M80,66.6L78.2,65.3', ink, 1);
      e += line(wide ? 'M80.5,62.4Q87,55.6 95,61.6' : 'M80.5,62.8Q87,56.8 95,62', shade(skin, -28), .8, 'opacity=".7"');
      e += line(wide ? 'M81.5,70.6Q88,76.2 94.5,68.8' : 'M82,70.6Q88,74.6 94.5,68.4', shade(skin, -30), .7, 'opacity=".6"');
      s += MIR(e);
    }
    s += `<path d="M101.2,73.5Q102.8,78.5 100.8,81" stroke="${shade(skin, -22)}" stroke-width=".9" fill="none" stroke-linecap="round"/><path d="M98.4,81.6Q100,82.6 101.8,81.6" stroke="${shade(skin, -30)}" stroke-width=".8" fill="none" stroke-linecap="round"/>`;
    const up = 'M95,87.6Q97.5,86.2 100,87.1Q102.5,86.2 105,87.6Q100,88.7 95,87.6Z', lo = 'M95.6,87.9Q100,91.8 104.4,87.9Q100,88.9 95.6,87.9Z';
    if (expr === 'h') s += `<path d="M93.5,86Q100,94.5 106.5,86Q100,87.6 93.5,86Z" fill="#8c2f3c"/><path d="M95.5,89.4Q100,92.6 104.5,89.4Q100,93.4 95.5,89.4Z" fill="#e98a96"/><path d="M95,86.6Q100,88.6 105,86.6L104.4,87.6Q100,89 95.6,87.6Z" fill="#fff"/>`;
    else if (expr === 'sh') s += `<ellipse cx="100" cy="89" rx="2.8" ry="3.6" fill="#7a2a35"/><path d="M97.2,87.6Q100,85.6 102.8,87.6" stroke="#c9606f" stroke-width="1" fill="none"/>`;
    else if (expr === 's' || expr === 'bl') s += `<path d="M94.2,86.6Q100,90.2 105.8,86.6Q100,92.6 94.2,86.6Z" fill="#c9606f"/><path d="M96.5,89.6Q100,91 103.5,89.6" stroke="#f0a2ad" stroke-width=".8" fill="none"/>`;
    else if (expr === 'smk') s += `<path d="M95,88Q101,88.6 106,85.4Q103,90.6 95.6,88.6Z" fill="#c9606f"/><path d="M95,88Q100,87.4 106,85.4" stroke="#a84858" stroke-width=".7" fill="none"/>`;
    else if (expr === 'sad' || expr === 'cry' || expr === 'ang') s += `<path d="M95.5,89.4Q100,86.8 104.5,89.4Q100,88.8 95.5,89.4Z" fill="#c9606f" stroke="#b05060" stroke-width=".6"/><path d="M96.6,89.8Q100,91.4 103.4,89.8" stroke="#de8290" stroke-width="1" fill="none"/>`;
    else s += `<path d="${up}" fill="#c9606f"/><path d="${lo}" fill="#de8290"/><path d="M98.4,89.4Q100,90 101.6,89.4" stroke="#fff" stroke-width=".6" opacity=".7" fill="none"/>`;
    if (expr === 'bl') s += MIR(line('M76,79L79,77M80,80L83,78', '#e0606f', .8));
    if (expr === 'cry') s += MIR(`<path d="M84,72Q82,84 84,94Q87,86 86,72Z" fill="#9fd3f2" opacity=".85"/>`);
    s += MIR(`<path d="M72.5,77v5" stroke="#d9b85c" stroke-width=".8"/><path d="M72.5,82l-1.8,3l1.8,3l1.8,-3z" fill="#e7c873"/><circle cx="72.5" cy="90.4" r="1.7" fill="#fbf3e6" stroke="#d9b85c" stroke-width=".5"/>`);
    return s;
  }
  function face(B, expr, eye, skin, female) {
    if (female) return faceF(expr, skin);
    const ink = '#2a1a1f', lip = female ? '#c55b6b' : '#a7675d';
    let s = '';
    const brows = {
      ang: 'M79,50L94,55', sad: 'M80,55L94,50', sh: 'M79,48Q87,44 95,48', cold: 'M79,52L95,52'
    };
    const bd = brows[expr] || (female ? 'M80,53Q87,49 94,52' : 'M79,53Q87,49 95,52');
    const browR = brows[expr] ? bd : bd;
    s += MIR(line(browR, shade('#3a2a26', 0), female ? 1.6 : 2.4));
    const closed = expr === 'h';
    if (closed) s += MIR(line('M80,67Q87,61 94,67', ink, 2));
    else {
      const ry = expr === 'sh' ? 6.2 : female ? 7.2 : 5.8, rx = expr === 'sh' ? 4.2 : female ? 5.6 : 4.8;
      const lid = expr === 'cold' || expr === 'smk' ? 1 : 0;
      let e = `<ellipse cx="87" cy="67" rx="${female ? 7.4 : 7}" ry="${female ? 6.2 : 4.8}" fill="#fff"/>`;
      e += `<ellipse cx="87" cy="67.5" rx="${rx}" ry="${ry}" fill="${eye}"/><ellipse cx="87" cy="68.5" rx="${rx * 0.5}" ry="${ry * 0.55}" fill="${shade(eye, -55)}"/>`;
      e += `<circle cx="84.8" cy="64.6" r="1.8" fill="#fff"/><circle cx="89" cy="70.6" r=".9" fill="#fff" opacity=".8"/>`;
      if (lid) e += `<path d="M79,61L95,61L95,65.5Q87,63 79,65.5Z" fill="${skin}"/>`;
      e += line(female ? 'M78.5,62.5Q87,57 95.5,62' : 'M79,63Q87,59 95,62.5', ink, female ? 2.6 : 2);
      if (female) e += line('M79,62.5L76.5,60.5', ink, 1.6);
      e += line('M81,73Q87,75 93,72.5', ink, .7, 'opacity=".6"');
      s += MIR(e);
    }
    s += line('M100,76L98.8,80L100.6,80.6', shade(skin, -22), 1);
    const mouths = {
      n: female ? 'M95.5,88Q100,89.6 104.5,88' : 'M95,88L105,88',
      s: 'M93.5,86.5Q100,92 106.5,86.5', sad: 'M95,90Q100,86.5 105,90', ang: 'M94.5,89.5Q100,86.8 105.5,89.5', cold: 'M95.5,88.4L104.5,88.4',
      smk: 'M95,89Q102,89.5 107,84.8', bl: 'M95,87.4Q100,90.4 105,87.4', cry: 'M94.5,90Q100,86 105.5,90'
    };
    if (expr === 'h') s += `<path d="M93,85.5Q100,95 107,85.5Z" fill="#8c2f3c"/><path d="M95,89Q100,92 105,89Q100,94 95,89Z" fill="#e98a96"/>`;
    else if (expr === 'sh') s += `<ellipse cx="100" cy="89" rx="3.2" ry="4.2" fill="#7a2a35"/>`;
    else s += line(mouths[expr] || mouths.n, lip, female ? 1.8 : 1.5);
    if (expr === 'bl' || expr === 'h' || female) s += MIR(`<ellipse cx="81" cy="79" rx="${expr === 'bl' ? 7 : 5}" ry="${expr === 'bl' ? 3.6 : 2.4}" fill="#f08a9a" opacity="${expr === 'bl' ? .55 : female ? .28 : .3}"/>`);
    if (expr === 'bl') s += MIR(line('M76,78L79,76M80,79L83,77', '#e0606f', .8));
    if (expr === 'cry') s += MIR(`<path d="M84,74Q82,86 84,96Q87,88 86,74Z" fill="#9fd3f2" opacity=".85"/>`);
    if (expr === 'ang') s += `<path d="M116,34l4,0l0,4M120,38l4,0" stroke="#d33" stroke-width="1.4" fill="none" opacity="0"/>`;
    return s;
  }

  // ---------- assemble ----------
  let seq = 0;
  function parseItem(spec) {
    if (!spec) return null;
    const [id, col] = spec.split('@');
    const it = ITEMS[id];
    if (!it) return null;
    return { it, col: col || it.col };
  }
  function render(o, opt) {
    opt = opt || {};
    const B = o.body === 'm' ? GEO.m : GEO.f, female = o.body !== 'm';
    UID = 'd' + (seq++) + '_';
    PATS = {};
    const skin = SKIN[o.skin] || o.skin || SKIN.light;
    const sd = shade(skin, -14);
    const out = o.outfit || {};
    const get = k => parseItem(out[k]);
    const draw = k => { const r = get(k); return r ? r.it.draw(r.col) : ''; };
    let s = '';
    if (opt.only) {
      const r = parseItem(opt.only);
      s = r ? r.it.draw(r.col) : '';
    } else {
      const hair = o.hair || { style: 'long', color: '#2b2024' };
      const HK = female ? .84 : .87, HT = `translate(100 100) scale(${HK}) translate(-100 -100)`;
      s += `<g transform="${HT}">` + renderHair(B, hair, 'back') + '</g>';
      // body
      s += MIR(`<path d="${legPath(B)}" fill="${skin}" stroke="${sd}" stroke-width=".8"/><path d="${legPath(B)}" fill="url(#${UID}sk)"/>` + line('M83,333Q88,337 93,333', sd, .8, 'opacity=".5"'));
      s += MIR(`<ellipse cx="${B.foot[0]}" cy="${B.foot[1]}" rx="7" ry="5" fill="${skin}" stroke="${sd}" stroke-width=".8"/>`);
      s += MIR(`<path d="${armPath(B)}" fill="${skin}" stroke="${sd}" stroke-width=".8"/>`);
      const torso = female ? sym([[100, 106], ['Q', 93, 106, 92, 111], ['Q', 78, 113, 67, 120], ['Q', 63, 129, 69, 143], ['Q', 77, 168, 82, 190], ['Q', 74, 206, 73, 226], ['L', 100, 248]])
        : sym([[100, 106], ['Q', 92, 106, 90, 111], ['Q', 72, 113, 60, 121], ['Q', 55, 131, 63, 146], ['Q', 74, 170, 80, 192], ['Q', 78, 210, 78, 228], ['L', 100, 248]]);
      s += `<path d="${torso}" fill="${skin}" stroke="${sd}" stroke-width=".8"/>`;
      s += `<path d="M92,88L92,112Q100,118 108,112L108,88Z" fill="${skin}"/><path d="M92,100Q100,108 108,100L108,104Q100,111 92,104Z" fill="${sd}" opacity=".6"/>`;
      // underwear base so nothing looks bare
      if (!get('dress') && !get('top')) s += female ? G(torsoPath(B, 'cami', 196), '#efe6ee') : '';
      if (!get('dress') && !get('bottom')) s += G(pantsPath(B, 'shorts', 196), female ? '#efe6ee' : '#c9c6cf');
      s += draw('shoes');
      s += draw('bottom');
      s += draw('dress');
      s += draw('top');
      s += draw('neck');
      s += draw('outer');
      // hands
      s += MIR(`<ellipse cx="${B.hand[0]}" cy="${B.hand[1]}" rx="${B.hand[2]}" ry="${B.hand[3]}" fill="${skin}" stroke="${sd}" stroke-width=".8"/>`);
      s += draw('bag');
      // head
      s += `<g transform="${HT}">`;
      s += MIR(`<ellipse cx="71" cy="70" rx="4" ry="7" fill="${skin}" stroke="${sd}" stroke-width=".8"/>`);
      s += `<path d="M72,58C72,86 86,100 100,100C114,100 128,86 128,58C128,34 116,22 100,22C84,22 72,34 72,58Z" fill="${skin}" stroke="${sd}" stroke-width=".8"/>`;
      s += face(B, o.expr || 'n', o.eye || '#5b3a2e', skin, female);
      s += renderHair(B, hair, 'front');
      s += draw('head');
      s += '</g>';
    }
    const defs = `<defs><linearGradient id="${UID}sh" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".2"/><stop offset=".35" stop-color="#fff" stop-opacity=".08"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".24"/></linearGradient><linearGradient id="${UID}hs" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient><linearGradient id="${UID}iris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(o.eye || '#5b3a2e', -60)}"/><stop offset=".55" stop-color="${o.eye || '#5b3a2e'}"/><stop offset="1" stop-color="${shade(o.eye || '#5b3a2e', 40)}"/></linearGradient><linearGradient id="${UID}sk" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".14"/><stop offset=".45" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>${Object.values(PATS).join('')}</defs>`;
    const vb = opt.viewBox || '0 0 200 480';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="xMidYMax meet" class="${opt.cls || ''}">${defs}${s}</svg>`;
  }
  const THUMB_VB = { top: '44 92 112 150', bottom: '40 180 120 280', dress: '20 90 160 380', outer: '30 92 140 270', shoes: '62 340 76 128', head: '50 -6 100 90', neck: '70 92 60 90', bag: '48 110 124 180' };

  window.Doll = { render, ITEMS, HAIR_F, HAIR_M, SKIN, THUMB_VB, shade };
})();
