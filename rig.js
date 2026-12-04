// Trench Phase - Phase 5: splitter movement (keys + mouse drag)
const Rig = (() => {
  const T_MIN = 0.05;      // splitter can't sit exactly on a node
  const T_MAX = 0.95;
  const ACCEL = 4.0;       // push strength (rail fractions per second^2)
  const GRAB_RADIUS = 34;  // pixels around splitter that you can click

  // t = splitter position along the rail: 0 = at Node A, 1 = at Node B
  function create(x, y, length) {
    return {
      x, y, length,
      t: 0.5,
      v: 0,                  // splitter velocity (rail fractions per second)
      damping: 6.0,          // slowing force (Phase 6 swaps this per chamber)
      grabbed: false,        // true while the mouse is dragging the splitter
      glow: 0,
      nodeA: { x: x,          y: y, r: 22, label: 'A' },
      nodeB: { x: x + length, y: y, r: 22, label: 'B' }
    };
  }

  function splitterX(rig) {
    return rig.x + rig.t * rig.length;
  }

  function pathLengths(rig) {
    return { a: rig.t * rig.length, b: (1 - rig.t) * rig.length };
  }

  function nearSplitter(rig, mx, my) {
    const dx = mx - splitterX(rig), dy = my - rig.y;
    return dx * dx + dy * dy <= GRAB_RADIUS * GRAB_RADIUS;
  }

  // axis: -1, 0, +1 from keyboard. mouse: Input.mouse
  function update(rig, dt, axis, mouse) {
    rig.glow = Math.max(0, rig.glow - dt * 2.5);

    // --- start / stop mouse drag ---
    if (mouse.clicked && nearSplitter(rig, mouse.x, mouse.y)) rig.grabbed = true;
    if (!mouse.down) rig.grabbed = false;

    if (rig.grabbed) {
      // Follow the cursor smoothly
      const target = (mouse.x - rig.x) / rig.length;
      rig.t += (target - rig.t) * Math.min(1, 18 * dt);
      rig.v = 0;
    } else {
      // Keyboard push + damping
      rig.v += axis * ACCEL * dt;
      rig.v -= rig.v * rig.damping * dt;
      rig.t += rig.v * dt;
    }

    // --- clamp to rail ends ---
    if (rig.t < T_MIN) { rig.t = T_MIN; rig.v = 0; }
    if (rig.t > T_MAX) { rig.t = T_MAX; rig.v = 0; }
  }

  function hitNode(rig, mx, my) {
    for (const n of [rig.nodeA, rig.nodeB]) {
      const dx = mx - n.x, dy = my - n.y;
      if (dx * dx + dy * dy <= n.r * n.r) return n;
    }
    return null;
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

    // motion trail: stretches behind the splitter when moving fast
    const trail = Math.min(60, Math.abs(rig.v) * rig.length * 0.12);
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

  return { create, update, draw, splitterX, pathLengths, hitNode, nearSplitter };
})();