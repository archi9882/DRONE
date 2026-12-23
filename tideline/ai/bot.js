(function (g) {
  'use strict';
  const TL = (g.TL = g.TL || {});
  const M = () => TL.match;
  // A bot reads the world and enqueues commands with src 'ai'. It never mutates the world directly.
  // cfg: { strat: 'crab'|'skiff'|'kite'|'adaptive', every: ticks between decisions, wave: army size to attack, tideAware: bool }
  const PRESET = {
    easy:   { strat: 'crab',     every: 90, wave: 12, tideAware: false, rigs: 1 },
    normal: { strat: 'adaptive', every: 60, wave: 9,  tideAware: false, rigs: 2 },
    hard:   { strat: 'adaptive', every: 30, wave: 10, tideAware: true,  rigs: 3, power: 1.1, queue: 3, patience: 5400, rally: true, mix: true },
    crab:   { strat: 'crab',  every: 60, wave: 9, tideAware: true, rigs: 2 },
    skiff:  { strat: 'skiff', every: 60, wave: 9, tideAware: false, rigs: 2 },
    kite:   { strat: 'kite',  every: 60, wave: 9, tideAware: false, rigs: 2 },
    lazy:   { strat: 'adaptive', every: 180, wave: 8, tideAware: true,  rigs: 2 },
  };
  function make(p, cfg, seed) {
    const base = typeof cfg === 'string' ? PRESET[cfg] : cfg;
    const r = TL.rng.make(((seed || 0) * 2654435761 + p * 97 + 1) >>> 0);
    // per-match personality jitter drawn from the bot's own RNG (never the world's)
    const c = Object.assign({}, base, { wave: base.wave + TL.rng.int(r, 5) - 2, phase: TL.rng.int(r, base.every) });
    return { p, cfg: c, cmds: 0, attacking: false, scout: 0 };
  }

  function think(w, bot) {
    const m = M(), c = bot.cfg, p = bot.p, e = 1 - p;
    if (w.over >= 0 || (w.tick + c.phase) % c.every !== 0) return;
    const send = (cmd) => { cmd.src = 'ai'; cmd.p = p; TL.sim.enqueue(w, cmd); bot.cmds++; };
    const mine = w.units.filter((u) => u.owner === p);
    const theirs = w.units.filter((u) => u.owner === e);
    const home = m.LIGHT[p], hx = home.tx * m.T + 500, hy = home.ty * m.T + 500;
    const el = w.buildings.find((b) => b.type === 'light' && b.owner === e);
    const low = m.isLow(w.tick);

    // 1. defend
    const threat = theirs.filter((u) => (u.x - hx) ** 2 + (u.y - hy) ** 2 < 7000 * 7000);
    if (threat.length && mine.length) {
      const t = threat[0];
      send({ type: 'amove', ids: mine.map((u) => u.id), x: t.x, y: t.y });
      bot.attacking = false;
    }

    // 2. economy: claim nearest free anchors, need a unit nearby
    const myRigs = w.nodes.filter((n) => n.owner === p).length;
    if (!threat.length && myRigs < c.rigs && w.pearls[p] >= m.RIG_COST) {
      const free = m.ANCHORS.map((a, i) => ({ a, i, d: (a.tx - home.tx) ** 2 + (a.ty - home.ty) ** 2 }))
        .filter((o) => w.nodes[o.i].owner < 0 && w.nodes[o.i].left > 0).sort((x, y) => x.d - y.d || x.i - y.i);
      if (free.length) {
        const o = free[0], ax = o.a.tx * m.T + 500, ay = o.a.ty * m.T + 500;
        const near = mine.find((u) => (u.x - ax) ** 2 + (u.y - ay) ** 2 <= 3400 * 3400);
        if (near) send({ type: 'build', anchor: o.i });
        else {
          // send one unit that can reach the anchor
          const scout = mine.filter((u) => u.k === 2 || m.passable(m.KIND[m.KIND_BY_ID[u.k]].cls, o.a.ty * m.N + o.a.tx, low)).sort((x, y) => x.id - y.id)[0];
          if (scout && !bot.scout) { send({ type: 'move', ids: [scout.id], x: ax, y: ay }); bot.scout = scout.id; }
          else if (scout && bot.scout && !mine.some((u) => u.id === bot.scout)) bot.scout = 0;
        }
      }
    }

    // 3. production
    let kind = c.strat;
    if (kind === 'adaptive') {
      const cnt = [0, 0, 0]; for (const u of theirs) cnt[u.k]++;
      const big = cnt.indexOf(Math.max(...cnt));
      kind = Math.max(...cnt) === 0 ? 'crab' : ['kite', 'crab', 'skiff'][big]; // counters: kite>crab, crab>skiff, skiff>kite
      if (c.mix) { // aim my composition at the counter-mix of what the enemy fields, counting units already queued
        const have = [0, 0, 0]; for (const u of mine) have[u.k]++; for (const q of w.queues[p]) have[m.KIND[q.kind].id]++;
        const tot = cnt[0] + cnt[1] + cnt[2];
        if (tot > 0) {
          const want = [cnt[1] / tot, cnt[2] / tot, cnt[0] / tot]; // crab counters skiff, skiff counters kite, kite counters crab
          const ht = have[0] + have[1] + have[2] + 1;
          let bestK = 0, bestGap = -9; for (let k = 0; k < 3; k++) { const gap = want[k] - have[k] / ht; if (gap > bestGap) { bestGap = gap; bestK = k; } }
          kind = m.KIND_BY_ID[bestK];
        }
      }
    }
    if (w.queues[p].length < (c.queue || 2) && w.pearls[p] >= m.KIND[kind].cost) send({ type: 'train', kind });

    // 4. attack waves
    const army = mine.filter((u) => u.ord !== 1 || (bot.staged && c.rally));
    const needLow = c.tideAware && army.some((u) => u.k === 0);
    // hard bots only attack when their army outweighs what they can see of the enemy's (cost-weighted)
    const pw = (list) => list.reduce((a, u) => a + m.KIND[m.KIND_BY_ID[u.k]].cost * (u.hp / m.KIND[m.KIND_BY_ID[u.k]].hp), 0);
    const strongEnough = !c.power || pw(army) >= pw(theirs) * c.power || w.tick - (bot.lastAtk || 0) > c.patience;
    if (!threat.length && el && army.length >= c.wave && (!needLow || low) && strongEnough) {
      if (!bot.attacking && c.rally && !bot.staged) { // gather at a staging point first so the wave arrives together
        const sx = Math.round(hx + (el ? (el.x - hx) * 0.18 : 0)), sy = Math.round(hy + (el ? (el.y - hy) * 0.18 : 0));
        send({ type: 'move', ids: army.map((u) => u.id), x: sx, y: sy }); bot.staged = w.tick; bot.stage = [sx, sy];
      } else if (!bot.attacking && c.rally && bot.staged) {
        const near = army.filter((u) => (u.x - bot.stage[0]) ** 2 + (u.y - bot.stage[1]) ** 2 < 4500 * 4500).length;
        if (near >= army.length * 0.85 || w.tick - bot.staged > 450) { bot.staged = 0; bot.lastAtk = w.tick; send({ type: 'amove', ids: army.map((u) => u.id), x: el.x, y: el.y }); bot.attacking = true; }
      } else if (!bot.attacking) { bot.lastAtk = w.tick; send({ type: 'amove', ids: army.map((u) => u.id), x: el.x, y: el.y }); bot.attacking = true; }
    }
    if (bot.attacking && (army.length < Math.max(2, c.wave >> 1) || (c.power && pw(army) < pw(theirs) * 0.6))) {
      bot.attacking = false; bot.lastAtk = w.tick;
      if (mine.length) send({ type: 'amove', ids: mine.map((u) => u.id), x: hx, y: hy });
    }
    if (bot.attacking && el && !c.rally && (w.tick % (c.every * 4) === 0)) send({ type: 'amove', ids: army.map((u) => u.id), x: el.x, y: el.y });
  }
  TL.bot = { PRESET, make, think };
})(globalThis);
