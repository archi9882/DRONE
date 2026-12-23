(function () {
  'use strict';
  var M = TL.match, N = M.N, T = M.T, HZ = 30, DT = 1000 / HZ;
  var cv = document.getElementById('c'), ctx = cv.getContext('2d');
  var $ = function (id) { return document.getElementById(id); };
  var G = { w: null, bots: null, diff: 'normal', sel: {}, mode: '', msg: '', msgT: 0, fx: [], acc: 0, last: 0, cam: { x: 32, y: 32, z: 1 }, keys: {}, drag: null, speed: 1, muted: false, started: false, seed: 1 };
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
      src.connect(f); f.connect(gn); gn.connect(master); src.start(); amb = { f: f, g: gn };
    } catch (e) { AC = null; }
  }
  function tone(freq, dur, type, vol, slide) {
    if (!AC || G.muted) return;
    var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(vol || 0.15, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  var SFX = {
    click: function () { tone(660, 0.07, 'triangle', 0.12); },
    order: function () { tone(440, 0.09, 'square', 0.08, 1.5); },
    err: function () { tone(140, 0.18, 'sawtooth', 0.1, 0.7); },
    shot0: function () { tone(180, 0.08, 'square', 0.06, 0.6); },
    shot1: function () { tone(320, 0.09, 'triangle', 0.06, 0.5); },
    shot2: function () { tone(900, 0.05, 'sine', 0.05, 0.7); },
    boom: function () { tone(90, 0.5, 'sawtooth', 0.2, 0.3); },
    spawn: function () { tone(520, 0.12, 'sine', 0.1, 1.6); },
    tide: function (up) { tone(up ? 300 : 500, 0.9, 'sine', 0.1, up ? 1.6 : 0.6); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { tone(f, 0.4, 'triangle', 0.15); }, i * 150); }); },
    lose: function () { [392, 330, 262, 196].forEach(function (f, i) { setTimeout(function () { tone(f, 0.5, 'sawtooth', 0.1); }, i * 200); }); }
  };

  // ---------- terrain pre-render ----------
  var terr = document.createElement('canvas'); terr.width = N * 16; terr.height = N * 16;
  (function () {
    var c = terr.getContext('2d'), r = 1;
    function rnd() { r = (r * 16807) % 2147483647; return r / 2147483647; }
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var t = M.terrain[y * N + x]; if (t === M.DEEP) continue;
      var v = (rnd() * 18) | 0;
      c.fillStyle = t === M.LAND ? 'rgb(' + (74 + v) + ',' + (132 + v) + ',' + (84 + v / 2) + ')' : 'rgb(' + (205 + v) + ',' + (186 + v) + ',' + (132 + v) + ')';
      c.fillRect(x * 16, y * 16, 16, 16);
      if (t === M.LAND && rnd() < 0.18) { c.fillStyle = 'rgba(30,70,40,.35)'; c.beginPath(); c.arc(x * 16 + 8, y * 16 + 8, 3 + rnd() * 3, 0, 7); c.fill(); }
    }
  })();

  // ---------- helpers ----------
  function view() { var s = Math.min(cv.width, cv.height - 0) / N * G.cam.z; return { s: s, ox: cv.width / 2 - G.cam.x * s, oy: cv.height / 2 - G.cam.y * s }; }
  function toScr(mx, my) { var v = view(); return [v.ox + mx / T * v.s, v.oy + my / T * v.s]; }
  function toMap(sx, sy) { var v = view(); return [(sx - v.ox) / v.s * T, (sy - v.oy) / v.s * T]; }
  function say(t) { G.msg = t; G.msgT = 90; }
  function myUnits() { return G.w.units.filter(function (u) { return u.owner === 0; }); }
  function selIds() { return G.w.units.filter(function (u) { return u.owner === 0 && G.sel[u.id]; }).map(function (u) { return u.id; }); }
  function cmd(c) { c.src = 'player'; c.p = 0; TL.sim.enqueue(G.w, c); }

  // ---------- input ----------
  function pos(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; }
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  cv.addEventListener('pointerdown', function (e) {
    audio(); if (!G.started || G.w.over >= 0) return;
    var p = pos(e), m = toMap(p[0], p[1]);
    if (e.button === 2) { order(m, G.mode === 'amove'); G.mode = ''; return; }
    if (G.mode === 'build') { G.mode = ''; claimAt(m); return; }
    if (G.mode === 'amove') { order(m, true); G.mode = ''; return; }
    G.drag = { x0: p[0], y0: p[1], x1: p[0], y1: p[1] };
  });
  cv.addEventListener('pointermove', function (e) { if (G.drag) { var p = pos(e); G.drag.x1 = p[0]; G.drag.y1 = p[1]; } G.mouse = pos(e); });
  addEventListener('pointerup', function (e) {
    if (!G.drag) return; var d = G.drag; G.drag = null;
    var x0 = Math.min(d.x0, d.x1), x1 = Math.max(d.x0, d.x1), y0 = Math.min(d.y0, d.y1), y1 = Math.max(d.y0, d.y1);
    var click = (x1 - x0) < 6 && (y1 - y0) < 6; if (!e.shiftKey) G.sel = {}; var n = 0;
    myUnits().forEach(function (u) {
      var s = toScr(u.x, u.y);
      var hit = click ? (Math.abs(s[0] - d.x0) < 14 && Math.abs(s[1] - d.y0) < 14) : (s[0] >= x0 && s[0] <= x1 && s[1] >= y0 && s[1] <= y1);
      if (hit) { G.sel[u.id] = 1; n++; }
    });
    if (n) SFX.click();
  });
  cv.addEventListener('wheel', function (e) { e.preventDefault(); G.cam.z = Math.max(1, Math.min(3, G.cam.z * (e.deltaY < 0 ? 1.1 : 0.9))); }, { passive: false });
  addEventListener('keydown', function (e) {
    audio(); G.keys[e.key.toLowerCase()] = 1; var k = e.key.toLowerCase();
    if (!G.started) return;
    if (k === '1') trainKind('crab'); else if (k === '2') trainKind('skiff'); else if (k === '3') trainKind('kite');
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
  ['crab', 'skiff', 'kite'].forEach(function (k) { $('b-' + k).addEventListener('click', function () { audio(); trainKind(k); }); });
  $('b-rig').addEventListener('click', function () { audio(); G.mode = 'build'; say('點選珍珠錨點（需要有我方單位在附近）'); });
  $('b-amove').addEventListener('click', function () { audio(); G.mode = 'amove'; say('點選攻擊移動的目標'); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-diff]'), function (b) {
    b.addEventListener('click', function () { audio(); start(b.getAttribute('data-diff')); });
  });
  $('again').addEventListener('click', function () { $('end').style.display = 'none'; $('start').style.display = 'flex'; G.started = false; });

  function start(diff) {
    G.diff = diff; G.seed = (Date.now() % 100000) + 1;
    G.w = TL.sim.create(G.seed, { match: true }); G.bots = [TL.bot.make(1, diff, G.seed)];
    G.sel = {}; G.fx = []; G.acc = 0; G.last = 0; G.started = true; G.endShown = false; G.prevLow = M.isLow(0);
    G.cam = { x: M.LIGHT[0].tx, y: M.LIGHT[0].ty, z: 1.4 };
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
        if (tg) { G.fx.push({ t: 0, k: 'shot', x: u.x, y: u.y, x2: tg.x, y2: tg.y, c: u.owner ? COL.foe : COL.me }); if (u.owner === 0 || Math.random() < 0.3) SFX['shot' + u.k](); }
      }
      G.prevCd[u.id] = u.cd;
      var ph = G.prevHp[u.id]; if (ph !== undefined && u.hp < ph) G.fx.push({ t: 0, k: 'hit', x: u.x, y: u.y });
      G.prevHp[u.id] = u.hp;
    });
    for (var id in G.prevHp) if (!byId[id] && !w.buildings.some(function (b) { return String(b.id) === id; })) { delete G.prevHp[id]; delete G.prevCd[id]; }
    var low = M.isLow(w.tick); if (low !== G.prevLow) { G.prevLow = low; SFX.tide(!low); say(low ? '退潮：淺灘露出，陸橋開通' : '漲潮：陸橋淹沒，地面單位被困'); }
  }

  // ---------- render ----------
  function frame(ts) {
    requestAnimationFrame(frame);
    if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; }
    if (!G.w) { ctx.fillStyle = '#06141c'; ctx.fillRect(0, 0, cv.width, cv.height); return; }
    if (!G.last) G.last = ts; var dt = Math.min(ts - G.last, 250); G.last = ts;
    if (G.started) {
      G.acc += dt * G.speed;
      while (G.acc >= DT && G.w.over < 0) { G.bots.forEach(function (b) { TL.bot.think(G.w, b); }); TL.sim.step(G.w); observe(); G.acc -= DT; }
      if (G.acc > DT) G.acc = 0;
    }
    var sp = 0.35 * dt / 16 * 1; if (G.keys['arrowleft'] || G.keys['q']) G.cam.x -= sp; if (G.keys['arrowright'] || G.keys['d']) G.cam.x += sp; if (G.keys['arrowup'] || G.keys['w']) G.cam.y -= sp; if (G.keys['arrowdown'] || G.keys['x']) G.cam.y += sp;
    draw(ts);
    if (G.w.over >= 0 && !G.endShown) { G.endShown = true; var won = G.w.winner === 0; won ? SFX.win() : SFX.lose(); SFX.boom(); $('end-t').textContent = won ? '勝利' : '敗北'; $('end-s').textContent = '對戰 ' + (G.w.over / 1800).toFixed(1) + ' 分鐘 · 難度 ' + G.diff; $('end').style.display = 'flex'; }
  }
  function draw(ts) {
    var w = G.w, v = view(), L = TL.tide.level(w.tick), low = M.isLow(w.tick);
    // deep water
    var g = ctx.createLinearGradient(0, 0, 0, cv.height); var k = L / 1000;
    g.addColorStop(0, 'rgb(' + (10 + k * 6 | 0) + ',' + (60 + k * 30 | 0) + ',' + (96 + k * 30 | 0) + ')'); g.addColorStop(1, 'rgb(' + (6 + k * 4 | 0) + ',' + (40 + k * 24 | 0) + ',' + (72 + k * 24 | 0) + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.save(); ctx.globalAlpha = 0.07; ctx.strokeStyle = '#bff'; ctx.lineWidth = 1;
    for (var i = 0; i < 40; i++) { var yy = (i * 53 + ts * 0.02 * (1 + (i % 3))) % (cv.height + 40) - 20; ctx.beginPath(); for (var x = 0; x <= cv.width; x += 24) ctx.lineTo(x, yy + Math.sin(x * 0.02 + ts * 0.002 + i) * 4); ctx.stroke(); } ctx.restore();
    // islands + shoals
    ctx.imageSmoothingEnabled = false; ctx.drawImage(terr, v.ox, v.oy, N * v.s, N * v.s);
    // tide overlay on shoal tiles
    var a = 0.15 + k * 0.78; ctx.fillStyle = 'rgba(' + (24 + k * 10 | 0) + ',' + (92 + k * 30 | 0) + ',' + (130 + k * 20 | 0) + ',' + a.toFixed(3) + ')';
    for (var ty = 0; ty < N; ty++) for (var tx = 0; tx < N; tx++) if (M.terrain[ty * N + tx] === M.SHOAL) ctx.fillRect(v.ox + tx * v.s - 0.5, v.oy + ty * v.s - 0.5, v.s + 1, v.s + 1);
    // foam line at land edge
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.15 + 0.15 * Math.sin(ts * 0.003)) + ')'; ctx.lineWidth = 1;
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
      if (b.type === 'light') {
        var r = v.s * 1.1; ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(s[0] + 4, s[1] + 6, r * 0.8, r * 0.4, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#e8e4da'; ctx.beginPath(); ctx.moveTo(s[0] - r * 0.5, s[1] + r * 0.6); ctx.lineTo(s[0] - r * 0.28, s[1] - r); ctx.lineTo(s[0] + r * 0.28, s[1] - r); ctx.lineTo(s[0] + r * 0.5, s[1] + r * 0.6); ctx.fill();
        ctx.fillStyle = c; ctx.fillRect(s[0] - r * 0.4, s[1] - r * 0.2, r * 0.8, r * 0.28); ctx.fillStyle = '#fff6a0'; ctx.fillRect(s[0] - r * 0.22, s[1] - r * 1.22, r * 0.44, r * 0.26);
        var ang = ts * 0.002 * (b.owner ? -1 : 1); ctx.fillStyle = 'rgba(255,246,160,.18)'; ctx.beginPath(); ctx.moveTo(s[0], s[1] - r * 1.1); ctx.arc(s[0], s[1] - r * 1.1, r * 3, ang, ang + 0.5); ctx.fill();
        bar(s[0], s[1] - r * 1.5, r * 1.4, b.hp / 1500, c);
      } else {
        var rr = v.s * 0.38; ctx.fillStyle = '#2b3a48'; ctx.fillRect(s[0] - rr, s[1] - rr, rr * 2, rr * 2); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(s[0] - rr, s[1] - rr, rr * 2, rr * 2);
        if (w.tick < b.ready) { ctx.fillStyle = '#fff8'; ctx.fillRect(s[0] - rr, s[1] + rr + 2, rr * 2 * (1 - (b.ready - w.tick) / 90), 3); }
        else if (low) { ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(s[0], s[1] - rr - 4 - (ts * 0.02 % 8), 2, 0, 7); ctx.fill(); }
        if (b.hp < 300) bar(s[0], s[1] - rr - 6, rr * 2, b.hp / 300, c);
      }
    });
    // units
    var order = w.units.slice().sort(function (p, q) { return (p.k === 2) - (q.k === 2) || p.y - q.y; });
    order.forEach(function (u) {
      var s = toScr(u.x, u.y), c = u.owner ? COL.foe : COL.me, r = v.s * 0.3, fly = u.k === 2 ? -v.s * 0.35 : 0;
      var tileOk = M.passable(M.KIND[M.KIND_BY_ID[u.k]].cls, Math.min(N - 1, Math.max(0, (u.y / T) | 0)) * N + Math.min(N - 1, Math.max(0, (u.x / T) | 0)), low);
      ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(s[0], s[1] + r * 0.6, r * 0.9, r * 0.4, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(s[0], s[1] + fly); if (!tileOk) ctx.globalAlpha = 0.6 + 0.2 * Math.sin(ts * 0.01);
      ctx.fillStyle = c; ctx.strokeStyle = '#0a1a24'; ctx.lineWidth = 1.5; ctx.beginPath();
      if (u.k === 0) { for (var j = 0; j < 6; j++) { var a2 = j / 6 * 6.283; ctx.lineTo(Math.cos(a2) * r * 1.1, Math.sin(a2) * r * 1.1); } }
      else if (u.k === 1) { ctx.moveTo(r * 1.3, 0); ctx.lineTo(-r, r * 0.8); ctx.lineTo(-r * 0.5, 0); ctx.lineTo(-r, -r * 0.8); }
      else { ctx.moveTo(0, -r * 1.2); ctx.lineTo(r * 0.9, 0); ctx.lineTo(0, r * 1.2); ctx.lineTo(-r * 0.9, 0); }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      if (G.sel[u.id]) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(s[0], s[1] + fly, r * 1.6, 0, 7); ctx.stroke(); }
      var mx = M.KIND[M.KIND_BY_ID[u.k]].hp; if (u.hp < mx) bar(s[0], s[1] + fly - r * 1.6, r * 2.2, u.hp / mx, c);
    });
    // fx
    G.fx = G.fx.filter(function (f) { f.t++; return f.t < (f.k === 'ping' ? 24 : 8); });
    G.fx.forEach(function (f) {
      var s = toScr(f.x, f.y);
      if (f.k === 'shot') { var s2 = toScr(f.x2, f.y2); ctx.strokeStyle = f.c; ctx.globalAlpha = 1 - f.t / 8; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s2[0], s2[1]); ctx.stroke(); ctx.globalAlpha = 1; }
      else if (f.k === 'hit') { ctx.fillStyle = '#fff'; ctx.globalAlpha = 1 - f.t / 8; ctx.beginPath(); ctx.arc(s[0], s[1], 3 + f.t, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      else { ctx.strokeStyle = f.c; ctx.globalAlpha = 1 - f.t / 24; ctx.beginPath(); ctx.arc(s[0], s[1], 4 + f.t, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    });
    if (G.drag) { ctx.strokeStyle = '#fff'; ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1; var d = G.drag; ctx.fillRect(d.x0, d.y0, d.x1 - d.x0, d.y1 - d.y0); ctx.strokeRect(d.x0, d.y0, d.x1 - d.x0, d.y1 - d.y0); }
    // darkness at high tide edges: vignette
    var vg = ctx.createRadialGradient(cv.width / 2, cv.height / 2, cv.height * 0.4, cv.width / 2, cv.height / 2, cv.height * 0.9); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,10,20,.45)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, cv.width, cv.height);
    hud(L, low);
    if (amb) { amb.f.frequency.value = 250 + L * 0.5; amb.g.gain.value = G.muted ? 0 : 0.05 + L / 1000 * 0.07; }
    if (G.msgT > 0) G.msgT--;
  }
  function bar(x, y, wd, f, c) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x - wd / 2, y, wd, 4); ctx.fillStyle = f > 0.5 ? '#6f6' : f > 0.25 ? '#fd4' : '#f55'; ctx.fillRect(x - wd / 2, y, wd * Math.max(0, f), 4); }
  function hud(L, low) {
    var w = G.w, left = TL.tide.ticksUntil(w.tick, !low) / 30;
    $('h-pearl').textContent = '珍珠 ' + w.pearls[0];
    $('h-tide').textContent = (low ? '退潮 · 淺灘開通' : '漲潮 · 陸橋淹沒') + ' · ' + left.toFixed(0) + ' 秒後' + (low ? '漲潮' : '退潮');
    $('h-fill').style.width = (L / 10) + '%'; $('h-fill').style.background = low ? '#e8c46a' : '#4fa8e8';
    var q = w.queues[0]; $('h-queue').textContent = q.length ? '生產中：' + q.map(function (e) { return { crab: '蟹甲', skiff: '浪板', kite: '風箏' }[e.kind]; }).join(' → ') : '';
    var cnt = [0, 0, 0]; myUnits().forEach(function (u) { cnt[u.k]++; });
    $('h-army').textContent = '蟹甲 ' + cnt[0] + ' · 浪板 ' + cnt[1] + ' · 風箏 ' + cnt[2] + ' · 已選 ' + selIds().length;
    $('h-msg').textContent = G.msgT > 0 ? G.msg : (G.mode === 'build' ? '點選錨點' : G.mode === 'amove' ? '點選目標' : '');
    ['crab', 'skiff', 'kite'].forEach(function (k) { $('b-' + k).classList.toggle('off', w.pearls[0] < M.KIND[k].cost); });
  }
  window.__tl = { G: G, start: start, step: function (n) { while (n-- > 0 && G.w.over < 0) { G.bots.forEach(function (b) { TL.bot.think(G.w, b); }); TL.sim.step(G.w); } observe(); }, toScr: toScr, toMap: toMap };
  requestAnimationFrame(frame);
})();
