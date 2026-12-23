(function (g) {
  'use strict';
  const TL = (g.TL = g.TL || {});
  const N = 64, T = 1000; // 64x64 tiles of 1000 milli-units
  const DEEP = 0, SHOAL = 1, LAND = 2;

  // ---- maps: constant, point-symmetric, seed independent. w.map picks one (default 0). ----
  const MAP_DEFS = [
    { name: '群島', isl: [[14, 50, 9], [32, 32, 5], [49, 13, 9], [14, 18, 5], [49, 45, 5]],
      bridges: [[14, 50, 32, 32], [32, 32, 49, 13], [14, 50, 14, 18], [49, 13, 49, 45], [14, 18, 32, 32], [32, 32, 49, 45]],
      light: [[20, 44], [43, 19]], anchors: [[22, 41], [13, 36], [30, 25], [33, 38], [50, 27], [41, 22]] },
    { name: '海峽', isl: [[13, 13, 8], [50, 50, 8], [50, 14, 5], [13, 49, 5], [32, 32, 4], [32, 12, 3], [31, 51, 3]],
      bridges: [[13, 13, 32, 12], [32, 12, 50, 14], [13, 13, 13, 49], [50, 50, 50, 14], [50, 50, 31, 51], [31, 51, 13, 49], [13, 13, 32, 32], [32, 32, 50, 50]],
      light: [[18, 18], [45, 45]], anchors: [[22, 12], [13, 30], [28, 20], [40, 13], [23, 50], [35, 43], [50, 33], [41, 51]] },
  ];
  function makeMap(def) {
    const terrain = new Uint8Array(N * N);
    const disc = (cx, cy, r, v) => {
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy <= r * r && terrain[y * N + x] < v) terrain[y * N + x] = v;
      }
    };
    const strip = (x0, y0, x1, y1, half) => { // shoal bridge, integer stepping
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let i = 0; i <= steps; i++) {
        const cx = x0 + Math.trunc(((x1 - x0) * i) / steps), cy = y0 + Math.trunc(((y1 - y0) * i) / steps);
        for (let dy = -half; dy <= half; dy++) for (let dx = -half; dx <= half; dx++) {
          const x = cx + dx, y = cy + dy;
          if (x >= 0 && y >= 0 && x < N && y < N && terrain[y * N + x] === DEEP) terrain[y * N + x] = SHOAL;
        }
      }
    };
    for (const [x, y, r] of def.isl) disc(x, y, r + 3, SHOAL);
    for (const [x, y, r] of def.isl) disc(x, y, r, LAND);
    for (const [x0, y0, x1, y1] of def.bridges) strip(x0, y0, x1, y1, 1);
    const LIGHT = def.light.map(([tx, ty]) => ({ tx, ty })), ANCHORS = def.anchors.map(([tx, ty]) => ({ tx, ty }));
    for (let i = 0; i < N * N; i++) { // enforce exact point symmetry (fairness)
      const m = (N - 1 - ((i / N) | 0)) * N + (N - 1 - (i % N));
      const v = Math.max(terrain[i], terrain[m]); terrain[i] = v; terrain[m] = v;
    }
    for (const a of ANCHORS) terrain[a.ty * N + a.tx] = SHOAL;
    for (const l of LIGHT) terrain[l.ty * N + l.tx] = LAND;
    return { name: def.name, terrain, LIGHT, ANCHORS };
  }
  const MAPS = MAP_DEFS.map(makeMap);
  let CUR = MAPS[0], terrain = CUR.terrain, LIGHT = CUR.LIGHT, ANCHORS = CUR.ANCHORS;
  function use(w) { const m = MAPS[(w && w.map) || 0]; if (m !== CUR) { CUR = m; terrain = m.terrain; LIGHT = m.LIGHT; ANCHORS = m.ANCHORS; } return m; }

  // class: 0 ground (crab), 1 water (skiff), 2 air (kite)
  const KIND = {
    crab:  { id: 0, cls: 0, hp: 180, dmg: 14, range: 1400, cd: 18, speed: 90,  cost: 60, build: 150 },
    skiff: { id: 1, cls: 1, hp: 110, dmg: 11, range: 2500, cd: 15, speed: 150, cost: 70, build: 150 },
    kite:  { id: 2, cls: 2, hp: 60,  dmg: 7,  range: 3200, cd: 12, speed: 130, cost: 80, build: 120 },
    mortar:  { id: 3, cls: 0, hp: 90,  dmg: 26, range: 4200, cd: 55, speed: 60,  cost: 90,  build: 200 }, // ground artillery, strong vs buildings, cannot hit air
    frigate: { id: 4, cls: 1, hp: 240, dmg: 20, range: 3000, cd: 25, speed: 100, cost: 120, build: 220 }, // heavy ship, cannot hit air
  };
  const KIND_BY_ID = ['crab', 'skiff', 'kite', 'mortar', 'frigate'];
  // damage percent [attacker kind][defender kind]; 0 = cannot hit
  const MULT = [[100, 150, 0, 100, 100], [100, 100, 200, 100, 60], [150, 70, 100, 150, 150], [100, 100, 0, 100, 100], [100, 100, 0, 100, 100]];
  const BUILD_MULT = [100, 100, 60, 200, 100];
  const RIG_COST = 100, RIG_HP = 300, LIGHT_HP = 2200, NODE_PEARLS = 2400;
  // Storm surge (sudden death): from STORM_START both lighthouses take damage that ramps up. Off with create(seed,{match:true,storm:0}).
  const STORM_START = 16200, STORM_BASE = 2, STORM_RAMP_TICKS = 300; // 9 min; 2 hp/s, +1 hp/s every 10 s
  const AGGRO = 4500, LEASH = 6500, CLAIM_R = 3500;
  const LIGHT_ATK = { dmg: 14, range: 3200, cd: 20 };

  function passable(cls, tile, low) {
    if (cls === 2) return true;
    const t = terrain[tile];
    if (cls === 0) return t === LAND || (t === SHOAL && low);
    return t === DEEP || (t === SHOAL && !low);
  }
  const isLow = (tick) => TL.tide.level(tick) < TL.tide.HIGH;

  // ---- flow fields (pure function of class, target tile, tide state); cache is not world state ----
  const caches = new WeakMap();
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
  function nearestPassable(cls, low, tx, ty) {
    for (let r = 0; r <= 12; r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = tx + dx, y = ty + dy;
        if (x < 0 || y < 0 || x >= N || y >= N) continue;
        if (passable(cls, y * N + x, low)) return y * N + x;
      }
    }
    return -1;
  }
  function flowFor(w, cls, tx, ty, low) {
    use(w);
    let c = caches.get(w);
    if (!c) { c = new Map(); caches.set(w, c); }
    const key = cls + '|' + tx + '|' + ty + '|' + (low ? 1 : 0);
    let f = c.get(key);
    if (f) return f;
    f = new Int16Array(N * N).fill(-1);
    const seed = nearestPassable(cls, low, tx, ty);
    if (seed >= 0) {
      const q = new Int32Array(N * N); let h = 0, t = 0;
      q[t++] = seed; f[seed] = 0;
      while (h < t) {
        const cur = q[h++], cx = cur % N, cy = (cur / N) | 0;
        for (const [dx, dy] of DIRS) {
          const x = cx + dx, y = cy + dy;
          if (x < 0 || y < 0 || x >= N || y >= N) continue;
          const ni = y * N + x;
          if (f[ni] >= 0 || !passable(cls, ni, low)) continue;
          if (dx !== 0 && dy !== 0 && !(passable(cls, cy * N + x, low) && passable(cls, y * N + cx, low))) continue;
          f[ni] = f[cur] + 1; q[t++] = ni;
        }
      }
    }
    if (c.size > 400) c.clear();
    c.set(key, f);
    return f;
  }
  // Next tile centre for a unit, or null when no route exists right now.
  function nextStep(w, u, cls, tx, ty, low) {
    const f = flowFor(w, cls, tx, ty, low);
    const cx = Math.min(N - 1, Math.max(0, (u.x / T) | 0)), cy = Math.min(N - 1, Math.max(0, (u.y / T) | 0));
    const d = f[cy * N + cx];
    if (d < 0) return null;
    if (d === 0) return { x: tx * T + 500, y: ty * T + 500, done: true };
    let best = d, bx = -1, by = -1;
    for (const [dx, dy] of DIRS) {
      const x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= N || y >= N) continue;
      const v = f[y * N + x];
      if (v >= 0 && v < best) { best = v; bx = x; by = y; }
    }
    if (bx < 0) return null;
    return { x: bx * T + 500, y: by * T + 500, done: false };
  }

  function moveToward(u, px, py, sp) {
    const dx = px - u.x, dy = py - u.y, d2 = dx * dx + dy * dy;
    if (d2 <= sp * sp) { u.x = px; u.y = py; return true; }
    const d = Math.floor(Math.sqrt(d2));
    u.x += Math.trunc((dx * sp) / d); u.y += Math.trunc((dy * sp) / d);
    return false;
  }

  function setup(w) {
    use(w);
    w.match = true; w.over = -1; w.winner = -1;
    w.stormStart = w.stormStart === undefined ? STORM_START : w.stormStart;
    w.pearls = [200, 200]; w.earned = [200, 200]; w.spent = [0, 0];
    w.buildings = []; w.queues = [[], []];
    w.nodes = ANCHORS.map((a, i) => ({ left: NODE_PEARLS, owner: -1, bid: 0, gathered: 0 }));
    w.lowFlag = isLow(0);
    for (let p = 0; p < 2; p++) {
      const l = LIGHT[p];
      addBuilding(w, 'light', p, l.tx * T + 500, l.ty * T + 500, LIGHT_HP, 0);
      for (let i = 0; i < 3; i++) spawnUnit(w, 'crab', p);
    }
  }
  function addBuilding(w, type, owner, x, y, hp, anchor) {
    const b = { id: w.nextId++, type, owner, x, y, hp, anchor, ready: type === 'light' ? 0 : w.tick + 90, cd: 0, tgt: 0 };
    w.buildings.push(b); return b;
  }
  function spawnUnit(w, kind, p) {
    const k = KIND[kind], l = LIGHT[p];
    const tile = nearestPassable(k.cls, isLow(w.tick), l.tx, l.ty);
    const tx = tile % N, ty = (tile / N) | 0;
    const u = TL.sim.spawn(w, kind, tx * T + 500, ty * T + 500, p);
    u.hp = k.hp; u.k = k.id; u.cd = 0; u.ord = 0; u.tgt = 0; u.ox = u.x; u.oy = u.y;
    return u;
  }
  function distSq(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }

  function applyCmd(w, c) {
    use(w);
    const p = c.p === 1 ? 1 : 0;
    if (c.type === 'train') {
      const k = KIND[c.kind]; if (!k || w.over >= 0) return;
      if (w.pearls[p] < k.cost || w.queues[p].length >= 5) return;
      w.pearls[p] -= k.cost; w.spent[p] += k.cost;
      w.queues[p].push({ kind: c.kind, left: k.build });
    } else if (c.type === 'build') {
      const a = ANCHORS[c.anchor], n = w.nodes[c.anchor];
      if (!a || n.owner >= 0 || n.left <= 0 || w.pearls[p] < RIG_COST) return;
      const ax = a.tx * T + 500, ay = a.ty * T + 500;
      if (!w.units.some((u) => u.owner === p && distSq(u.x, u.y, ax, ay) <= CLAIM_R * CLAIM_R)) return;
      w.pearls[p] -= RIG_COST; w.spent[p] += RIG_COST;
      n.owner = p; n.bid = addBuilding(w, 'rig', p, ax, ay, RIG_HP, c.anchor).id;
    } else {
      const pr = { script: 1, ai: 2, player: 3 }[c.src] || 0;
      for (const id of c.ids) {
        const u = w.units.find((q) => q.id === id);
        if (!u || u.owner !== p) continue;
        if (pr < u.prio && w.tick < u.lockUntil) continue;
        u.prio = pr; u.lockUntil = w.tick + 30;
        if (c.type === 'stop') { u.ord = 0; u.tgt = 0; u.tx = u.x; u.ty = u.y; }
        else if (c.type === 'move' || c.type === 'amove') {
          u.ord = c.type === 'move' ? 1 : 2; u.tgt = 0;
          u.tx = Math.max(0, Math.min(N * T - 1, c.x)); u.ty = Math.max(0, Math.min(N * T - 1, c.y));
        }
      }
    }
  }

  function step(w) {
    use(w);
    for (const c of w.queue) { w.cmdLog.push(c); applyCmd(w, c); }
    w.queue.length = 0;
    const low = isLow(w.tick);
    if (low !== w.lowFlag) { w.lowFlag = low; caches.delete(w); }
    if (w.over < 0) {
      economy(w, low); production(w); fight(w, low); separate(w, low); storm(w);
      cleanup(w);
    }
    w.tick++;
  }

  function economy(w, low) {
    if (w.tick % 30 !== 0) return;
    for (let p = 0; p < 2; p++) { w.pearls[p] += 3; w.earned[p] += 3; }
    if (!low) return;
    for (const b of w.buildings) {
      if (b.type !== 'rig' || w.tick < b.ready) continue;
      const n = w.nodes[b.anchor], take = Math.min(6, n.left);
      n.left -= take; n.gathered += take; w.pearls[b.owner] += take; w.earned[b.owner] += take;
    }
  }
  function storm(w) {
    if (!(w.stormStart > 0) || w.tick < w.stormStart || w.tick % 30 !== 0) return;
    const dmg = STORM_BASE + Math.floor((w.tick - w.stormStart) / STORM_RAMP_TICKS);
    for (const b of w.buildings) if (b.type === 'light') b.hp -= dmg;
  }
  function production(w) {
    for (let p = 0; p < 2; p++) {
      const q = w.queues[p]; if (!q.length) continue;
      if (--q[0].left <= 0) { spawnUnit(w, q[0].kind, p); q.shift(); }
    }
  }
  function fight(w, low) {
    const byId = new Map();
    for (const u of w.units) byId.set(u.id, u);
    for (const b of w.buildings) byId.set(b.id, b);
    const foes = [[], []];
    for (const u of w.units) foes[u.owner].push(u);
    for (const b of w.buildings) foes[b.owner].push(b);
    for (const u of w.units) {
      if (u.hp <= 0) continue;
      const k = KIND[KIND_BY_ID[u.k]];
      if (u.cd > 0) u.cd--;
      const tileOk = passable(k.cls, Math.min(N - 1, Math.max(0, (u.y / T) | 0)) * N + Math.min(N - 1, Math.max(0, (u.x / T) | 0)), low);
      const sp = tileOk ? k.speed : Math.trunc((k.speed * 4) / 10);
      if (!tileOk) { // stranded: wade to nearest passable tile, cannot attack
        const t = nearestPassable(k.cls, low, (u.x / T) | 0, (u.y / T) | 0);
        if (t >= 0) moveToward(u, (t % N) * T + 500, ((t / N) | 0) * T + 500, sp);
        continue;
      }
      if (u.ord === 1) { goTo(w, u, k, sp, low, u.tx, u.ty) && (u.ord = 0); continue; }
      let tg = u.tgt ? byId.get(u.tgt) : null;
      if (tg && (tg.hp <= 0 || tg.owner === u.owner || distSq(u.x, u.y, tg.x, tg.y) > LEASH * LEASH)) { tg = null; u.tgt = 0; }
      if (!tg && (u.id + w.tick) % 6 === 0) { tg = acquire(u, k, foes[1 - u.owner]); u.tgt = tg ? tg.id : 0; }
      if (tg) {
        const isB = tg.type !== undefined;
        const m = isB ? BUILD_MULT[u.k] : MULT[u.k][tg.k];
        if (m === 0) { u.tgt = 0; continue; }
        if (distSq(u.x, u.y, tg.x, tg.y) <= k.range * k.range) {
          if (u.cd === 0) {
            let pc = m;
            if (u.k === 0 && low) pc = Math.trunc(pc * 13 / 10);
            if (u.k === 1 && !low) pc = Math.trunc(pc * 13 / 10);
            tg.hp -= Math.max(1, Math.trunc((k.dmg * pc) / 100)); u.cd = k.cd;
          }
        } else goTo(w, u, k, sp, low, tg.x, tg.y);
      } else if (u.ord === 2) { if (goTo(w, u, k, sp, low, u.tx, u.ty)) u.ord = 0; }
    }
    for (const b of w.buildings) {
      if (b.type !== 'light') continue;
      if (b.cd > 0) b.cd--;
      if (b.cd > 0) continue;
      let best = null, bd = LIGHT_ATK.range * LIGHT_ATK.range + 1;
      for (const u of foes[1 - b.owner]) { if (u.type !== undefined) continue; const d = distSq(b.x, b.y, u.x, u.y); if (d < bd || (d === bd && best && u.id < best.id)) { bd = d; best = u; } }
      if (best) { best.hp -= LIGHT_ATK.dmg; b.cd = LIGHT_ATK.cd; }
    }
  }
  // Deterministic soft separation: same-layer units closer than SEP are pushed apart (integer math, index order).
  const SEP = 800;
  function separate(w, low) {
    const us = w.units, n = us.length, px = new Int32Array(n), py = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const a = us[i];
      for (let j = i + 1; j < n; j++) {
        const b = us[j];
        if ((a.k === 2) !== (b.k === 2)) continue;
        const dx = b.x - a.x; if (dx > SEP || dx < -SEP) continue;
        const dy = b.y - a.y; if (dy > SEP || dy < -SEP) continue;
        const d2 = dx * dx + dy * dy; if (d2 >= SEP * SEP) continue;
        let sx, sy, ax, ay;
        if (d2 === 0) { // coincident: pick a pair-specific direction so stacks fan out instead of cancelling
          const dd = DIRS[(a.id * 31 + b.id * 17) % 8]; sx = dd[0] || 1; sy = dd[1] || 1; ax = dd[0] ? 30 : 0; ay = dd[1] ? 30 : 0;
          if (!dd[0]) sx = 1; if (!dd[1]) sy = 1;
        } else {
          const dist = Math.floor(Math.sqrt(d2)), push = Math.max(1, Math.trunc((SEP - dist) / 8)), adx = Math.abs(dx), ady = Math.abs(dy), tot = adx + ady || 1;
          sx = Math.sign(dx); sy = Math.sign(dy); ax = Math.trunc((adx * push) / tot); ay = push - ax;
        }
        px[i] -= sx * ax; py[i] -= sy * ay; px[j] += sx * ax; py[j] += sy * ay;
      }
    }
    for (let i = 0; i < n; i++) {
      if (!px[i] && !py[i]) continue;
      const u = us[i], k = KIND[KIND_BY_ID[u.k]];
      const nx = Math.max(0, Math.min(N * T - 1, u.x + Math.max(-60, Math.min(60, px[i])))), ny = Math.max(0, Math.min(N * T - 1, u.y + Math.max(-60, Math.min(60, py[i]))));
      if (passable(k.cls, ((ny / T) | 0) * N + ((nx / T) | 0), low)) { u.x = nx; u.y = ny; }
    }
  }
  function acquire(u, k, list) {
    let best = null, bd = AGGRO * AGGRO + 1, bu = false;
    for (const t of list) {
      if (t.hp <= 0) continue;
      const isB = t.type !== undefined;
      if ((isB ? BUILD_MULT[u.k] : MULT[u.k][t.k]) === 0) continue;
      const d = distSq(u.x, u.y, t.x, t.y);
      if (d > AGGRO * AGGRO) continue;
      const better = !best || (bu && !isB) || (bu === isB && (d < bd || (d === bd && t.id < best.id)));
      if (better) { best = t; bd = d; bu = isB; }
    }
    return best;
  }
  // returns true when arrived
  function goTo(w, u, k, sp, low, px, py) {
    if (k.cls === 2) return moveToward(u, px, py, sp);
    const tx = Math.min(N - 1, Math.max(0, (px / T) | 0)), ty = Math.min(N - 1, Math.max(0, (py / T) | 0));
    const s = nextStep(w, u, k.cls, tx, ty, low);
    if (!s) return false; // no route at this tide: wait
    if (s.done) { const a = moveToward(u, tx * T + 500, ty * T + 500, sp); return a; }
    moveToward(u, s.x, s.y, sp); return false;
  }
  function cleanup(w) {
    const before = w.units.length;
    w.units = w.units.filter((u) => u.hp > 0);
    w.dead += before - w.units.length;
    for (const b of w.buildings) if (b.hp <= 0 && b.type === 'rig') { const n = w.nodes[b.anchor]; n.owner = -1; n.bid = 0; }
    w.buildings = w.buildings.filter((b) => b.hp > 0 || (b.type === 'light' && false));
    const dead = [0, 1].filter((p) => !w.buildings.some((b) => b.type === 'light' && b.owner === p));
    if (dead.length === 1) { w.over = w.tick; w.winner = 1 - dead[0]; }
    else if (dead.length === 2) { // both fell on the same tick: the bigger surviving army wins, then seed parity (never a fixed side)
      const val = [0, 0]; for (const u of w.units) val[u.owner] += KIND[KIND_BY_ID[u.k]].cost;
      w.over = w.tick; w.winner = val[0] !== val[1] ? (val[0] > val[1] ? 0 : 1) : (w.seed & 1);
    }
  }

  function hashExtra(w, mix) {
    mix(w.stormStart); mix(w.map || 0); mix(w.over); mix(w.winner); mix(w.pearls[0]); mix(w.pearls[1]); mix(w.earned[0]); mix(w.earned[1]); mix(w.spent[0]); mix(w.spent[1]);
    for (const u of w.units) { mix(u.k); mix(u.cd); mix(u.ord); mix(u.tgt); }
    for (const b of w.buildings) { mix(b.id); mix(b.owner); mix(b.hp); mix(b.cd); mix(b.ready); }
    for (const n of w.nodes) { mix(n.left); mix(n.owner); mix(n.bid); mix(n.gathered); }
    for (const q of w.queues) { mix(q.length); for (const e of q) { mix(KIND[e.kind].id); mix(e.left); } }
  }
  function invariants(w) {
    use(w);
    const bad = [];
    for (let p = 0; p < 2; p++) {
      if (w.earned[p] - w.spent[p] !== w.pearls[p]) bad.push('pearl conservation p' + p);
      if (w.pearls[p] < 0) bad.push('negative pearls');
    }
    for (const n of w.nodes) if (n.left + n.gathered !== NODE_PEARLS) bad.push('node pearls');
    for (const u of w.units) {
      const k = KIND[KIND_BY_ID[u.k]];
      if (u.hp > k.hp) bad.push('hp above max ' + u.id);
    }
    return bad;
  }

  TL.match = { STORM_START, N, T, MAPS, use, KIND, KIND_BY_ID, MULT, RIG_COST, passable, isLow, setup, step, applyCmd, hashExtra, invariants, nearestPassable, flowFor, LAND, SHOAL, DEEP };
  for (const k of ['terrain', 'LIGHT', 'ANCHORS']) Object.defineProperty(TL.match, k, { get: () => ({ terrain, LIGHT, ANCHORS })[k] });
})(globalThis);
