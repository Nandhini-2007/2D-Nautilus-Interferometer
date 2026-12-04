// Trench Phase - Phase 10: ripples with per-level config (speed, spawn timing)
const Ripples = (() => {
  const SPEED = 110;        // default speed (px/s)
  const SPAWN_EVERY = 2.6;  // default seconds between ripples
  const FIRST_SPAWN = 1.2;  // default delay before first ripple
  const PACKET = 38;
  const CORE_R = 9;         // collision radius of a ripple's core

  // ---------- PATH HELPERS ----------
  function makePath(points) {
    const cum = [0];
    for (let i = 1; i < points.length; i++) {
      const dx = points[i].x - points[i - 1].x;
      const dy = points[i].y - points[i - 1].y;
      cum.push(cum[i - 1] + Math.hypot(dx, dy));
    }
    return { pts: points, cum, len: cum[cum.length - 1] };
  }

  function pointAt(path, d) {
    d = Math.max(0, Math.min(path.len, d));
    let i = 1;
    while (i < path.cum.length - 1 && path.cum[i] < d) i++;
    const a = path.pts[i - 1], b = path.pts[i];
    const segLen = path.cum[i] - path.cum[i - 1] || 1;
    const f = (d - path.cum[i - 1]) / segLen;
    const dx = (b.x - a.x) / segLen, dy = (b.y - a.y) / segLen;
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, nx: -dy, ny: dx };
  }

  // ---------- SETUP ----------
  function createChannels(rig) {
    const vx = rig.x + rig.length / 2;
    const vent = { x: vx, y: 100 };
    const fork = { x: vx, y: 170 };
    const ax = rig.nodeA.x, bx = rig.nodeB.x;
    const endY = rig.nodeA.y - rig.nodeA.r - 4;
    return {
      vent, fork,
      stem: makePath([vent, fork]),
      armA: makePath([fork, { x: ax, y: fork.y }, { x: ax, y: endY }]),
      armB: makePath([fork, { x: bx, y: fork.y }, { x: bx, y: endY }])
    };
  }

  // cfg (optional): { firstSpawn, spawnEvery, speed }
  function create(rig, cfg) {
    cfg = cfg || {};
    return {
      channels: createChannels(rig),
      list: [],
      spawnTimer: cfg.firstSpawn || FIRST_SPAWN,
      speed: cfg.speed || SPEED,
      spawnEvery: cfg.spawnEvery || SPAWN_EVERY,
      flashes: { A: 0, B: 0 },
      flashOk: { A: false, B: false },
      amp: 1,
      spawned: 0,
      canceled: 0,
      leaked: 0,
      nextId: 1
    };
  }

  function spawn(state) {
    state.list.push({ id: state.nextId++, kind: 'stem', d: 0, amp: 1 });
    state.spawned++;
  }

  // ---------- UPDATE ----------
  // onHit(arm, strength, canceled) is called once per arm collision
  function update(state, dt, interf, rig, onHit) {
    state.flashes.A = Math.max(0, state.flashes.A - dt * 2);
    state.flashes.B = Math.max(0, state.flashes.B - dt * 2);

    state.amp += (interf.residual - state.amp) * Math.min(1, 10 * dt);

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawn(state);
      state.spawnTimer = state.spawnEvery;
    }

    const next = [];
    for (const r of state.list) {
      r.d += state.speed * dt;

      if (r.kind === 'stem') {
        if (r.d >= state.channels.stem.len) {
          const over = r.d - state.channels.stem.len;
          next.push({ id: r.id, kind: 'arm', arm: 'A', d: over, amp: state.amp });
          next.push({ id: r.id, kind: 'arm', arm: 'B', d: over, amp: state.amp });
        } else {
          next.push(r);
        }
        continue;
      }

      r.amp = state.amp;
      const path = r.arm === 'A' ? state.channels.armA : state.channels.armB;
      const node = r.arm === 'A' ? rig.nodeA : rig.nodeB;
      const core = pointAt(path, r.d);

      // circle vs circle: ripple core against node body
      const dx = core.x - node.x, dy = core.y - node.y;
      const reach = node.r + CORE_R;
      const collided = dx * dx + dy * dy <= reach * reach || r.d >= path.len;

      if (collided) {
        const ok = interf.canceled;
        if (r.arm === 'A') {
          if (ok) state.canceled++; else state.leaked++;
        }
        state.flashes[r.arm] = 1;
        state.flashOk[r.arm] = ok;
        if (onHit) onHit(r.arm, state.amp, ok);
      } else {
        next.push(r);
      }
    }
    state.list = next;
  }

  // ---------- DRAWING ----------
  function strokePath(ctx, path) {
    ctx.beginPath();
    ctx.moveTo(path.pts[0].x, path.pts[0].y);
    for (let i = 1; i < path.pts.length; i++) ctx.lineTo(path.pts[i].x, path.pts[i].y);
    ctx.stroke();
  }

  function drawChannels(ctx, state, time) {
    const c = state.channels;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const path of [c.stem, c.armA, c.armB]) {
      ctx.strokeStyle = 'rgba(107,227,255,0.12)';
      ctx.lineWidth = 26;
      strokePath(ctx, path);
      ctx.strokeStyle = '#06202f';
      ctx.lineWidth = 16;
      strokePath(ctx, path);
      ctx.strokeStyle = 'rgba(47,137,173,0.6)';
      ctx.lineWidth = 2;
      ctx.setLineDash([2, 10]);
      ctx.lineDashOffset = -time * 8;
      strokePath(ctx, path);
      ctx.setLineDash([]);
    }

    // Vent
    const pulse = 0.5 + 0.5 * Math.sin(time * 4);
    ctx.fillStyle = 'rgba(255,107,122,' + (0.15 + pulse * 0.15) + ')';
    ctx.beginPath();
    ctx.arc(c.vent.x, c.vent.y, 22 + pulse * 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a0f18';
    ctx.strokeStyle = '#ff6b7a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c.vent.x, c.vent.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff9aa6';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('VENT', c.vent.x + 38, c.vent.y + 4);

    // Fork marker
    ctx.fillStyle = '#2f89ad';
    ctx.beginPath();
    ctx.arc(c.fork.x, c.fork.y, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPacket(ctx, path, r, time) {
    const quiet = r.kind === 'arm' && r.amp <= Interference.THRESHOLD;
    ctx.strokeStyle = quiet ? '#7dffb0' : '#ff6b7a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    let started = false;
    for (let s = -PACKET; s <= PACKET; s += 2) {
      const d = r.d + s;
      if (d < 0 || d > path.len) continue;
      const p = pointAt(path, d);
      const env = Math.pow(Math.cos((s / PACKET) * Math.PI / 2), 2);
      const off = r.amp * 8 * env * Math.sin(s * 0.3 - time * 7);
      const x = p.x + p.nx * off, y = p.y + p.ny * off;
      if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
    }
    ctx.stroke();

    if (r.d >= 0 && r.d <= path.len) {
      const c = pointAt(path, r.d);
      ctx.fillStyle = quiet
        ? 'rgba(125,255,176,0.25)'
        : 'rgba(255,154,166,' + (0.1 + r.amp * 0.25) + ')';
      ctx.beginPath();
      ctx.arc(c.x, c.y, CORE_R, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawRipples(ctx, state, rig, time) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const r of state.list) {
      const path = r.kind === 'stem'
        ? state.channels.stem
        : (r.arm === 'A' ? state.channels.armA : state.channels.armB);
      drawPacket(ctx, path, r, time);
    }

    // Impact rings and labels on nodes
    for (const key of ['A', 'B']) {
      const f = state.flashes[key];
      if (f <= 0) continue;
      const ok = state.flashOk[key];
      const col = ok ? '125,255,176' : '255,107,122';
      const n = key === 'A' ? rig.nodeA : rig.nodeB;

      ctx.strokeStyle = 'rgba(' + col + ',' + f + ')';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r + (1 - f) * 50, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(' + col + ',' + f + ')';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(ok ? 'CANCELED' : 'LEAK!', n.x, n.y - n.r - 18 - (1 - f) * 20);
    }
  }

  return { create, update, drawChannels, drawRipples, pointAt };
})();