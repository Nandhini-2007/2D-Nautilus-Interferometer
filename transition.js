// Trench Phase - Phase 17: dive transition between screens
const Transition = (() => {
  const OUT = 0.55;   // curtain sweeps down and covers the screen
  const IN = 0.60;    // curtain keeps sliding down and reveals the new scene

  // Depth in meters shown by the counter. 0 = surface (menu).
  const DEPTH = { 1: 1200, 2: 3400 };

  let s = null;       // active transition, or null

  function depth(id) { return DEPTH[id] || 0; }

  function ease(x) {
    x = Math.max(0, Math.min(1, x));
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }

  // opts: { label, sub, from, to, hold, onMid }
  // onMid runs once, while the screen is fully covered. Returns false if busy.
  function start(opts) {
    if (s) return false;
    s = {
      t: 0,
      fired: false,
      label: opts.label || 'DIVING',
      sub: opts.sub || '',
      from: opts.from || 0,
      to: opts.to || 0,
      hold: opts.hold || 1.0,
      onMid: opts.onMid
    };
    return true;
  }

  function busy() { return s !== null; }

  function update(dt) {
    if (!s) return;
    s.t += dt;
    if (!s.fired && s.t >= OUT + s.hold) {
      s.fired = true;
      if (s.onMid) s.onMid();
    }
    if (s.t >= OUT + s.hold + IN) s = null;
  }

  // Wobbly edge so the curtain looks like water, not a hard wipe
  function wave(x, t) {
    return Math.sin(x * 0.02 + t * 6) * 10 + Math.sin(x * 0.047 - t * 4) * 5;
  }

  function draw(ctx, W, H) {
    if (!s) return;
    const t = s.t, hold = s.hold;

    // Curtain covers the band between top and bottom
    let top = 0, bottom = H;
    if (t < OUT) bottom = H * ease(t / OUT);
    else if (t >= OUT + hold) top = H * ease((t - OUT - hold) / IN);

    const wavyTop = top > 0;
    const wavyBottom = bottom < H;

    ctx.save();
    ctx.beginPath();
    for (let x = 0; x <= W; x += 12) {
      const y = top + (wavyTop ? wave(x, t) : 0);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let x = W; x >= 0; x -= 12) {
      ctx.lineTo(x, bottom + (wavyBottom ? wave(x, t) : 0));
    }
    ctx.closePath();
    ctx.fillStyle = '#020a12';
    ctx.fill();
    ctx.clip();

    // rising bubbles sell the feeling of sinking
    ctx.fillStyle = 'rgba(120,220,255,0.18)';
    for (let i = 0; i < 26; i++) {
      const x = (i * 97 + 40) % W;
      const y = H - ((t * 140 + i * 53) % H);
      ctx.beginPath();
      ctx.arc(x, y, 2 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }

    // scrolling depth rulers on both sides
    ctx.strokeStyle = 'rgba(47,137,173,0.6)';
    ctx.lineWidth = 2;
    for (const rx of [110, W - 110]) {
      for (let i = 0; i < 16; i++) {
        const y = ((i * 40 - t * 160) % (H + 40) + (H + 40)) % (H + 40);
        const long = i % 4 === 0;
        ctx.beginPath();
        ctx.moveTo(rx - (long ? 16 : 8), y);
        ctx.lineTo(rx + (long ? 16 : 8), y);
        ctx.stroke();
      }
    }

    // label and depth counter, fading in and out around the covered moment
    const a = Math.max(0, Math.min(1,
      (t - OUT * 0.75) / 0.25,
      (OUT + hold + IN * 0.25 - t) / 0.25));
    if (a > 0) {
      const k = ease((t - OUT) / hold);
      const d = s.from + (s.to - s.from) * k;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(139,233,255,' + a + ')';
      ctx.font = '34px monospace';
      ctx.fillText(s.label, W / 2, H / 2 - 30);
      ctx.fillStyle = 'rgba(255,255,255,' + a + ')';
      ctx.font = '52px monospace';
      ctx.fillText(Math.round(d) + ' m', W / 2, H / 2 + 28);
      ctx.fillStyle = 'rgba(95,184,214,' + a + ')';
      ctx.font = '16px monospace';
      ctx.fillText(s.sub, W / 2, H / 2 + 62);
    }
    ctx.restore();

    // glowing leading edge
    ctx.strokeStyle = 'rgba(107,227,255,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (wavyBottom) {
      for (let x = 0; x <= W; x += 12) {
        const y = bottom + wave(x, t);
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (wavyTop) {
      for (let x = 0; x <= W; x += 12) {
        const y = top + wave(x, t);
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  return { start, busy, update, draw, depth };
})();