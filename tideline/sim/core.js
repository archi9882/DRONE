(function (g) {
  'use strict';
  const TL = (g.TL = g.TL || {});
  const SCHEMA = 1;
  const MAP_W = 64000, MAP_H = 64000; // milli-units, integers only
  const SRC_PRIO = { script: 1, ai: 2, player: 3 };
  const LOCK_TICKS = 30; // a higher-priority order blocks lower ones for 1 s
  const UNIT_KINDS = {
    crab: { speed: 120, hp: 100 },
    skiff: { speed: 220, hp: 60 },
    kite: { speed: 180, hp: 40 },
    mortar: { speed: 60, hp: 90 },
    frigate: { speed: 100, hp: 240 },
  };

  function create(seed, opts) {
    opts = opts || {};
    const w = {
      schema: SCHEMA, seed: seed >>> 0, tick: 0,
      rng: TL.rng.make(seed), nextId: 1,
      units: [], spawned: 0, dead: 0, cmdLog: [], queue: [],
    };
    if (opts.match) { if (opts.storm !== undefined) w.stormStart = opts.storm; if (opts.map) w.map = opts.map; TL.match.setup(w); return w; }
    const n = opts.units === undefined ? 24 : opts.units;
    for (let i = 0; i < n; i++) {
      const kinds = Object.keys(UNIT_KINDS);
      spawn(w, kinds[TL.rng.int(w.rng, kinds.length)], TL.rng.int(w.rng, MAP_W), TL.rng.int(w.rng, MAP_H), i % 2);
    }
    return w;
  }

  function spawn(w, kind, x, y, owner) {
    const k = UNIT_KINDS[kind];
    const u = { id: w.nextId++, kind, owner, x, y, hp: k.hp, tx: x, ty: y, prio: 0, lockUntil: 0 };
    w.units.push(u);
    w.spawned++;
    return u;
  }

  // All commands, from every source, enter here. Applied at the start of the next tick.
  function enqueue(w, cmd) {
    const c = { t: w.tick, src: cmd.src, type: cmd.type, ids: (cmd.ids || []).slice(), x: cmd.x | 0, y: cmd.y | 0 };
    if (cmd.p !== undefined) c.p = cmd.p;
    if (cmd.kind !== undefined) c.kind = cmd.kind;
    if (cmd.anchor !== undefined) c.anchor = cmd.anchor;
    w.queue.push(c);
  }

  function applyCmd(w, c) {
    const p = SRC_PRIO[c.src] || 0;
    for (const id of c.ids) {
      const u = w.units.find((q) => q.id === id);
      if (!u) continue;
      if (p < u.prio && w.tick < u.lockUntil) continue; // arbitration: higher source holds the lock
      if (c.type === 'move') {
        u.tx = Math.max(0, Math.min(MAP_W, c.x));
        u.ty = Math.max(0, Math.min(MAP_H, c.y));
        u.prio = p;
        u.lockUntil = w.tick + LOCK_TICKS;
      }
    }
  }

  function step(w) {
    if (w.match) return TL.match.step(w);
    for (const c of w.queue) { w.cmdLog.push(c); applyCmd(w, c); }
    w.queue.length = 0;
    for (const u of w.units) {
      const sp = UNIT_KINDS[u.kind].speed;
      const dx = u.tx - u.x, dy = u.ty - u.y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= sp * sp) { u.x = u.tx; u.y = u.ty; }
      else {
        const d = Math.floor(Math.sqrt(d2));
        u.x += Math.trunc((dx * sp) / d);
        u.y += Math.trunc((dy * sp) / d);
      }
    }
    w.tick++;
  }

  // FNV-1a over a fixed field order. Never uses object key order.
  function hash(w) {
    let h = 0x811c9dc5;
    const mix = (v) => { h ^= v & 0xffffffff; h = Math.imul(h, 0x01000193) >>> 0; };
    mix(w.tick); mix(w.rng.s); mix(w.nextId); mix(w.spawned); mix(w.dead);
    if (w.match) TL.match.hashExtra(w, mix);
    for (const u of w.units) { mix(u.id); mix(u.owner); mix(u.x); mix(u.y); mix(u.hp); mix(u.tx); mix(u.ty); mix(u.prio); mix(u.lockUntil); }
    return h >>> 0;
  }

  function snapshot(w) { return JSON.stringify(w); }
  function restore(s) {
    const w = JSON.parse(s);
    if (w.schema !== SCHEMA) throw new Error('unsupported schema ' + w.schema);
    return w;
  }

  // Replay = seed + options + command log. Commands are re-fed at their recorded tick.
  function replay(seed, opts, log, ticks) {
    const w = create(seed, opts);
    let i = 0;
    while (w.tick < ticks) {
      while (i < log.length && log[i].t === w.tick) { enqueue(w, log[i]); i++; }
      step(w);
    }
    return w;
  }

  function checkInvariants(w) {
    const bad = [];
    for (const u of w.units) {
      if (!Number.isInteger(u.x) || !Number.isInteger(u.y)) bad.push('non-integer pos ' + u.id);
      if (u.x < 0 || u.y < 0 || u.x > MAP_W || u.y > MAP_H) bad.push('out of map ' + u.id);
      if (u.hp < 0) bad.push('negative hp ' + u.id);
    }
    if (w.units.length !== w.spawned - w.dead) bad.push('unit count mismatch');
    if (w.match) bad.push(...TL.match.invariants(w));
    const L = TL.tide.level(w.tick);
    if (L !== TL.tide.level(w.tick + TL.tide.PERIOD)) bad.push('tide not periodic');
    return bad;
  }

  TL.sim = { SCHEMA, MAP_W, MAP_H, UNIT_KINDS, create, spawn, enqueue, step, hash, snapshot, restore, replay, checkInvariants };
})(globalThis);
