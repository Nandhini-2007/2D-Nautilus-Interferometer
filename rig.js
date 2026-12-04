// Trench Phase - Phase 6: friction chambers
const Rig = (() => {
  const T_MIN = 0.05;
  const T_MAX = 0.95;
  const GRAB_RADIUS = 34;
  const MAX_SPEED = 1.5;       // rail fractions per second
  const TOGGLE_COOLDOWN = 0.6; // seconds between flips
  const CHAMBER_COUNT = 4;

  // Physics per chamber state
  const PHYS = {
    high: { damping: 14.0, accel: 5.0 },  // slow, stops fast
    zero: { damping: 0.35, accel: 0.9 }   // glides, barely slows
  };

  function create(x, y, length) {
    const chambers = [];
    for (let i = 0; i < CHAMBER_COUNT; i++) {
      chambers.push({
        t0: i / CHAMBER_COUNT,
        t1: (i + 1) / CHAMBER_COUNT,
        state: i % 2 === 0 ? 'high' : 'zero'   // alternating
      });
    }
    return {
      x, y, length,
      t: 0.5,
      v: 0,
      damping: PHYS.high.damping,
      accel: PHYS.high.accel,
      grabbed: false,
      dragV: 0,
      chambers,
      toggleCd: 0,
      flip: 0,               // flash timer after flipping
      glow: 0,
      nodeA: { x: x,          y: y, r: 22, label: 'A' },
      nodeB: { x: x + length, y: y, r: 22, label: 'B' }
    };
  }

  function splitterX(rig) { return rig.x + rig.t * rig.length; }

  function pathLengths(rig) {
    return { a: rig.t * rig.length, b: (1 - rig.t) * rig.length };
  }

  function chamberAt(rig, t) {
    const i = Math.max(0, Math.min(CHAMBER_COUNT - 1, Math.floor(t * CHAMBER_COUNT)));
    return rig.chambers[i];
  }

  // Flip every chamber: high <-> zero. Returns true if it worked.
  function toggle(rig) {
    if (rig.toggleCd > 0) return false;
    for (const c of rig.chambers) c.state = c.state === 'high' ? 'zero' : 'high';
    rig.toggleCd = TOGGLE_COOLDOWN;
    rig.flip = 1;
    rig.glow = 1;
    return true;
  }

  function nearSplitter(rig, mx, my) {
    const dx = mx - splitterX(rig), dy = my - rig.y;
    return dx * dx + dy * dy <= GRAB_RADIUS * GRAB_RADIUS;
  }

  function update(rig, dt, axis, mouse) {
    rig.glow = Math.max(0, rig.glow - dt * 2.5);
    rig.flip = Math.max(0, rig.flip - dt * 2.0);
    rig.toggleCd = Math.max(0, rig.toggleCd - dt);

    // Physics come from the chamber the splitter is currently in
    const phys = PHYS[chamberAt(rig, rig.t).state];
    const blend = Math.min(1, 12 * dt);
    rig.damping += (phys.damping - rig.damping) * blend;
    rig.accel += (phys.accel - rig.accel) * blend;

    // --- mouse drag ---
    const wasGrabbed = rig.grabbed;
    if (mouse.clicked && nearSplitter(rig, mouse.x, mouse.y)) rig.grabbed = true;
    if (!mouse.down) rig.grabbed = false;

    if (rig.grabbed) {
      const before = rig.t;
      const target = (mouse.x - rig.x) / rig.length;
      rig.t += (target - rig.t) * Math.min(1, 18 * dt);
      const inst = (rig.t - before) / dt;
      rig.dragV += (inst - rig.dragV) * Math.min(1, 10 * dt); // smoothed throw speed
      rig.v = 0;
    } else {
      if (wasGrabbed) rig.v = rig.dragV; // throw on release
      rig.dragV = 0;
      rig.v += axis * rig.accel * dt;
      rig.v -= rig.v * rig.damping * dt;
      rig.v = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, rig.v));
      rig.t += rig.v * dt;
    }

    // --- rail ends: bounce in zero friction, stop in high friction ---
    const endState = chamberAt(rig, Math.max(T_MIN, Math.min(T_MAX, rig.t))).state;
    if (rig.t < T_MIN) { rig.t = T_MIN; rig.v = endState === 'zero' ? Math.abs(rig.v) * 0.6 : 0; }
    if (rig.t > T_MAX) { rig.t = T_MAX; rig.v = endState === 'zero' ? -Math.abs(rig.v) * 0.6 : 0; }
  }

  function hitNode(rig, mx, my) {
    for (const n of [rig.nodeA, rig.nodeB]) {
      const dx = mx - n.x, dy = my - n.y;
      if (dx * dx + dy * dy <= n.r * n.r) return n;
    }
    return null;
  }

  // ---------- DRAWING ----------
  function drawChambers(ctx, rig, time) {
    const top = rig.y - 70, h = 140;
    for (const c of rig.chambers) {
      const x0 = rig.x + c.t0 * rig.length;
      const x1 = rig.x + c.t1 * rig.length;
      const w = x1 - x0;
      const high = c.state === 'high';
      const flash = rig.flip * 0.25;

      ctx.fillStyle = high
        ? 'rgba(255,170,60,' + (0.10 + flash) + ')'
        : 'rgba(80,220,255,' + (0.08 + flash) + ')';
      ctx.fillRect(x0 + 2, top, w - 4, h);

      ctx.strokeStyle = high ? 'rgba(255,170,60,0.55)' : 'rgba(80,220,255,0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x0 + 2, top, w - 4, h);

      ctx.save();
      ctx.beginPath();
      ctx.rect(x0 + 2, top, w - 4, h);
      ctx.clip();
      if (high) {
        // dense hatch = "sticky"
        ctx.strokeStyle = 'rgba(255,170,60,0.22)';
        ctx.lineWidth = 1;
        for (let k = -h; k < w; k += 12) {
          ctx.beginPath();
          ctx.moveTo(x0 + k, top + h);
          ctx.lineTo(x0 + k + h, top);
          ctx.stroke();
        }
      } else {
        // flowing horizontal lines = "slippery"
        ctx.strokeStyle = 'rgba(80,220,255,0.25)';
        ctx.lineWidth = 1;
        for (let row = 0; row < 6; row++) {
          const yy = top + 20 + row * 20;
          const off = (time * 60 + row * 25) % 40;
          ctx.beginPath();
          for (let k = -40; k < w; k += 40) {
            ctx.moveTo(x0 + k + off, yy);
            ctx.lineTo(x0 + k + off + 20, yy);
          }
          ctx.stroke();
        }
      }
      ctx.restore();

      ctx.fillStyle = high ? '#ffb347' : '#6be3ff';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(high ? 'HIGH FRICTION' : 'ZERO FRICTION', (x0 + x1) / 2, top + h - 8);
    }
  }

  function drawNode(ctx, n, time, hovered, glow) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 3 + (n.label === 'B' ? Math.PI : 0));

    ctx.fillStyle = 'rgba(107,227,255,' + (0.10 + pulse * 0.12 + glow * 0.3) + ')';
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r + 10 + pulse * 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0d3a52';
    ctx.strokeStyle = hovered ? '#ffffff' : '#6be3ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#c8f6ff';
    ctx.beginPath();
    ctx.arc(n.x, n.y, 6 + pulse * 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#8be9ff';
    ctx.font = '14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('NODE ' + n.label, n.x, n.y + n.r + 24);
  }

  function drawSplitter(ctx, rig, hover) {
    const sx = splitterX(rig);
    const sy = rig.y;
    const active = rig.grabbed || hover;

    const trail = Math.min(80, Math.abs(rig.v) * rig.length * 0.15);
    if (trail > 2) {
      ctx.fillStyle = 'rgba(255,211,107,0.25)';
      const dir = rig.v > 0 ? -1 : 1;
      ctx.fillRect(Math.min(sx, sx + dir * trail), sy - 6, trail, 12);
    }

    ctx.fillStyle = '#1b5a7a';
    ctx.fillRect(sx - 16, sy - 10, 32, 20);

    ctx.fillStyle = active ? '#fff0b3' : '#ffd36b';
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 22);
    ctx.lineTo(sx + 14, sy);
    ctx.lineTo(sx, sy + 22);
    ctx.lineTo(sx - 14, sy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd36b';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SPLITTER', sx, sy - 32);
  }

  function draw(ctx, rig, time, mouse) {
    drawChambers(ctx, rig, time);

    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(107,227,255,0.18)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(rig.x, rig.y);
    ctx.lineTo(rig.x + rig.length, rig.y);
    ctx.stroke();

    ctx.strokeStyle = '#2f89ad';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(rig.x, rig.y);
    ctx.lineTo(rig.x + rig.length, rig.y);
    ctx.stroke();

    ctx.strokeStyle = '#1d5e7a';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 10; i++) {
      const tx = rig.x + (rig.length * i) / 10;
      ctx.beginPath();
      ctx.moveTo(tx, rig.y + 12);
      ctx.lineTo(tx, rig.y + (i % 5 === 0 ? 24 : 18));
      ctx.stroke();
    }

    const hover = mouse ? hitNode(rig, mouse.x, mouse.y) : null;
    drawNode(ctx, rig.nodeA, time, hover === rig.nodeA, rig.glow);
    drawNode(ctx, rig.nodeB, time, hover === rig.nodeB, rig.glow);
    drawSplitter(ctx, rig, mouse ? nearSplitter(rig, mouse.x, mouse.y) : false);
  }

  return {
    create, update, draw, toggle, chamberAt,
    splitterX, pathLengths, hitNode, nearSplitter
  };
})();