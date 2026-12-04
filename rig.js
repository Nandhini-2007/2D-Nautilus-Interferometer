// Trench Phase - Phase 4: interferometer rig (two nodes + rail + splitter marker)
const Rig = (() => {
  // t = splitter position along the rail: 0 = at Node A, 1 = at Node B
  function create(x, y, length) {
    return {
      x, y, length,            // x,y = left end of the rail
      t: 0.5,                  // splitter position (moved in Phase 5)
      glow: 0,                 // brief flash when player acts
      nodeA: { x: x,          y: y, r: 22, label: 'A' },
      nodeB: { x: x + length, y: y, r: 22, label: 'B' }
    };
  }

  // World x position of the splitter
  function splitterX(rig) {
    return rig.x + rig.t * rig.length;
  }

  // Distance from splitter to each node (used for phase math in Phase 8)
  function pathLengths(rig) {
    return { a: rig.t * rig.length, b: (1 - rig.t) * rig.length };
  }

  function update(rig, dt) {
    rig.glow = Math.max(0, rig.glow - dt * 2.5);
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

    // outer pulsing halo
    ctx.fillStyle = 'rgba(107,227,255,' + (0.10 + pulse * 0.12 + glow * 0.3) + ')';
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r + 10 + pulse * 6, 0, Math.PI * 2);
    ctx.fill();

    // body
    ctx.fillStyle = '#0d3a52';
    ctx.strokeStyle = hovered ? '#ffffff' : '#6be3ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // core
    ctx.fillStyle = '#c8f6ff';
    ctx.beginPath();
    ctx.arc(n.x, n.y, 6 + pulse * 2, 0, Math.PI * 2);
    ctx.fill();

    // label
    ctx.fillStyle = '#8be9ff';
    ctx.font = '14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('NODE ' + n.label, n.x, n.y + n.r + 24);
  }

  function drawSplitter(ctx, rig) {
    const sx = splitterX(rig);
    const sy = rig.y;

    // sliding carriage block on the rail
    ctx.fillStyle = '#1b5a7a';
    ctx.fillRect(sx - 16, sy - 10, 32, 20);

    // diamond wave-splitter
    ctx.fillStyle = '#ffd36b';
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
    // rail (outer glow, then core)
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

    // tick marks along the rail (10 divisions)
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
    drawSplitter(ctx, rig);
  }

  return { create, update, draw, splitterX, pathLengths, hitNode };
})();