(function () {
  'use strict';
  var M = TL.match, N = M.N, T = M.T, HZ = 30, DT = 1000 / HZ;
  var cv = document.getElementById('c'), ctx = cv.getContext('2d');
  var $ = function (id) { return document.getElementById(id); };
  var W = innerWidth, H = innerHeight, DPR = Math.min(window.devicePixelRatio || 1, 2);
  var G = { gl: null, ptrs: {}, pinch: null, w: null, bots: null, diff: 'normal', sel: {}, mode: '', msg: '', msgT: 0, fx: [], acc: 0, last: 0, cam: { x: 32, y: 32, z: 1 }, keys: {}, drag: null, speed: 1, muted: false, started: false, seed: 1 };
  var COL = { me: '#4fd8ff', foe: '#ff5a5a' };

  // ---------- audio (procedural) ----------
  var AC = null, master = null, amb = null;
  function audio() {
    if (AC || G.muted) return;
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0.5; master.connect(AC.destination);
      var len = AC.sampleRate * 2, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0), s = 1;
      for (var i = 0; i < len; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; }
      var src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
      var f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; var gn = AC.createGain(); gn.gain.value = 0.08;
      src.connect(f); f.connect(gn); gn.connect(master); src.start(); amb = { f: f, g: gn }; musicStart();
    } catch (e) { AC = null; }
  }
  function tone(freq, dur, type, vol, slide, pan, when) {
    if (!AC || G.muted) return;
    var o = AC.createOscillator(), g = AC.createGain(), t = when || AC.currentTime;
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(vol || 0.15, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (pan !== undefined && AC.createStereoPanner) { var pn = AC.createStereoPanner(); pn.pan.value = Math.max(-1, Math.min(1, pan)); o.connect(g); g.connect(pn); pn.connect(master); } else { o.connect(g); g.connect(master); }
    o.start(t); o.stop(t + dur + 0.02);
  }
  // ---------- adaptive music: pad always, bass/arp/percussion layers fade in with combat intensity; scale follows the tide ----------
  var MUS = { on: false, bar: 0, beat: 0, next: 0, inten: 0, rs: 12345, stats: { pad: 0, bass: 0, arp: 0, perc: 0 } };
  var SC_LOW = [0, 2, 3, 5, 7, 9, 10], SC_HIGH = [0, 2, 4, 6, 7, 9, 11], PROG = [0, 5, 2, 6];
  function mrnd() { MUS.rs = (MUS.rs * 1103515245 + 12345) & 0x7fffffff; return MUS.rs / 0x7fffffff; }
  function hz(semi) { return 110 * Math.pow(2, semi / 12); }
  function musicTick() {
    if (!AC || G.muted || !G.w || !G.started) return;
    var low = M.isLow(G.w.tick), sc = low ? SC_LOW : SC_HIGH, root = low ? 2 : 9;
    var storm = G.w.stormStart > 0 && G.w.tick >= G.w.stormStart; var I = Math.max(MUS.inten, storm ? 0.6 : 0, G.w.over >= 0 ? 0 : 0);
    MUS.inten *= 0.955; G.mus = { inten: I, stats: MUS.stats };
    while (MUS.next < AC.currentTime + 0.25) {
      var t = MUS.next, deg = PROG[MUS.bar % 4], chord = [sc[deg % 7], sc[(deg + 2) % 7] + (deg + 2 >= 7 ? 12 : 0), sc[(deg + 4) % 7] + (deg + 4 >= 7 ? 12 : 0)];
      if (MUS.beat === 0) { chord.forEach(function (c) { tone(hz(root + c + 12), 3.8, 'triangle', 0.028, 1, -0.3 + mrnd() * 0.6, t); }); tone(hz(root + chord[0]), 3.9, 'sine', 0.05, 1, 0, t); MUS.stats.pad++; }
      if (I > 0.15 && MUS.beat % 4 === 0) { tone(hz(root + chord[0] - 12), 0.5, 'sine', 0.09 * Math.min(1, I + 0.3), 0.8, 0, t); MUS.stats.bass++; }
      if (I > 0.35 && MUS.beat % 1 === 0) { var nt = sc[(deg + Math.floor(mrnd() * 5) * 2) % 7] + (mrnd() < 0.4 ? 12 : 0); tone(hz(root + nt + 24), 0.22, 'triangle', 0.045 * Math.min(1, I), 0.9, (mrnd() - 0.5) * 0.8, t); MUS.stats.arp++; }
      if (I > 0.6 && MUS.beat % 2 === 0) { tone(60, 0.12, 'square', 0.07, 0.3, 0, t); MUS.stats.perc++; }
      MUS.next += 0.5; MUS.beat++; if (MUS.beat >= 8) { MUS.beat = 0; MUS.bar++; }
    }
  }
  function musicStart() { if (!AC || MUS.on) return; MUS.on = true; MUS.next = AC.currentTime + 0.1; setInterval(musicTick, 100); }
  var SFX = {
    click: function () { tone(660, 0.07, 'triangle', 0.12); },
    order: function () { tone(440, 0.09, 'square', 0.08, 1.5); },
    err: function () { tone(140, 0.18, 'sawtooth', 0.1, 0.7); },
    shot0: function (pn, vm) { tone(180, 0.08, 'square', 0.06 * vm, 0.6, pn); },
    shot1: function (pn, vm) { tone(320, 0.09, 'triangle', 0.06 * vm, 0.5, pn); },
    shot2: function (pn, vm) { tone(900, 0.05, 'sine', 0.05 * vm, 0.7, pn); },
    boom: function () { tone(90, 0.5, 'sawtooth', 0.2, 0.3); },
    spawn: function () { tone(520, 0.12, 'sine', 0.1, 1.6); },
    tide: function (up) { tone(up ? 300 : 500, 0.9, 'sine', 0.1, up ? 1.6 : 0.6); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { tone(f, 0.4, 'triangle', 0.15); }, i * 150); }); },
    lose: function () { [392, 330, 262, 196].forEach(function (f, i) { setTimeout(function () { tone(f, 0.5, 'sawtooth', 0.1); }, i * 200); }); }
  };

  // ---------- terrain pre-render ----------
  var terr = document.createElement('canvas'); terr.width = N * 16; terr.height = N * 16;
  function renderTerr() {
    var c = terr.getContext('2d'), r = 1; c.clearRect(0, 0, terr.width, terr.height);
    function rnd() { r = (r * 16807) % 2147483647; return r / 2147483647; }
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var t = M.terrain[y * N + x]; if (t === M.DEEP) continue;
      var v = (rnd() * 18) | 0;
      c.fillStyle = t === M.LAND ? 'rgb(' + (74 + v) + ',' + (132 + v) + ',' + (84 + v / 2) + ')' : 'rgb(' + (205 + v) + ',' + (186 + v) + ',' + (132 + v) + ')';
      c.fillRect(x * 16, y * 16, 16, 16);
      if (t === M.LAND && rnd() < 0.18) { c.fillStyle = 'rgba(30,70,40,.35)'; c.beginPath(); c.arc(x * 16 + 8, y * 16 + 8, 3 + rnd() * 3, 0, 7); c.fill(); }
    }
  }
  renderTerr();

  // ---------- helpers ----------
  function view() { var s = Math.min(W, H) / N * G.cam.z; return { s: s, ox: W / 2 - G.cam.x * s + (G.shx || 0), oy: H / 2 - G.cam.y * s + (G.shy || 0) }; }
  function toScr(mx, my) { var v = view(); return [v.ox + mx / T * v.s, v.oy + my / T * v.s]; }
  function toMap(sx, sy) { var v = view(); return [(sx - v.ox) / v.s * T, (sy - v.oy) / v.s * T]; }
  function say(t) { G.msg = t; G.msgT = 90; }
  function myUnits() { return G.w.units.filter(function (u) { return u.owner === 0; }); }
  function selIds() { return G.w.units.filter(function (u) { return u.owner === 0 && G.sel[u.id]; }).map(function (u) { return u.id; }); }
  function cmd(c) { c.src = 'player'; c.p = 0; TL.sim.enqueue(G.w, c); }

  // ---------- input ----------
  function pos(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  var MM = { x: 0, y: 0, s: 128 };
  function inMini(p) { return p[0] >= MM.x && p[0] <= MM.x + MM.s && p[1] >= MM.y && p[1] <= MM.y + MM.s; }
  function miniTo(p) { G.cam.x = (p[0] - MM.x) / MM.s * N; G.cam.y = (p[1] - MM.y) / MM.s * N; }
  function ptrCount() { return Object.keys(G.ptrs).length; }
  cv.addEventListener('pointerdown', function (e) {
    audio(); if (!G.started || G.w.over >= 0) return;
    var p = pos(e), m = toMap(p[0], p[1]); G.ptrs[e.pointerId] = { x: p[0], y: p[1], t: e.timeStamp };
    try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    if (inMini(p)) { G.mini = e.pointerId; miniTo(p); return; }
    if (e.pointerType === 'touch') {
      if (ptrCount() >= 2) { G.drag = null; var ks = Object.keys(G.ptrs), A = G.ptrs[ks[0]], B = G.ptrs[ks[1]]; G.pinch = { d: Math.hypot(A.x - B.x, A.y - B.y), z: G.cam.z, mx: (A.x + B.x) / 2, my: (A.y + B.y) / 2, cx: G.cam.x, cy: G.cam.y }; return; }
      G.tapStart = { x: p[0], y: p[1], t: e.timeStamp };
      if (G.mode === 'build') { G.mode = ''; claimAt(m); return; }
      if (G.mode === 'amove') { order(m, true); G.mode = ''; return; }
      G.drag = { x0: p[0], y0: p[1], x1: p[0], y1: p[1], touch: true }; return;
    }
    if (e.button === 2) { order(m, G.mode === 'amove'); G.mode = ''; return; }
    if (G.mode === 'build') { G.mode = ''; claimAt(m); return; }
    if (G.mode === 'amove') { order(m, true); G.mode = ''; return; }
    G.drag = { x0: p[0], y0: p[1], x1: p[0], y1: p[1] };
  });
  cv.addEventListener('pointermove', function (e) {
    var p = pos(e); G.mouse = p;
    if (G.ptrs[e.pointerId]) { G.ptrs[e.pointerId].x = p[0]; G.ptrs[e.pointerId].y = p[1]; }
    if (G.mini === e.pointerId) { miniTo(p); return; }
    if (G.pinch && ptrCount() >= 2) {
      var ks = Object.keys(G.ptrs), A = G.ptrs[ks[0]], B = G.ptrs[ks[1]], d = Math.hypot(A.x - B.x, A.y - B.y), pc = G.pinch;
      G.cam.z = Math.max(1, Math.min(3, pc.z * d / Math.max(1, pc.d)));
      var sc = Math.min(W, H) / N * G.cam.z; G.cam.x = pc.cx - ((A.x + B.x) / 2 - pc.mx) / sc; G.cam.y = pc.cy - ((A.y + B.y) / 2 - pc.my) / sc; return;
    }
    if (G.drag) { G.drag.x1 = p[0]; G.drag.y1 = p[1]; }
  });
  function endPtr(e) {
    var had = G.ptrs[e.pointerId]; delete G.ptrs[e.pointerId];
    if (G.mini === e.pointerId) { G.mini = null; return; }
    if (G.pinch) { if (ptrCount() < 2) G.pinch = null; G.drag = null; return; }
    if (!G.drag || !had) return; var d = G.drag; G.drag = null;
    var x0 = Math.min(d.x0, d.x1), x1 = Math.max(d.x0, d.x1), y0 = Math.min(d.y0, d.y1), y1 = Math.max(d.y0, d.y1);
    var click = (x1 - x0) < 8 && (y1 - y0) < 8, n = 0, touchTap = d.touch && click;
    var picked = {};
    myUnits().forEach(function (u) {
      var s = toScr(u.x, u.y), r = d.touch ? 22 : 14;
      var hit = click ? (Math.abs(s[0] - d.x0) < r && Math.abs(s[1] - d.y0) < r) : (s[0] >= x0 && s[0] <= x1 && s[1] >= y0 && s[1] <= y1);
      if (hit) { picked[u.id] = 1; n++; }
    });
    if (touchTap && !n) { // tap on empty ground with a selection = move order (attack-move via the A button)
      if (selIds().length) order(toMap(d.x0, d.y0), false); return;
    }
    if (!e.shiftKey && !(d.touch && click && n && G.sel[Object.keys(picked)[0]] === 1 && false)) G.sel = {};
    for (var id in picked) G.sel[id] = 1;
    if (n) SFX.click();
  }
  addEventListener('pointerup', endPtr);
  addEventListener('pointercancel', function (e) { delete G.ptrs[e.pointerId]; G.drag = null; G.pinch = null; G.mini = null; });
  cv.addEventListener('wheel', function (e) { e.preventDefault(); G.cam.z = Math.max(1, Math.min(3, G.cam.z * (e.deltaY < 0 ? 1.1 : 0.9))); }, { passive: false });
  addEventListener('keydown', function (e) {
    audio(); G.keys[e.key.toLowerCase()] = 1; var k = e.key.toLowerCase();
    if (!G.started) return;
    if (k === '1') trainKind('crab'); else if (k === '2') trainKind('skiff'); else if (k === '3') trainKind('kite'); else if (k === '4') trainKind('mortar'); else if (k === '5') trainKind('frigate');
    else if (k === 'r') { G.mode = 'build'; say('點選珍珠錨點（需要有我方單位在附近）'); }
    else if (k === 'a') { G.mode = 'amove'; say('點選攻擊移動的目標'); }
    else if (k === 's') { var ids = selIds(); if (ids.length) cmd({ type: 'stop', ids: ids }); }
    else if (k === 'escape') { G.mode = ''; G.sel = {}; }
    else if (k === 'm') { G.muted = !G.muted; say(G.muted ? '靜音' : '音效開啟'); }
    else if (k === 'f') { G.sel = {}; myUnits().forEach(function (u) { G.sel[u.id] = 1; }); }
    else if (k === ' ') { var l = M.LIGHT[0]; G.cam.x = l.tx; G.cam.y = l.ty; e.preventDefault(); }
  });
  addEventListener('keyup', function (e) { G.keys[e.key.toLowerCase()] = 0; });
  function order(m, attack) {
    var ids = selIds(); if (!ids.length) { SFX.err(); say('先選取單位（拖曳框選，或按 F 全選）'); return; }
    cmd({ type: attack ? 'amove' : 'move', ids: ids, x: Math.round(m[0]), y: Math.round(m[1]) }); SFX.order();
    G.fx.push({ t: 0, k: 'ping', x: m[0], y: m[1], c: attack ? '#ff9' : '#8f8' });
  }
  function claimAt(m) {
    var best = -1, bd = 1e18;
    M.ANCHORS.forEach(function (a, i) { var d = Math.pow(a.tx * T + 500 - m[0], 2) + Math.pow(a.ty * T + 500 - m[1], 2); if (d < bd) { bd = d; best = i; } });
    if (best < 0 || bd > 3500 * 3500) { SFX.err(); say('附近沒有錨點'); return; }
    var n = G.w.nodes[best];
    if (n.owner >= 0) { SFX.err(); say('錨點已被佔用'); return; }
    if (G.w.pearls[0] < M.RIG_COST) { SFX.err(); say('珍珠不足（需要 ' + M.RIG_COST + '）'); return; }
    var a = M.ANCHORS[best], ax = a.tx * T + 500, ay = a.ty * T + 500;
    var near = myUnits().some(function (u) { return Math.pow(u.x - ax, 2) + Math.pow(u.y - ay, 2) <= 3500 * 3500; });
    if (!near) { SFX.err(); say('需要有我方單位在錨點附近：先把單位移過去'); return; }
    cmd({ type: 'build', anchor: best }); SFX.click(); say('架設採珠機（只在退潮時採集）');
  }
  function trainKind(kind) {
    var k = M.KIND[kind];
    if (G.w.pearls[0] < k.cost) { SFX.err(); say('珍珠不足（需要 ' + k.cost + '）'); return; }
    if (G.w.queues[0].length >= 5) { SFX.err(); say('生產佇列已滿'); return; }
    cmd({ type: 'train', kind: kind }); SFX.click();
  }
  ['crab', 'skiff', 'kite', 'mortar', 'frigate'].forEach(function (k) { $('b-' + k).addEventListener('click', function () { audio(); trainKind(k); }); });
  $('b-rig').addEventListener('click', function () { audio(); G.mode = 'build'; say('點選珍珠錨點（需要有我方單位在附近）'); });
  $('b-amove').addEventListener('click', function () { audio(); G.mode = 'amove'; say('點選攻擊移動的目標'); });
  $('b-all').addEventListener('click', function () { audio(); G.sel = {}; myUnits().forEach(function (u) { G.sel[u.id] = 1; }); SFX.click(); });
  $('b-stop').addEventListener('click', function () { audio(); var ids = selIds(); if (ids.length) cmd({ type: 'stop', ids: ids }); SFX.click(); });
  $('b-home').addEventListener('click', function () { audio(); var l = M.LIGHT[0]; G.cam.x = l.tx; G.cam.y = l.ty; SFX.click(); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-map]'), function (b) { b.addEventListener('click', function () { G.mapSel = +b.getAttribute('data-map'); Array.prototype.forEach.call(document.querySelectorAll('[data-map]'), function (o) { o.classList.toggle('sel', o === b); }); SFX.click(); }); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-diff]'), function (b) {
    b.addEventListener('click', function () { audio(); start(b.getAttribute('data-diff')); });
  });
  $('again').addEventListener('click', function () { $('end').style.display = 'none'; $('start').style.display = 'flex'; G.started = false; });

  function start(diff, tut) {
    G.diff = diff === 'tutorial' ? 'easy' : diff; G.seed = (Date.now() % 100000) + 1; G.tut = diff === 'tutorial' ? { i: 0, t0: 0, skipped: false } : null;
    G.mapSel = G.tut ? 0 : (G.mapSel || 0);
    G.w = TL.sim.create(G.seed, { match: true, storm: G.tut ? 0 : undefined, map: G.mapSel }); M.use(G.w); renderTerr(); mmCache = null; if (G.gl && G.gl.setMap) G.gl.setMap(); G.bots = [TL.bot.make(1, G.diff, G.seed)];
    G.shx = G.shy = G.shake = 0; G.last0 = {};
    G.sel = {}; G.fx = []; G.acc = 0; G.last = 0; G.started = true; G.endShown = false; G.prevLow = M.isLow(0);
    G.cam = { x: M.LIGHT[0].tx, y: M.LIGHT[0].ty, z: 1.4 };
    if (!G.glTried) { G.glTried = true; if (!/[?&]r=2d/.test(location.search) && window.TLGL) { try { G.gl = TLGL.init($('g'), M); } catch (e) { G.gl = null; console.warn('webgl2 init failed, using canvas2d', e); } } }
    $('g').style.display = G.gl ? 'block' : 'none';
    $('start').style.display = 'none'; SFX.spawn(); say('目標：摧毀敵方燈塔。注意右上的潮汐倒數');
    G.prevCd = {}; G.prevHp = {};
  }

  // ---------- fx from sim deltas (cosmetic only; never feeds back) ----------
  function observe() {
    var w = G.w, byId = {};
    w.units.forEach(function (u) { byId[u.id] = u; });
    w.units.forEach(function (u) {
      var pc = G.prevCd[u.id];
      if (pc !== undefined && u.cd > pc) {
        var tg = u.tgt ? (byId[u.tgt] || w.buildings.filter(function (b) { return b.id === u.tgt; })[0]) : null;
        if (tg) { G.fx.push({ t: 0, k: 'shot', x: u.x, y: u.y, x2: tg.x, y2: tg.y, c: u.owner ? COL.foe : COL.me, u: u.owner, kd: u.k }); MUS.inten = Math.min(1, MUS.inten + 0.035); var sc2 = toScr(u.x, u.y), pn = Math.max(-1, Math.min(1, (sc2[0] - W / 2) / (W / 2))), vm = (sc2[0] < -50 || sc2[0] > W + 50 || sc2[1] < -50 || sc2[1] > H + 50) ? 0.25 : 1; if (u.owner === 0 || Math.random() < 0.3) SFX['shot' + u.k](pn, vm); }
      }
      G.prevCd[u.id] = u.cd;
      var ph = G.prevHp[u.id]; if (ph !== undefined && u.hp < ph) G.fx.push({ t: 0, k: 'hit', x: u.x, y: u.y });
      G.prevHp[u.id] = u.hp;
    });
    for (var id in G.prevHp) if (!byId[id] && !w.buildings.some(function (b) { return String(b.id) === id; })) { delete G.prevHp[id]; delete G.prevCd[id]; }
    w.buildings.forEach(function (b) { var ph = G.prevBHp ? G.prevBHp[b.id] : undefined; if (ph !== undefined && b.hp < ph) { G.shake = Math.max(G.shake || 0, b.type === 'light' ? 7 : 3); MUS.inten = Math.min(1, MUS.inten + (b.type === 'light' ? 0.2 : 0.08)); G.fx.push({ t: 0, k: 'hit', x: b.x + (Math.random() - .5) * 800, y: b.y + (Math.random() - .5) * 800 }); } (G.prevBHp = G.prevBHp || {})[b.id] = b.hp; });
    for (var id2 in G.last0) if (!byId[id2]) { var l0 = G.last0[id2]; G.fx.push({ t: 0, k: 'burst', x: l0[0], y: l0[1], u: l0[2] }); G.shake = Math.max(G.shake || 0, 2.5); delete G.last0[id2]; if (l0[2] === 0) SFX.boom(); }
    w.units.forEach(function (u) { G.last0[u.id] = [u.x, u.y, u.owner]; });
    var low = M.isLow(w.tick); if (low !== G.prevLow) { G.prevLow = low; SFX.tide(!low); say(low ? '退潮：淺灘露出，陸橋開通' : '漲潮：陸橋淹沒，地面單位被困'); }
  }

  // ---------- render ----------
  // Adaptive quality: if frames are slow, lower the WebGL render scale; if still slow, fall back to Canvas 2D.
  function adapt(ts) {
    if (!G.gl || !G.started) return;
    var a = G.ad || (G.ad = { last: ts, n: 0, sum: 0 }), d = ts - a.last; a.last = ts; if (d > 400) return;
    a.sum += d; a.n++;
    if (a.n >= 45) {
      var avg = a.sum / a.n; a.n = 0; a.sum = 0; G.fps = Math.round(1000 / avg);
      if (avg > 40) { if ((G.glScale || 1) > 0.5) G.glScale = Math.max(0.5, (G.glScale || 1) - 0.25); else if (avg > 70) { G.gl = null; $('g').style.display = 'none'; console.warn('too slow: falling back to canvas2d'); } }
    }
  }
  function frame(ts) {
    requestAnimationFrame(frame);
    if (W !== innerWidth || H !== innerHeight || cv.width !== Math.round(W * DPR)) { W = innerWidth; H = innerHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); }
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (!G.w) { ctx.fillStyle = '#06141c'; ctx.fillRect(0, 0, W, H); return; }
    adapt(ts);
    if (!G.last) G.last = ts; var dt = Math.min(ts - G.last, 250); G.last = ts;
    M.use(G.w);
    if (G.started) {
      G.acc += dt * G.speed;
      while (G.acc >= DT && G.w.over < 0) { if (!G.tut || G.tut.i >= TUT.length - 1) G.bots.forEach(function (b) { TL.bot.think(G.w, b); }); TL.sim.step(G.w); observe(); G.acc -= DT; }
      if (G.acc > DT) G.acc = 0;
    }
    var sp = 0.35 * dt / 16 * 1 / Math.max(1, G.cam.z); if (G.keys['arrowleft'] || G.keys['q']) G.cam.x -= sp; if (G.keys['arrowright'] || G.keys['d']) G.cam.x += sp; if (G.keys['arrowup'] || G.keys['w']) G.cam.y -= sp; if (G.keys['arrowdown'] || G.keys['x']) G.cam.y += sp;
    if (G.shake > 0.1) { G.shx = (Math.random() - .5) * 2 * G.shake; G.shy = (Math.random() - .5) * 2 * G.shake; G.shake *= 0.86; } else { G.shake = 0; G.shx = G.shy = 0; }
    draw(ts);
    if (G.w.over >= 0 && !G.endShown) { G.endShown = true; var won = G.w.winner === 0; won ? SFX.win() : SFX.lose(); SFX.boom(); $('end-t').textContent = won ? '勝利' : '敗北'; $('end-s').textContent = '對戰 ' + (G.w.over / 1800).toFixed(1) + ' 分鐘 · 難度 ' + G.diff; $('end').style.display = 'flex'; }
  }
  var ANG = {}, PREV = {};
  function glState(ts, L) {
    var w = G.w, v = view(), n = 0, us = w.units, buf = G.ubuf || (G.ubuf = new Float32Array(400 * 8)), i;
    for (i = 0; i < us.length && n < 400; i++) {
      var u = us[i], pv = PREV[u.id];
      if (pv && (pv[0] !== u.x || pv[1] !== u.y)) { var dx = u.x - pv[0], dy = u.y - pv[1]; if (dx * dx + dy * dy > 4) ANG[u.id] = Math.atan2(dy, dx); }
      PREV[u.id] = [u.x, u.y];
      var cl = M.KIND[M.KIND_BY_ID[u.k]].cls, ok = M.passable(cl, Math.min(N - 1, Math.max(0, (u.y / T) | 0)) * N + Math.min(N - 1, Math.max(0, (u.x / T) | 0)), M.isLow(w.tick));
      var o = n * 8; buf[o] = u.x / T; buf[o + 1] = u.y / T; buf[o + 2] = u.k; buf[o + 3] = u.owner; buf[o + 4] = u.hp / M.KIND[M.KIND_BY_ID[u.k]].hp; buf[o + 5] = ANG[u.id] || (u.owner ? 3.14 : 0); buf[o + 6] = ok ? 0 : 1; buf[o + 7] = (u.id * 2.399) % 6.283; n++;
    }
    w.buildings.forEach(function (b) {
      if (n >= 400) return; var o = n * 8, isL = b.type === 'light';
      buf[o] = b.x / T; buf[o + 1] = b.y / T; buf[o + 2] = isL ? 5 : 6; buf[o + 3] = b.owner; buf[o + 4] = 1; buf[o + 5] = 0;
      buf[o + 6] = isL ? 0 : ((w.tick < b.ready || !M.isLow(w.tick)) ? 1 : 0); buf[o + 7] = (b.id * 1.7) % 6.283; n++;
    });
    var bm = G.bbuf || (G.bbuf = new Float32Array(300 * 8)), m = 0;
    w.buildings.forEach(function (b) { if (b.type !== 'light' || m >= 296) return; var an = ts / 1000 * 0.9 + (b.owner ? 3.14 : 0), o2 = m * 8; bm[o2] = b.x / T; bm[o2 + 1] = b.y / T; bm[o2 + 2] = b.x / T + Math.cos(an) * 6.5; bm[o2 + 3] = b.y / T + Math.sin(an) * 6.5; bm[o2 + 4] = 0.22; bm[o2 + 5] = 0.2; bm[o2 + 6] = 0.1; bm[o2 + 7] = 7; m++; });
    for (i = 0; i < G.fx.length && m < 300; i++) {
      var f = G.fx[i], o2 = m * 8;
      if (f.k === 'shot') {
        var tt = f.t / 8, x0 = f.x / T, y0 = f.y / T, x1 = f.x2 / T, y1 = f.y2 / T, hd = Math.min(1, tt * 1.5 + 0.2), tl = Math.max(0, hd - 0.35);
        var cc = f.u ? [1, .35, .25] : [.3, .85, 1]; if (f.kd === 2) cc = f.u ? [1, .65, .3] : [.6, 1, .9]; var lf = 1 - tt * 0.6;
        bm[o2] = x0 + (x1 - x0) * tl; bm[o2 + 1] = y0 + (y1 - y0) * tl; bm[o2 + 2] = x0 + (x1 - x0) * hd; bm[o2 + 3] = y0 + (y1 - y0) * hd;
        bm[o2 + 4] = cc[0] * lf; bm[o2 + 5] = cc[1] * lf; bm[o2 + 6] = cc[2] * lf; bm[o2 + 7] = 0.8; m++;
        if (f.t < 3 && m < 300) { o2 = m * 8; bm[o2] = x0; bm[o2 + 1] = y0; bm[o2 + 2] = x0 + 0.01; bm[o2 + 3] = y0; var mf = 1 - f.t / 3; bm[o2 + 4] = cc[0] * mf; bm[o2 + 5] = cc[1] * mf; bm[o2 + 6] = cc[2] * mf; bm[o2 + 7] = 2.4; m++; }
      }
      else if (f.k === 'burst') { var l3 = 1 - f.t / 16, bx = f.x / T, by = f.y / T, cb = f.u ? [1, .4, .3] : [.4, .9, 1]; if (m < 300) { var og = m * 8; bm[og] = bx; bm[og + 1] = by; bm[og + 2] = bx + 0.01; bm[og + 3] = by; bm[og + 4] = cb[0] * l3 * 1.2; bm[og + 5] = cb[1] * l3 * 1.2; bm[og + 6] = cb[2] * l3 * 1.2; bm[og + 7] = 5 * l3 + 1; m++; }
        for (var q = 0; q < 8 && m < 300; q++) { var an = q / 8 * 6.283 + f.x * 0.001, r0 = 0.15 + (1 - l3) * 1.1, r1 = r0 + 0.35 * l3, o3 = m * 8; bm[o3] = bx + Math.cos(an) * r0; bm[o3 + 1] = by + Math.sin(an) * r0; bm[o3 + 2] = bx + Math.cos(an) * r1; bm[o3 + 3] = by + Math.sin(an) * r1; bm[o3 + 4] = cb[0] * l3; bm[o3 + 5] = cb[1] * l3; bm[o3 + 6] = cb[2] * l3; bm[o3 + 7] = 1.2; m++; } }
      else if (f.k === 'hit') { var l2 = 1 - f.t / 8, px = f.x / T, py = f.y / T; bm[o2] = px - 0.2; bm[o2 + 1] = py; bm[o2 + 2] = px + 0.2; bm[o2 + 3] = py; bm[o2 + 4] = l2; bm[o2 + 5] = l2 * .9; bm[o2 + 6] = l2 * .6; bm[o2 + 7] = 1 + (1 - l2) * 2; m++; }
    }
    return { W: W, H: H, dpr: DPR * (G.glScale || 1), cx: G.cam.x - (G.shx || 0) / v.s, cy: G.cam.y - (G.shy || 0) / v.s, sc: v.s, tide: L / 1000, time: ts / 1000, units: buf, n: n, beams: bm, m: m };
  }
  function draw(ts) {
    var w = G.w, v = view(), L = TL.tide.level(w.tick), low = M.isLow(w.tick), k = L / 1000, GLM = !!G.gl;
    if (GLM) { ctx.clearRect(0, 0, W, H); var t0 = performance.now(); G.gl.draw(glState(ts, L)); G.glMs = performance.now() - t0; }
    else {
    // deep water
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgb(' + (10 + k * 6 | 0) + ',' + (60 + k * 30 | 0) + ',' + (96 + k * 30 | 0) + ')'); g.addColorStop(1, 'rgb(' + (6 + k * 4 | 0) + ',' + (40 + k * 24 | 0) + ',' + (72 + k * 24 | 0) + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.07; ctx.strokeStyle = '#bff'; ctx.lineWidth = 1;
    for (var i = 0; i < 40; i++) { var yy = (i * 53 + ts * 0.02 * (1 + (i % 3))) % (H + 40) - 20; ctx.beginPath(); for (var x = 0; x <= W; x += 24) ctx.lineTo(x, yy + Math.sin(x * 0.02 + ts * 0.002 + i) * 4); ctx.stroke(); } ctx.restore();
    ctx.imageSmoothingEnabled = false; ctx.drawImage(terr, v.ox, v.oy, N * v.s, N * v.s);
    var a = 0.15 + k * 0.78; ctx.fillStyle = 'rgba(' + (24 + k * 10 | 0) + ',' + (92 + k * 30 | 0) + ',' + (130 + k * 20 | 0) + ',' + a.toFixed(3) + ')';
    for (var ty = 0; ty < N; ty++) for (var tx = 0; tx < N; tx++) if (M.terrain[ty * N + tx] === M.SHOAL) ctx.fillRect(v.ox + tx * v.s - 0.5, v.oy + ty * v.s - 0.5, v.s + 1, v.s + 1);
    }
    // anchors / nodes
    M.ANCHORS.forEach(function (an, i) {
      var s = toScr(an.tx * T + 500, an.ty * T + 500), n = w.nodes[i], r = v.s * 0.5;
      ctx.beginPath(); ctx.arc(s[0], s[1], r, 0, 7); ctx.fillStyle = n.left > 0 ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.2)'; ctx.fill();
      ctx.strokeStyle = n.owner < 0 ? '#fff' : (n.owner ? COL.foe : COL.me); ctx.lineWidth = 2; ctx.setLineDash(n.owner < 0 ? [4, 4] : []); ctx.stroke(); ctx.setLineDash([]);
      if (n.left > 0) { ctx.fillStyle = '#fff8'; ctx.beginPath(); ctx.arc(s[0], s[1], r * 0.25 + (n.left / 2400) * r * 0.35, 0, 7); ctx.fill(); }
    });
    // buildings
    w.buildings.forEach(function (b) {
      var s = toScr(b.x, b.y), c = b.owner ? COL.foe : COL.me;
      if (GLM) { if (b.type === 'light') bar(s[0], s[1] - v.s * 1.6, v.s * 1.6, b.hp / 2200, c); else if (b.hp < 300) bar(s[0], s[1] - v.s * 0.8, v.s * 0.9, b.hp / 300, c); return; }
      if (b.type === 'light') {
        var r = v.s * 1.1; ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(s[0] + 4, s[1] + 6, r * 0.8, r * 0.4, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#e8e4da'; ctx.beginPath(); ctx.moveTo(s[0] - r * 0.5, s[1] + r * 0.6); ctx.lineTo(s[0] - r * 0.28, s[1] - r); ctx.lineTo(s[0] + r * 0.28, s[1] - r); ctx.lineTo(s[0] + r * 0.5, s[1] + r * 0.6); ctx.fill();
        ctx.fillStyle = c; ctx.fillRect(s[0] - r * 0.4, s[1] - r * 0.2, r * 0.8, r * 0.28); ctx.fillStyle = '#fff6a0'; ctx.fillRect(s[0] - r * 0.22, s[1] - r * 1.22, r * 0.44, r * 0.26);
        var ang = ts * 0.002 * (b.owner ? -1 : 1); ctx.fillStyle = 'rgba(255,246,160,.18)'; ctx.beginPath(); ctx.moveTo(s[0], s[1] - r * 1.1); ctx.arc(s[0], s[1] - r * 1.1, r * 3, ang, ang + 0.5); ctx.fill();
        bar(s[0], s[1] - r * 1.5, r * 1.4, b.hp / 2200, c);
      } else {
        var rr = v.s * 0.38; ctx.fillStyle = '#2b3a48'; ctx.fillRect(s[0] - rr, s[1] - rr, rr * 2, rr * 2); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(s[0] - rr, s[1] - rr, rr * 2, rr * 2);
        if (w.tick < b.ready) { ctx.fillStyle = '#fff8'; ctx.fillRect(s[0] - rr, s[1] + rr + 2, rr * 2 * (1 - (b.ready - w.tick) / 90), 3); }
        else if (low) { ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(s[0], s[1] - rr - 4 - (ts * 0.02 % 8), 2, 0, 7); ctx.fill(); }
        if (b.hp < 300) bar(s[0], s[1] - rr - 6, rr * 2, b.hp / 300, c);
      }
    });
    // units (2D fallback draws bodies; GL mode draws them in the shader and the overlay only adds bars/selection)
    var order = w.units.slice().sort(function (p, q) { return (p.k === 2) - (q.k === 2) || p.y - q.y; });
    order.forEach(function (u) {
      var s = toScr(u.x, u.y), c = u.owner ? COL.foe : COL.me, r = v.s * 0.3, fly = u.k === 2 ? -v.s * 0.35 : 0;
      var tileOk = M.passable(M.KIND[M.KIND_BY_ID[u.k]].cls, Math.min(N - 1, Math.max(0, (u.y / T) | 0)) * N + Math.min(N - 1, Math.max(0, (u.x / T) | 0)), low);
      if (!GLM) {
        ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(s[0], s[1] + r * 0.6, r * 0.9, r * 0.4, 0, 0, 7); ctx.fill();
        ctx.save(); ctx.translate(s[0], s[1] + fly); if (!tileOk) ctx.globalAlpha = 0.6 + 0.2 * Math.sin(ts * 0.01);
        ctx.fillStyle = c; ctx.strokeStyle = '#0a1a24'; ctx.lineWidth = 1.5; ctx.beginPath();
        if (u.k === 0) { for (var j = 0; j < 6; j++) { var a2 = j / 6 * 6.283; ctx.lineTo(Math.cos(a2) * r * 1.1, Math.sin(a2) * r * 1.1); } }
        else if (u.k === 1) { ctx.moveTo(r * 1.3, 0); ctx.lineTo(-r, r * 0.8); ctx.lineTo(-r * 0.5, 0); ctx.lineTo(-r, -r * 0.8); }
        else { ctx.moveTo(0, -r * 1.2); ctx.lineTo(r * 0.9, 0); ctx.lineTo(0, r * 1.2); ctx.lineTo(-r * 0.9, 0); }
        ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      if (G.sel[u.id]) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(s[0], s[1] + fly, r * 1.6, 0, 7); ctx.stroke(); }
      var mx = M.KIND[M.KIND_BY_ID[u.k]].hp; if (u.hp < mx) bar(s[0], s[1] + fly - r * 1.6, r * 2.2, u.hp / mx, c);
    });
    // fx
    G.fx = G.fx.filter(function (f) { f.t++; return f.t < (f.k === 'ping' ? 24 : f.k === 'burst' ? 16 : 8); });
    G.fx.forEach(function (f) {
      var s = toScr(f.x, f.y);
      if (f.k === 'shot') { if (GLM) return; var s2 = toScr(f.x2, f.y2); ctx.strokeStyle = f.c; ctx.globalAlpha = 1 - f.t / 8; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s2[0], s2[1]); ctx.stroke(); ctx.globalAlpha = 1; }
      else if (f.k === 'burst') { if (GLM) return; ctx.strokeStyle = f.u ? COL.foe : COL.me; ctx.globalAlpha = 1 - f.t / 16; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s[0], s[1], 4 + f.t * 1.6, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
      else if (f.k === 'hit') { if (GLM) return; ctx.fillStyle = '#fff'; ctx.globalAlpha = 1 - f.t / 8; ctx.beginPath(); ctx.arc(s[0], s[1], 3 + f.t, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      else { ctx.strokeStyle = f.c; ctx.globalAlpha = 1 - f.t / 24; ctx.beginPath(); ctx.arc(s[0], s[1], 4 + f.t, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    });
    if (G.drag && !(G.drag.touch && Math.abs(G.drag.x1 - G.drag.x0) < 8 && Math.abs(G.drag.y1 - G.drag.y0) < 8)) { ctx.strokeStyle = '#fff'; ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1; var d = G.drag; ctx.fillRect(d.x0, d.y0, d.x1 - d.x0, d.y1 - d.y0); ctx.strokeRect(d.x0, d.y0, d.x1 - d.x0, d.y1 - d.y0); }
    if (!GLM) { var vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.9); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,10,20,.45)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H); }
    minimap(low, v);
    hud(L, low); tutorial();
    if (amb) { amb.f.frequency.value = 250 + L * 0.5; amb.g.gain.value = G.muted ? 0 : 0.05 + L / 1000 * 0.07; }
    if (G.msgT > 0) G.msgT--;
  }
  // minimap: terrain by current tide, units, lighthouses, camera rectangle; tap/drag to move the camera
  var mmCache = null;
  function minimap(low, v) {
    var w = G.w, s = Math.round(Math.min(150, Math.max(96, Math.min(W, H) * 0.26))); MM.s = s; MM.x = W - s - 8; MM.y = H < 500 || W < 700 ? 8 : H - s - 44; if (W < 700) MM.y = 8;
    if (!mmCache) { mmCache = document.createElement('canvas'); mmCache.width = N; mmCache.height = N; }
    var mc = mmCache.getContext('2d'), img = mc.createImageData(N, N), lv = TL.tide.level(w.tick) / 1000;
    for (var i = 0; i < N * N; i++) { var t = M.terrain[i], r, g, b; if (t === M.LAND) { r = 70; g = 130; b = 82; } else if (t === M.SHOAL) { var f = lv; r = 200 * (1 - f) + 40 * f; g = 182 * (1 - f) + 110 * f; b = 130 * (1 - f) + 150 * f; } else { r = 12; g = 50; b = 84; } img.data[i * 4] = r; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255; }
    mc.putImageData(img, 0, 0);
    ctx.save(); ctx.globalAlpha = 0.92; ctx.fillStyle = '#06141c'; ctx.fillRect(MM.x - 3, MM.y - 3, s + 6, s + 6); ctx.imageSmoothingEnabled = false; ctx.drawImage(mmCache, MM.x, MM.y, s, s); ctx.restore();
    var k = s / N;
    w.units.forEach(function (u) { ctx.fillStyle = u.owner ? COL.foe : COL.me; ctx.fillRect(MM.x + u.x / T * k - 1, MM.y + u.y / T * k - 1, 3, 3); });
    w.buildings.forEach(function (b) { if (b.type !== 'light') return; ctx.fillStyle = b.owner ? COL.foe : COL.me; ctx.fillRect(MM.x + b.x / T * k - 3, MM.y + b.y / T * k - 3, 6, 6); });
    var vw = W / v.s, vh = H / v.s; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(MM.x + (G.cam.x - vw / 2) * k, MM.y + (G.cam.y - vh / 2) * k, vw * k, vh * k);
    ctx.strokeStyle = 'rgba(160,230,255,.5)'; ctx.strokeRect(MM.x - 3, MM.y - 3, s + 6, s + 6);
  }

  // ---------- interactive tutorial: each step completes from real game state ----------
  var TUT = [
    { t: '歡迎。你是藍方，目標是摧毀敵方燈塔。先選取你的單位：拖曳框選（手機單指拖曳），或按「全選」。', ok: function (w) { return selIds().length >= 1; } },
    { t: '右鍵點地面（手機：點地面）讓選取的單位移動。', ok: function (w) { return w.units.some(function (u) { return u.owner === 0 && u.ord === 1; }); } },
    { t: '看上方的潮汐條：退潮時淺灘露出、地面單位（蟹甲）能過橋；漲潮時淺灘被淹，換浪板能進淺灘。等潮汐翻轉一次（教學中會加速）。', ok: function (w) { return G.tut.flips >= 1; }, fast: 4 },
    { t: '生產一隻蟹甲：按下面的「蟹甲」按鈕（電腦：1）。', ok: function (w) { return w.spent[0] >= 60 && G.tut.i > 2; } },
    { t: '把一個單位移到珍珠錨點附近（白色虛線圈），再按「採珠機」（電腦：R）並點那個錨點。採珠機只在退潮時採珍珠。', ok: function (w) { return w.nodes.some(function (n) { return n.owner === 0; }); } },
    { t: '相剋：風箏 > 蟹甲 > 浪板 > 風箏。生產一隻風箏（電腦：3）。', ok: function (w) { return w.units.some(function (u) { return u.owner === 0 && u.k === 2; }) || w.queues[0].some(function (e) { return e.kind === 'kite'; }); } },
    { t: '全選，按「攻擊移動」（電腦：A），再點敵方燈塔（右上方）。敵人從現在開始會反擊。', ok: function (w) { return w.units.some(function (u) { return u.owner === 0 && u.ord === 2; }); } },
    { t: '教學完成。摧毀敵方燈塔就贏了；注意潮汐，用小地圖掌握全局。', ok: function (w) { return false; } }
  ];
  function tutorial(dt) {
    var T0 = G.tut; if (!T0) { $('tut').style.display = 'none'; return; }
    var w = G.w, st = TUT[T0.i];
    if (T0.flips === undefined) { T0.flips = 0; T0.lowPrev = M.isLow(w.tick); }
    var low = M.isLow(w.tick); if (low !== T0.lowPrev) { T0.lowPrev = low; if (T0.i === 2) T0.flips++; }
    G.speed = st.fast || 1;
    if (st.ok(w) && T0.i < TUT.length - 1) { T0.i++; SFX.spawn(); }
    $('tut').style.display = 'block'; $('tut-t').textContent = '教學 ' + (T0.i + 1) + ' / ' + TUT.length; $('tut-b').textContent = TUT[T0.i].t;
  }
  $('tut-skip').addEventListener('click', function () { G.tut = null; G.speed = 1; $('tut').style.display = 'none'; });
  function bar(x, y, wd, f, c) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x - wd / 2, y, wd, 4); ctx.fillStyle = f > 0.5 ? '#6f6' : f > 0.25 ? '#fd4' : '#f55'; ctx.fillRect(x - wd / 2, y, wd * Math.max(0, f), 4); }
  function hud(L, low) {
    var w = G.w, left = TL.tide.ticksUntil(w.tick, !low) / 30;
    $('h-pearl').textContent = '珍珠 ' + w.pearls[0];
    $('h-tide').textContent = (low ? '退潮 · 淺灘開通' : '漲潮 · 陸橋淹沒') + ' · ' + left.toFixed(0) + ' 秒後' + (low ? '漲潮' : '退潮');
    var sw = '';
    if (w.stormStart > 0) { if (w.tick < w.stormStart) { var rem = (w.stormStart - w.tick) / 30; if (rem < 120) sw = ' · 風暴潮 ' + rem.toFixed(0) + ' 秒後來襲'; } else sw = ' · 風暴潮：燈塔持續受損'; }
    $('h-tide').textContent += sw;
    $('h-fill').style.width = (L / 10) + '%'; $('h-fill').style.background = low ? '#e8c46a' : '#4fa8e8';
    var q = w.queues[0]; $('h-queue').textContent = q.length ? '生產中：' + q.map(function (e) { return { crab: '蟹甲', skiff: '浪板', kite: '風箏', mortar: '砲甲', frigate: '巡防艦' }[e.kind]; }).join(' → ') : '';
    var cnt = [0, 0, 0, 0, 0]; myUnits().forEach(function (u) { cnt[u.k]++; });
    $('h-army').textContent = '蟹甲 ' + cnt[0] + ' · 浪板 ' + cnt[1] + ' · 風箏 ' + cnt[2] + ' · 砲甲 ' + cnt[3] + ' · 巡防艦 ' + cnt[4] + ' · 已選 ' + selIds().length;
    $('h-msg').textContent = G.msgT > 0 ? G.msg : (G.mode === 'build' ? '點選錨點' : G.mode === 'amove' ? '點選目標' : '');
    ['crab', 'skiff', 'kite', 'mortar', 'frigate'].forEach(function (k) { var b = $('b-' + k); b.classList.toggle('off', w.pearls[0] < M.KIND[k].cost); var q0 = w.queues[0][0], cnt = w.queues[0].filter(function (e) { return e.kind === k; }).length; b.style.setProperty('--prog', (q0 && q0.kind === k ? (1 - q0.left / M.KIND[k].build) * 100 : 0) + '%'); b.setAttribute('data-q', cnt ? '×' + cnt : ''); });
  }
  window.__tl = { MUS: MUS, G: G, start: start, step: function (n) { while (n-- > 0 && G.w.over < 0) { if (!G.tut || G.tut.i >= TUT.length - 1) G.bots.forEach(function (b) { TL.bot.think(G.w, b); }); TL.sim.step(G.w); } observe(); }, toScr: toScr, toMap: toMap };
  requestAnimationFrame(frame);
})();
