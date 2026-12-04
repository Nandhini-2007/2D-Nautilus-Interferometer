// Trench Phase - Phase 7: ripples traveling down narrow channels
const Ripples = (() => {
  const SPEED = 110;        // pixels per second
  const SPAWN_EVERY = 2.6;  // seconds between ripples
  const FIRST_SPAWN = 1.2;
  const PACKET = 38;        // half-length of a wave packet in pixels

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

  // Position and normal vector at distance d along a path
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
  // Channels are built from the rig so they always line up with the nodes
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

  function create(rig) {
    return {
      channels: createChannels(rig),
      list: [],
      spawnTimer: FIRST_SPAWN,
      flashes: { A: 0, B: 0 },  // node impact flashes
      spawned: 0,
      arrived: 0,               // ripples that reached a node (counted per arm)
      nextId: 1
    };
  }

  function spawn(state) {
    state.list.push({ id: state.nextId++, kind: 'stem', d: 0, amp: 1 });
    state.spawned++;
  }

  // ---------- UPDATE ----------
  function update(state, dt) {
    state.flashes.A = Math.max(0, state.flashes.A - dt * 2);
    state.flashes.B = Math.max(0, state.flashes.B - dt * 2);

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawn(state);
      state.spawnTimer = SPAWN_EVERY;
    }

    const next = [];
    for (const r of state.list) {
      r.d += SPEED * dt;

      if (r.kind === 'stem') {
        if (r.d >= state.channels.stem.len) {
          // Fork: one ripple becomes two, one per arm
          const over = r.d - state.channels.stem.len;
          next.push({ id: r.id, kind: 'arm', arm: 'A', d: over, amp: r.amp });
          next.push({ id: r.id, kind: 'arm', arm: 'B', d: over, amp: r.amp });
        } else {
          next.push(r);
        }
      } else {
        const path = r.arm === 'A' ? state.channels.armA : state.channels.armB;
        if (r.d >= path.len) {
          state.arrived++;
          state.flashes[r.arm] = 1;
        } else {
          next.push(r);
        }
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

  // Draw BEFORE the rig so chambers sit on top of the channel ends
  function drawChannels(ctx, state, time) {
    const c = state.channels;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const path of [c.stem, c.armA, c.armB]) {
      ctx.strokeStyle = 'rgba(107,227,255,0.12)'; // outer glow
      ctx.lineWidth = 26;
      strokePath(ctx, path);
      ctx.strokeStyle = '#06202f';                // narrow channel floor
      ctx.lineWidth = 16;
      strokePath(ctx, path);
      ctx.strokeStyle = 'rgba(47,137,173,0.6)';   // channel walls
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.setLineDash([2, 10]);
      ctx.lineDashOffset = -time * 8;
      ctx.moveTo(path.pts[0].x, path.pts[0].y);
      for (let i = 1; i < path.pts.length; i++) ctx.lineTo(path.pts[i].x, path.pts[i].y);
      ctx.stroke();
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
    ctx.strokeStyle = '#ff6b7a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    let started = false;
    for (let s = -PACKET; s <= PACKET; s += 2) {
      const d = r.d + s;
      if (d < 0 || d > path.len) continue;
      const p = pointAt(path, d);
      const env = Math.pow(Math.cos((s / PACKET) * Math.PI / 2), 2); // soft edges
      const off = r.amp * 8 * env * Math.sin(s * 0.3 - time * 7);
      const x = p.x + p.nx * off, y = p.y + p.ny * off;
      if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // glowing core
    if (r.d >= 0 && r.d <= path.len) {
      const c = pointAt(path, r.d);
      ctx.fillStyle = 'rgba(255,154,166,0.35)';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Draw AFTER the rig so ripples are visible on top
  function drawRipples(ctx, state, rig, time) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const r of state.list) {
      const path = r.kind === 'stem'
        ? state.channels.stem
        : (r.arm === 'A' ? state.channels.armA : state.channels.armB);
      drawPacket(ctx, path, r, time);
    }

    // Impact rings on nodes
    for (const key of ['A', 'B']) {
      const f = state.flashes[key];
      if (f <= 0) continue;
      const n = key === 'A' ? rig.nodeA : rig.nodeB;
      ctx.strokeStyle = 'rgba(255,107,122,' + f + ')';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r + (1 - f) * 50, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  return { create, update, drawChannels, drawRipples, pointAt };
})();