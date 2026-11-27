/* VN engine + wardrobe */
(function () {
  const $ = s => document.querySelector(s);
  const D = window.Doll, SC = window.SCENES, ST = window.STORY;
  const SCRIPT = ST.SCRIPT, CHARS = ST.CHARS, LOOKS = ST.LOOKS;
  const LABELS = {};
  SCRIPT.forEach((c, i) => { if (c && c.label) LABELS[c.label] = i; });

  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };

  const HAIR_COLS = ['#1b1519', '#3a2420', '#6b3f2a', '#a8703f', '#d9b27a', '#8a3a3a', '#c9a3c9', '#e8b4c4', '#9fb4c8', '#efe6dc'];
  const SKINS = ['light', 'warm', 'tan', 'deep'];
  const EYES = ['#5b3a2e', '#2a1e1c', '#8a5a2b', '#3e6b5a', '#4d5f8a', '#7a3a5a', '#9a7a3a'];

  const S = {
    name: '', skin: 'light', eye: '#5b3a2e', hair: { style: 'curls', color: '#2a1d1c' },
    outfit: Object.assign({}, LOOKS[0].o), saved: null, unlocked: [], flags: {}, chapter: 0,
    ranks: {}, lastRank: 'B', ptr: 0, done: false
  };
  const scene = { bg: 'black', tint: '', weather: '', bgm: '', sprites: {} };
  let busy = false, typing = null, auto = false, skip = false, waitClick = null, logLines = [];

  // ---------- audio (music box) ----------
  const AU = { ctx: null, on: true, master: null, timer: null, step: 0, mood: '' };
  function audioInit() {
    if (AU.ctx) return;
    try { AU.ctx = new (window.AudioContext || window.webkitAudioContext)(); AU.master = AU.ctx.createGain(); AU.master.gain.value = .16; AU.master.connect(AU.ctx.destination); } catch (e) { AU.ctx = null; }
  }
  const NF = n => 440 * Math.pow(2, (n - 69) / 12);
  function note(m, t, dur, type, vol) {
    if (!AU.ctx) return;
    const o = AU.ctx.createOscillator(), g = AU.ctx.createGain();
    o.type = type || 'triangle'; o.frequency.value = NF(m);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || .5, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + dur + .05);
  }
  const MOODS = {
    sweet: { bpm: 92, prog: [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]], pat: [0, 2, 1, 3, 2, 1, 3, 2] },
    sad: { bpm: 66, prog: [[57, 60, 64, 69], [53, 57, 60, 65], [48, 52, 55, 60], [52, 55, 59, 64]], pat: [0, 1, 2, 3, 2, 1, 2, 1] },
    tense: { bpm: 110, prog: [[50, 53, 57, 62], [50, 53, 56, 62], [48, 51, 55, 60], [49, 52, 56, 61]], pat: [0, 0, 2, 0, 1, 0, 3, 0] },
    love: { bpm: 72, prog: [[53, 57, 60, 64], [55, 59, 62, 67], [57, 60, 64, 69], [52, 55, 60, 64]], pat: [0, 2, 3, 2, 1, 2, 3, 1] },
    gala: { bpm: 120, prog: [[62, 66, 69, 74], [59, 62, 66, 71], [55, 59, 62, 67], [57, 61, 64, 69]], pat: [0, 1, 2, 3, 2, 3, 1, 2] },
    comic: { bpm: 132, prog: [[60, 64, 67, 72], [65, 69, 72, 77], [67, 71, 74, 79], [60, 64, 67, 72]], pat: [0, 2, 0, 3, 1, 3, 2, 3] }
  };
  function bgm(m) {
    scene.bgm = m || '';
    if (AU.timer) { clearInterval(AU.timer); AU.timer = null; }
    if (!m || !AU.on || !AU.ctx || !MOODS[m]) return;
    const md = MOODS[m]; AU.step = 0;
    const stepDur = 60 / md.bpm / 2;
    let next = AU.ctx.currentTime + .1;
    AU.timer = setInterval(() => {
      if (!AU.ctx) return;
      while (next < AU.ctx.currentTime + .3) {
        const bar = Math.floor(AU.step / 8) % 4, st = AU.step % 8, ch = md.prog[bar];
        note(ch[md.pat[st]] + 12, next, stepDur * 3, 'triangle', .35);
        if (st === 0) { note(ch[0] - 12, next, stepDur * 7, 'sine', .45); }
        if (st === 4 && m !== 'tense') note(ch[2], next, stepDur * 3, 'sine', .18);
        next += stepDur; AU.step++;
      }
    }, 90);
  }
  function sfx(k) {
    if (!AU.ctx || !AU.on) return;
    const t = AU.ctx.currentTime;
    if (k === 'chime') { [79, 84, 88, 91].forEach((n, i) => note(n, t + i * .08, .6, 'sine', .4)); }
    else if (k === 'thud') { note(36, t, .5, 'sine', .9); note(31, t, .6, 'triangle', .5); }
    else if (k === 'heart') { note(40, t, .2, 'sine', .8); note(40, t + .22, .25, 'sine', .7); }
    else if (k === 'slap') {
      const len = AU.ctx.sampleRate * .15, buf = AU.ctx.createBuffer(1, len, AU.ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const src = AU.ctx.createBufferSource(), g = AU.ctx.createGain(); g.gain.value = .9; src.buffer = buf; src.connect(g); g.connect(AU.master); src.start(t);
    }
    else if (k === 'glass') { [96, 100, 103, 98, 105].forEach((n, i) => note(n, t + i * .03, .5, 'square', .12)); }
  }

  // ---------- helpers ----------
  const nm = s => String(s).replace(/\{n\}/g, S.name || 'Vy');
  function playerDoll(expr, extra) {
    return { body: 'f', skin: S.skin, eye: S.eye, hair: S.hair, outfit: S.outfit, expr: expr || 'n', ...(extra || {}) };
  }
  function charDoll(id, expr, oKey) {
    if (id === 'me') return playerDoll(expr);
    if (id === 'kme') return { body: 'f', skin: S.skin, eye: S.eye, hair: { style: 'twin', color: S.hair.color }, outfit: CHARS.kme.outfits.default, expr };
    const c = CHARS[id];
    const o = (c.outfits && (c.outfits[oKey] || c.outfits.default)) || {};
    return { body: c.body || 'f', skin: c.skin || 'light', eye: c.eye, hair: o._hair || c.hair, outfit: o, expr: expr || 'n' };
  }
  function isUnlocked(id) { const it = D.ITEMS[id]; return it && !it.hidden && (S.done || it.unlock <= S.chapter || S.unlocked.indexOf(id) >= 0); }
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); }

  // ---------- stage ----------
  function setBg(k, inst) {
    scene.bg = k;
    const a = $('#bg'), b = $('#bg2');
    if (inst) { a.innerHTML = SC[k] || SC.black; b.style.opacity = 0; return; }
    b.innerHTML = SC[k] || SC.black; b.style.opacity = 1;
    setTimeout(() => { a.innerHTML = b.innerHTML; b.style.opacity = 0; }, 900);
  }
  function setTint(t) { scene.tint = t || ''; const st = $('#stage'); ['night', 'dusk', 'rainy', 'sepia', 'dark'].forEach(c => st.classList.toggle(c, c === t)); }
  function weather(w) {
    scene.weather = w || '';
    const fx = $('#fx'); fx.innerHTML = '';
    const n = w === 'rain' ? 90 : w === 'petals' ? 34 : w === 'snow' ? 60 : w === 'sparkle' ? 40 : 0;
    for (let i = 0; i < n; i++) {
      const e = document.createElement('div');
      e.className = w === 'rain' ? 'drop' : w === 'petals' ? 'petal' : w === 'snow' ? 'snow' : 'spark';
      e.style.left = (Math.random() * 120) + '%';
      if (w === 'sparkle') e.style.top = (Math.random() * 90) + '%';
      e.style.animationDuration = (w === 'rain' ? .5 + Math.random() * .4 : 5 + Math.random() * 6) + 's';
      e.style.animationDelay = (-Math.random() * 8) + 's';
      fx.appendChild(e);
    }
  }
  const POS = { ll: 12, l: 24, cl: 40, c: 50, cr: 60, r: 76, rr: 88 };
  function spriteEl(id) { return document.querySelector(`.sprite[data-id="${id}"]`); }
  function drawSprite(id) {
    const sp = scene.sprites[id]; if (!sp) return;
    let el = spriteEl(id);
    if (!el) { el = document.createElement('div'); el.className = 'sprite'; el.dataset.id = id; $('#sprites').appendChild(el); }
    const d = charDoll(id, sp.expr, sp.o);
    el.innerHTML = D.render(d);
    el.classList.toggle('m', d.body === 'm');
    el.classList.toggle('kid', !!(CHARS[id] && CHARS[id].kid));
    el.classList.toggle('close', !!sp.close);
    el.style.left = POS[sp.at] + '%';
    el.style.zIndex = sp.close ? 5 : 1;
    return el;
  }
  function show(c) {
    const id = c.show, prev = scene.sprites[id];
    if (id !== 'me' && id !== 'kme' && !(CHARS[id] && CHARS[id].outfits)) return;
    scene.sprites[id] = { at: c.at || (prev && prev.at) || 'c', expr: c.expr || (prev && prev.expr) || 'n', o: c.o || (prev && prev.o) || 'default', close: !!c.close };
    const el = drawSprite(id);
    if (!prev && !skip) { const cls = c.from === 'r' ? 'enter-r' : c.from === 'l' ? 'enter-l' : 'enter-f'; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 800); }
  }
  function hide(id) {
    const ids = id === 'all' ? Object.keys(scene.sprites) : [].concat(id);
    ids.forEach(i => { delete scene.sprites[i]; const el = spriteEl(i); if (el) { el.classList.add('leave'); setTimeout(() => el.remove(), 500); } });
  }
  function setExpr(id, e) { if (scene.sprites[id] && e) { scene.sprites[id].expr = e; drawSprite(id); } }
  function speakerFocus(id) {
    document.querySelectorAll('.sprite').forEach(el => {
      const me = el.dataset.id === id;
      el.classList.toggle('dim', !!id && !me && Object.keys(scene.sprites).length > 1);
      if (me) { el.classList.remove('talk'); void el.offsetWidth; el.classList.add('talk'); }
    });
  }
  function fx(k) {
    const st = $('#stage');
    if (k === 'shake' || k === 'bigshake') { st.classList.remove('shake', 'bigshake'); void st.offsetWidth; st.classList.add(k); sfx('thud'); }
    else if (k === 'flash' || k === 'redflash') { const f = $('#flash'); f.classList.toggle('red', k === 'redflash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
    else if (k === 'zoom') st.classList.add('zoom');
    else if (k === 'unzoom') st.classList.remove('zoom');
    else if (k === 'hearts') { sfx('heart'); for (let i = 0; i < 12; i++) { const h = document.createElement('div'); h.className = 'heart'; h.textContent = '♥'; h.style.left = (30 + Math.random() * 40) + '%'; h.style.animationDelay = (i * .12) + 's'; $('#fx').appendChild(h); setTimeout(() => h.remove(), 4000); } }
    else if (k === 'crack') { const c = $('#crack'); c.classList.add('on'); sfx('glass'); setTimeout(() => c.classList.remove('on'), 1400); }
    else if (k === 'slap') { sfx('slap'); st.classList.remove('shake'); void st.offsetWidth; st.classList.add('shake'); const f = $('#flash'); f.classList.add('red'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
  }
  function anim(id, a) { const el = spriteEl(id); if (!el) return; el.classList.remove(a); void el.offsetWidth; el.classList.add(a); setTimeout(() => el.classList.remove(a), 1000); }

  // ---------- run loop ----------
  function run() {
    if (busy) return;
    while (S.ptr < SCRIPT.length) {
      const c = SCRIPT[S.ptr++];
      if (!c) continue;
      if (Array.isArray(c)) return say(c);
      if (exec(c)) return;
    }
  }
  function exec(c) {
    if (c.label) return false;
    if (c.bg !== undefined) { setBg(c.bg, skip); if (c.tint !== undefined) setTint(c.tint); }
    else if (c.tint !== undefined) setTint(c.tint);
    if (c.weather !== undefined) weather(c.weather);
    if (c.bgm !== undefined) bgm(c.bgm);
    if (c.show) show(c);
    if (c.hide) hide(c.hide);
    if (c.move) { Object.entries(c.move).forEach(([id, at]) => { if (scene.sprites[id]) { scene.sprites[id].at = at; drawSprite(id); } }); }
    if (c.expr) Object.entries(c.expr).forEach(([id, e]) => setExpr(id, e));
    if (c.closeup !== undefined) { Object.keys(scene.sprites).forEach(id => { scene.sprites[id].close = id === c.closeup; drawSprite(id); }); }
    if (c.fx) [].concat(c.fx).forEach(fx);
    if (c.anim) Object.entries(c.anim).forEach(([id, a]) => anim(id, a));
    if (c.set) Object.assign(S.flags, c.set);
    if (c.wear) { if (c.wear === 'restore') { if (S.saved) S.outfit = S.saved; S.saved = null; } else { if (!S.saved) S.saved = Object.assign({}, S.outfit); S.outfit = Object.assign({}, c.wear); } if (scene.sprites.me) drawSprite('me'); }
    if (c.give) { [].concat(c.give).forEach(id => { if (S.unlocked.indexOf(id) < 0) S.unlocked.push(id); }); sfx('chime'); toast(c.msg || 'Nhận được món đồ mới!'); }
    if (c.go) { S.ptr = LABELS[c.go]; return false; }
    if (c.if) { if (S.flags[c.if]) S.ptr = LABELS[c.to]; return false; }
    if (c.ifnot) { if (!S.flags[c.ifnot]) S.ptr = LABELS[c.to]; return false; }
    if (c.ifRank) { const good = S.lastRank === 'S' || S.lastRank === 'A'; if ((c.ifRank === 'good') === good) S.ptr = LABELS[c.to]; return false; }
    if (c.chapter !== undefined) { chapterCard(c); return true; }
    if (c.choice) { choice(c.choice); return true; }
    if (c.dress) { openWard(c.dress); return true; }
    if (c.big) { bigText(c.big); return true; }
    if (c.wait) { busy = true; setTimeout(() => { busy = false; run(); }, skip ? 30 : c.wait); return true; }
    if (c.end) { ending(); return true; }
    return false;
  }

  function say(c) {
    let [who, text] = c;
    let id = who, expr = null;
    if (who.indexOf('.') > 0) { [id, expr] = who.split('.'); }
    const box = $('#box'), nmEl = $('#name'), tx = $('#text');
    box.classList.remove('hidden');
    tx.className = '';
    if (id === 'me' && !scene.sprites.me) show({ show: 'me', at: 'l', expr: expr || 'n' });
    if (expr) setExpr(id, expr);
    let label = '';
    if (id === '') tx.classList.add('narr');
    else if (id === 'think') { label = nm('{n}'); tx.classList.add('think'); if (expr) setExpr('me', expr); }
    else if (id === 'me') label = nm('{n}');
    else label = nm((CHARS[id] && (S.flags['nm_' + id] || CHARS[id].name)) || id);
    nmEl.textContent = label;
    speakerFocus(id === 'think' ? 'me' : id);
    const full = nm(text);
    logLines.push([label, full]); if (logLines.length > 150) logLines.shift();
    typeText(full);
  }
  function typeText(full) {
    const tx = $('#text');
    clearInterval(typing);
    if (skip) { tx.textContent = full; typing = null; waitClick = () => run(); setTimeout(() => { if (skip && waitClick) next(); }, 40); return; }
    let i = 0; tx.textContent = '';
    typing = setInterval(() => {
      i += 1; tx.textContent = full.slice(0, i);
      if (i >= full.length) { clearInterval(typing); typing = null; if (auto) setTimeout(() => { if (auto && !typing && waitClick) next(); }, 1300 + full.length * 25); }
    }, 24);
    waitClick = () => run();
    tx.dataset.full = full;
  }
  function next() {
    if ($('#choices').classList.contains('on') || $('#ward').classList.contains('on') || $('#result').classList.contains('on')) return;
    if ($('#big').classList.contains('on')) { $('#big').classList.remove('on'); setTimeout(run, 300); return; }
    if ($('#card').classList.contains('on')) { $('#card').classList.remove('on'); setTimeout(run, 500); return; }
    if (typing) { clearInterval(typing); typing = null; $('#text').textContent = $('#text').dataset.full; return; }
    if (busy) return;
    const w = waitClick; waitClick = null; if (w) w();
  }
  function choice(list) {
    skip = false; $('#tSkip').classList.remove('on');
    const box = $('#choices'); box.innerHTML = '';
    list.forEach(([t, go, set]) => {
      const b = document.createElement('button'); b.textContent = nm(t);
      b.onclick = () => { box.classList.remove('on'); if (set) Object.assign(S.flags, set); if (go) S.ptr = LABELS[go]; logLines.push(['→', nm(t)]); run(); };
      box.appendChild(b);
    });
    box.classList.add('on');
  }
  function bigText(t) { const b = $('#big'); b.querySelector('span').textContent = nm(t); b.classList.add('on'); $('#box').classList.add('hidden'); }
  function chapterCard(c) {
    S.chapter = Math.max(S.chapter, c.chapter);
    $('#cardNum').textContent = c.chapter === 0 ? 'Mở đầu' : c.chapter >= 11 ? 'Vĩ thanh' : 'Chương ' + c.chapter;
    $('#cardTitle').textContent = nm(c.title);
    $('#cardSub').textContent = nm(c.sub || '');
    $('#chapterTag').textContent = (c.chapter === 0 ? 'Mở đầu' : c.chapter >= 11 ? 'Vĩ thanh' : 'Chương ' + c.chapter) + ' · ' + nm(c.title);
    $('#box').classList.add('hidden');
    hide('all');
    const newly = Object.values(D.ITEMS).filter(it => !it.hidden && it.unlock === c.chapter && c.chapter > 0).length;
    $('#card').classList.add('on');
    autosave();
    if (newly) setTimeout(() => { sfx('chime'); toast(`Tủ đồ mở khóa ${newly} món mới`); }, 900);
    if (skip) setTimeout(() => { if ($('#card').classList.contains('on')) next(); }, 400);
  }

  // ---------- wardrobe ----------
  const CATS = [
    ['looks', 'Bộ phối sẵn'], ['hair', 'Tóc'], ['top', 'Áo'], ['bottom', 'Quần · Váy'], ['dress', 'Đầm'],
    ['outer', 'Áo khoác'], ['shoes', 'Giày'], ['head', 'Phụ kiện tóc'], ['neck', 'Cổ'], ['bag', 'Túi']
  ];
  const TAGVN = { party: 'tiệc', elegant: 'thanh lịch', sweet: 'ngọt ngào', luxe: 'xa xỉ', school: 'học đường', preppy: 'preppy', formal: 'trang trọng', dark: 'u tối', chic: 'sang chảnh', casual: 'thường ngày', summer: 'mùa hè', cool: 'ngầu', cozy: 'ấm áp', winter: 'mùa đông', costume: 'hóa trang', bridal: 'cô dâu', vintage: 'cổ điển', street: 'đường phố', sporty: 'năng động', sexy: 'quyến rũ', cute: 'dễ thương' };
  let W = { tab: 'looks', ch: null, temp: null };
  function wardDoll() { $('#wardDoll').innerHTML = D.render({ body: 'f', skin: S.skin, eye: S.eye, hair: S.hair, outfit: W.temp, expr: W.ch ? 's' : 'smk' }); updateTags(); }
  function openWard(ch) {
    W.ch = ch || null; W.temp = Object.assign({}, S.outfit); W.tab = ch ? 'looks' : W.tab;
    skip = false; $('#tSkip').classList.remove('on');
    const br = $('#brief');
    if (ch) br.innerHTML = `<div class="k">Thử thách phối đồ</div><h3></h3><p></p><div class="tags" id="wTags"></div>`;
    else br.innerHTML = `<div class="k">Tủ đồ</div><h3>Phòng thay đồ riêng</h3><p></p><div class="tags" id="wTags"></div>`;
    if (ch) { br.querySelector('h3').textContent = nm(ch.title); br.querySelector('p').textContent = nm(ch.hint || ''); }
    else br.querySelector('p').textContent = `Đã mở ${Object.values(D.ITEMS).filter(i => !i.hidden && isUnlocked(i.id)).length}/${Object.values(D.ITEMS).filter(i => !i.hidden).length} món · ${LOOKS.filter(lookOpen).length}/${LOOKS.length} bộ phối.`;
    $('#wHint').textContent = ch ? 'Chọn đồ hợp chủ đề. Cần có đầm (hoặc áo + quần/váy) và giày.' : 'Đồ mày chọn sẽ mặc luôn trong truyện.';
    $('#wDone').textContent = ch ? 'Chốt bộ này' : 'Xong';
    $('#ward').classList.add('on');
    tabs(); grid(); wardDoll();
  }
  function updateTags() {
    const el = $('#wTags'); if (!el) return;
    if (!W.ch) { el.innerHTML = ''; return; }
    const worn = new Set(); Object.values(W.temp).forEach(sp => { const it = sp && D.ITEMS[sp.split('@')[0]]; if (it) it.tags.forEach(t => worn.add(t)); });
    el.innerHTML = Object.keys(W.ch.tags).map(t => `<span class="tag ${worn.has(t) ? 'hit' : ''}">${TAGVN[t] || t}${W.ch.tags[t] > 1 ? ' ×' + W.ch.tags[t] : ''}</span>`).join('');
  }
  function tabs() {
    $('#tabs').innerHTML = CATS.map(([k, v]) => `<button data-k="${k}" class="${W.tab === k ? 'sel' : ''}">${v}</button>`).join('');
    $('#tabs').querySelectorAll('button').forEach(b => b.onclick = () => { W.tab = b.dataset.k; tabs(); grid(); });
  }
  function lookOpen(L) { return Object.values(L.o).every(sp => isUnlocked(sp.split('@')[0])); }
  function grid() {
    const g = $('#grid'); g.innerHTML = ''; g.scrollTop = 0;
    if (W.tab === 'looks') {
      LOOKS.forEach(L => {
        const open = lookOpen(L);
        const b = document.createElement('button'); b.className = 'it look';
        b.innerHTML = `<div class="th">${D.render({ body: 'f', skin: S.skin, eye: S.eye, hair: S.hair, outfit: L.o, expr: 'n' }, { viewBox: '10 0 180 480' })}</div><div class="nm"></div>${open ? '' : '<div class="lk">Mở ở chương sau</div>'}`;
        b.querySelector('.nm').textContent = L.name;
        if (open) b.onclick = () => { W.temp = Object.assign({}, L.o); wardDoll(); };
        g.appendChild(b);
      });
      return;
    }
    if (W.tab === 'hair') {
      const row = document.createElement('div'); row.className = 'swatch-row'; row.innerHTML = '<span>Màu tóc</span>';
      HAIR_COLS.forEach(c => { const b = document.createElement('button'); b.style.background = c; b.className = S.hair.color === c ? 'sel' : ''; b.setAttribute('aria-label', 'màu ' + c); b.onclick = () => { S.hair = { ...S.hair, color: c }; grid(); wardDoll(); }; row.appendChild(b); });
      g.appendChild(row);
      Object.entries(D.HAIR_F).forEach(([k, h]) => {
        const b = document.createElement('button'); b.className = 'it' + (S.hair.style === k ? ' sel' : '');
        b.innerHTML = `<div class="th">${D.render({ body: 'f', skin: S.skin, eye: S.eye, hair: { style: k, color: S.hair.color }, outfit: {}, expr: 'n' }, { viewBox: '40 -10 120 280' })}</div><div class="nm"></div>`;
        b.querySelector('.nm').textContent = h.name;
        b.onclick = () => { S.hair = { ...S.hair, style: k }; grid(); wardDoll(); };
        g.appendChild(b);
      });
      return;
    }
    const optional = ['outer', 'head', 'neck', 'bag'].indexOf(W.tab) >= 0 || W.tab === 'dress' || W.tab === 'top' || W.tab === 'bottom';
    if (optional) {
      const b = document.createElement('button'); b.className = 'it none' + (!W.temp[W.tab] ? ' sel' : '');
      b.innerHTML = `<div class="th">✕</div><div class="nm">Không mặc</div>`;
      b.onclick = () => { delete W.temp[W.tab]; grid(); wardDoll(); };
      g.appendChild(b);
    }
    Object.values(D.ITEMS).filter(it => it.cat === W.tab && !it.hidden && it.body === 'f').forEach(it => {
      const open = isUnlocked(it.id);
      const b = document.createElement('button'); b.className = 'it' + (W.temp[W.tab] && W.temp[W.tab].split('@')[0] === it.id ? ' sel' : '');
      b.innerHTML = `<div class="th">${D.render({ body: 'f' }, { only: it.id, viewBox: D.THUMB_VB[it.cat] })}</div><div class="nm"></div>${open ? '' : `<div class="lk">Mở ở chương ${it.unlock}</div>`}`;
      b.querySelector('.nm').textContent = it.name;
      if (open) b.onclick = () => {
        W.temp[it.cat] = it.id;
        if (it.cat === 'dress') { delete W.temp.top; delete W.temp.bottom; }
        if (it.cat === 'top' || it.cat === 'bottom') delete W.temp.dress;
        grid(); wardDoll();
      };
      g.appendChild(b);
    });
  }
  function randomOutfit() {
    const pick = cat => { const l = Object.values(D.ITEMS).filter(i => i.cat === cat && i.body === 'f' && isUnlocked(i.id)); return l.length ? l[Math.floor(Math.random() * l.length)].id : null; };
    const o = {};
    if (Math.random() < .5 && pick('dress')) o.dress = pick('dress'); else { o.top = pick('top'); o.bottom = pick('bottom'); }
    o.shoes = pick('shoes');
    ['outer', 'head', 'neck', 'bag'].forEach(c => { if (Math.random() < .45) { const p = pick(c); if (p) o[c] = p; } });
    Object.keys(o).forEach(k => { if (!o[k]) delete o[k]; });
    W.temp = o; grid(); wardDoll();
  }
  function score(o, tags) {
    let sum = 0, maxw = 0; Object.values(tags).forEach(w => maxw += w);
    Object.values(o).forEach(sp => { const it = D.ITEMS[sp.split('@')[0]]; if (it) it.tags.forEach(t => { if (tags[t]) sum += tags[t]; }); });
    return Math.min(100, Math.round(sum / (maxw * 2.3) * 100));
  }
  function wardDone() {
    const o = W.temp;
    const ok = (o.dress || (o.top && o.bottom)) && o.shoes;
    if (W.ch && !ok) { toast('Thiếu đồ rồi: cần đầm hoặc áo + quần/váy, và giày.'); return; }
    S.outfit = Object.assign({}, o);
    $('#ward').classList.remove('on');
    if (scene.sprites.me) drawSprite('me');
    if (!W.ch) { if (!$('#game').classList.contains('on')) toTitle(); return; }
    const sc = score(o, W.ch.tags);
    const rank = sc >= 90 ? 'S' : sc >= 70 ? 'A' : sc >= 45 ? 'B' : 'C';
    S.lastRank = rank; S.ranks[W.ch.id || W.ch.title] = rank;
    $('#rRank').textContent = rank;
    $('#rStars').textContent = '★'.repeat({ S: 5, A: 4, B: 3, C: 1 }[rank]) + '☆'.repeat(5 - { S: 5, A: 4, B: 3, C: 1 }[rank]);
    $('#rScore').textContent = 'Độ hợp chủ đề: ' + sc + '/100';
    const cm = W.ch.cmt || {};
    $('#rCmt').textContent = nm(cm[rank] || ({ S: 'Hoàn hảo. Cả căn phòng sẽ phải quay đầu nhìn.', A: 'Rất ổn, có khí chất.', B: 'Tạm được, nhưng chưa đúng tinh thần lắm.', C: 'Ừm… mọi người sẽ bàn tán đấy.' })[rank]);
    $('#result').classList.add('on'); sfx('chime');
  }

  // ---------- save / load ----------
  function snapshot() { return { S: JSON.parse(JSON.stringify(S)), scene: JSON.parse(JSON.stringify(scene)), t: Date.now(), tag: $('#chapterTag').textContent }; }
  function autosave() { store.set('tkg_auto', snapshot()); }
  function restore(snap) {
    Object.assign(S, JSON.parse(JSON.stringify(snap.S)));
    // replay: back up to the line before so it shows again
    if (S.ptr > 0 && Array.isArray(SCRIPT[S.ptr - 1])) S.ptr -= 1;
    startGameScreen();
    setBg(snap.scene.bg, true); setTint(snap.scene.tint); weather(snap.scene.weather); bgm(snap.scene.bgm);
    $('#sprites').innerHTML = ''; scene.sprites = {};
    Object.entries(snap.scene.sprites || {}).forEach(([id, sp]) => { scene.sprites[id] = sp; drawSprite(id); });
    $('#chapterTag').textContent = snap.tag || '';
    busy = false; run();
  }
  function slots(mode) {
    $('#saveTitle').textContent = mode === 'save' ? 'Lưu trò chơi' : 'Tải trò chơi';
    const list = $('#slotList'); list.innerHTML = '';
    const keys = ['tkg_auto', 'tkg_s1', 'tkg_s2', 'tkg_s3'];
    keys.forEach((k, i) => {
      const d = store.get(k);
      const row = document.createElement('div'); row.className = 'slot';
      const meta = d ? `${d.tag || ''} · ${new Date(d.t).toLocaleString('vi-VN')}` : 'Trống';
      row.innerHTML = `<div><b></b><div class="meta"></div></div><div class="acts"></div>`;
      row.querySelector('b').textContent = i === 0 ? 'Tự động lưu' : 'Ô ' + i;
      row.querySelector('.meta').textContent = meta;
      const acts = row.querySelector('.acts');
      if (mode === 'save' && i > 0) { const b = document.createElement('button'); b.className = 'chip-btn'; b.textContent = 'Lưu vào đây'; b.onclick = () => { store.set(k, snapshot()) ? toast('Đã lưu') : toast('Trình duyệt không cho lưu'); slots('save'); }; acts.appendChild(b); }
      if (d) { const b = document.createElement('button'); b.className = 'chip-btn'; b.textContent = 'Tải'; b.onclick = () => { closeModals(); restore(d); }; acts.appendChild(b); }
      list.appendChild(row);
    });
    $('#mSave').classList.add('on');
  }
  function closeModals() { document.querySelectorAll('.modal').forEach(m => m.classList.remove('on')); }

  // ---------- screens ----------
  function screen(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }
  function toTitle() {
    screen('title'); bgm(AU.ctx ? 'sweet' : '');
    $('#titleDolls').innerHTML = [
      D.render({ ...charDoll('tich', 's', 'school') }),
      D.render(playerDoll('smk', { outfit: LOOKS[4].o })),
      D.render({ ...charDoll('phong', 'cold', 'suit') })
    ].map(s => `<div>${s}</div>`).join('');
    const sv = store.get('tkg_auto') || store.get('tkg_s1');
    $('#bLoad').disabled = !sv;
    const meta = store.get('tkg_meta'); if (meta && meta.done) S.done = true;
  }
  function startGameScreen() { screen('game'); $('#box').classList.remove('hidden'); }
  function createScreen() {
    screen('create');
    $('#nameInput').value = S.name || '';
    const upd = () => { $('#createDoll').innerHTML = D.render(playerDoll('s')); };
    $('#cHair').innerHTML = ''; Object.entries(D.HAIR_F).forEach(([k, h]) => { const b = document.createElement('button'); b.textContent = h.name; b.className = S.hair.style === k ? 'sel' : ''; b.onclick = () => { S.hair = { ...S.hair, style: k }; createScreen(); }; $('#cHair').appendChild(b); });
    const swatches = (el, arr, cur, fn, map) => { el.innerHTML = ''; arr.forEach(v => { const b = document.createElement('button'); b.style.background = map ? map[v] : v; b.className = cur === v ? 'sel' : ''; b.setAttribute('aria-label', v); b.onclick = () => { fn(v); createScreen(); }; el.appendChild(b); }); };
    swatches($('#cHairCol'), HAIR_COLS, S.hair.color, v => S.hair = { ...S.hair, color: v });
    swatches($('#cSkin'), SKINS, S.skin, v => S.skin = v, D.SKIN);
    swatches($('#cEye'), EYES, S.eye, v => S.eye = v);
    upd();
  }
  function newGame() {
    const name = $('#nameInput').value.trim().slice(0, 16) || 'Vy';
    Object.assign(S, { name, outfit: Object.assign({}, LOOKS[0].o), saved: null, unlocked: [], flags: {}, chapter: 0, ranks: {}, lastRank: 'B', ptr: 0 });
    scene.sprites = {}; $('#sprites').innerHTML = ''; logLines = [];
    startGameScreen(); setBg('black', true); setTint(''); weather('');
    run();
  }
  function ending() {
    S.done = true; store.set('tkg_meta', { done: true });
    autosave();
    $('#box').classList.add('hidden');
    $('#cardNum').textContent = 'Hoàn';
    $('#cardTitle').textContent = 'Hết';
    $('#cardSub').textContent = 'Toàn bộ tủ đồ đã mở. Vào "Tủ đồ tự do" ở màn hình chính để phối tiếp. Cảm ơn mày đã chơi.';
    const c = $('#card'); c.classList.add('on');
    c.onclick = () => { c.onclick = null; c.classList.remove('on'); toTitle(); };
  }

  // ---------- wiring ----------
  $('#bNew').onclick = () => { audioInit(); if (AU.ctx && AU.ctx.state === 'suspended') AU.ctx.resume(); createScreen(); };
  $('#bBack').onclick = toTitle;
  $('#bStart').onclick = () => { audioInit(); newGame(); };
  $('#nameInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); newGame(); } });
  $('#bLoad').onclick = () => { audioInit(); slots('load'); };
  $('#bWard').onclick = () => { audioInit(); openWard(null); };
  $('#box').onclick = next;
  $('#stage').onclick = () => { if ($('#box').classList.contains('hidden') && !$('#card').classList.contains('on') && hiddenUI) { hiddenUI = false; $('#box').classList.remove('hidden'); $('#bar').style.opacity = 1; } else next(); };
  $('#big').onclick = next;
  $('#card').addEventListener('click', () => { if (!$('#card').onclick) next(); });
  document.addEventListener('keydown', e => {
    if (!$('#game').classList.contains('on') || document.activeElement.tagName === 'INPUT') return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next(); }
  });
  $('#wDone').onclick = wardDone;
  $('#wRandom').onclick = randomOutfit;
  $('#rOk').onclick = () => { $('#result').classList.remove('on'); run(); };
  $('#tWard').onclick = e => { e.stopPropagation(); openWard(null); };
  $('#tAuto').onclick = e => { e.stopPropagation(); auto = !auto; e.target.classList.toggle('on', auto); if (auto && !typing && waitClick) next(); };
  $('#tSkip').onclick = e => { e.stopPropagation(); skip = !skip; e.target.classList.toggle('on', skip); if (skip) next(); };
  $('#tLog').onclick = e => { e.stopPropagation(); const l = $('#logList'); l.innerHTML = ''; logLines.slice(-80).forEach(([a, b]) => { const d = document.createElement('div'); d.className = 'log-line'; const bb = document.createElement('b'); bb.textContent = a; d.appendChild(bb); d.appendChild(document.createTextNode(b)); l.appendChild(d); }); $('#mLog').classList.add('on'); l.parentElement.scrollTop = 1e6; };
  $('#tSave').onclick = e => { e.stopPropagation(); slots('save'); };
  let hiddenUI = false;
  $('#tHide').onclick = e => { e.stopPropagation(); hiddenUI = true; $('#box').classList.add('hidden'); $('#bar').style.opacity = .25; };
  $('#tMusic').onclick = e => { e.stopPropagation(); audioInit(); AU.on = !AU.on; e.target.classList.toggle('on', !AU.on); e.target.textContent = AU.on ? '♪' : '♪ tắt'; if (AU.on) bgm(scene.bgm || 'sweet'); else { const m = scene.bgm; bgm(''); scene.bgm = m; } };
  $('#tMenu').onclick = e => { e.stopPropagation(); $('#mMenu').classList.add('on'); };
  $('#mmLoad').onclick = () => { closeModals(); slots('load'); };
  $('#mmTitle').onclick = () => { closeModals(); bgm(''); toTitle(); };
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = closeModals);
  document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m) closeModals(); }));

  window.__tkg = { S, scene, next, run, LABELS, SCRIPT, score };
  toTitle();
})();
