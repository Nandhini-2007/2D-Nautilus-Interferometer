// Trench Phase - Phase 12: particles and visual effects
const Fx = (() => {
  const MAX_PARTS = 450;
  const MAX_RINGS = 40;
  const KEY = 'trenchPhaseFx';

  let on = true;
  try { on = localStorage.getItem(KEY) !== '0'; } catch (e) { /* ignore */ }

  let parts = [];
  let rings = [];

  function isOn() { return on; }
  function clear() { parts = []; rings = []; }

  function toggle() {
    on = !on;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* ignore */ }
    if (!on) clear();
  }

  // F toggles effects
  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'f' && !e.repeat) toggle();
  });

  // ---------- CORE ----------
  function add(p) {
    if (!on) return;
    if (parts.length >= MAX_PARTS) parts.shift();
    parts.push(p);
  }

  // o: { n, color:'r,g,b', speed, dir, spread, life, size, kind, rise, drag }
  // rise > 0 floats up, rise < 0 falls. kind: dot | bubble | spark | plus | conf
  function burst(x, y, o) {
    const n = o.n || 10;
    for (let i = 0; i < n; i++) {
      const a = o.dir === undefined
        ? Math.random() * Math.PI * 2
        : o.dir + (Math.random() - 0.5) * (o.spread || Math.PI * 2);
      const sp = (o.speed || 80) * (0.4 + Math.random() * 0.8);
      const life = (o.life || 0.8) * (0.7 + Math.random() * 0.6);
      add({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life, max: life,
        size: (o.size || 3) * (0.6 + Math.random() * 0.8),
        color: o.color || '125,255,176',
        kind: o.kind || 'dot',
        rise: o.rise || 0,
        drag: o.drag === undefined ? 1.5 : o.drag,
        rot: Math.random() * 6.28,
        spin: (Math.random() - 0.5) * 8
      });
    }
  }

  function ring(x, y, o) {
    if (!on) return;
    if (rings.length >= MAX_RINGS) rings.shift();
    rings.push({
      x, y,
      r0: o.r0 || 8,
      r1: o.r1 || 60,
      life: o.life || 0.5,
      max: o.life || 0.5,
      color: o.color || '125,255,176',
      w: o.w || 3
    });
  }

  function update(dt) {
    for (const p of parts) {
      p.life -= dt;
      const k = Math.max(0, 1 - p.drag * dt);
      p.vx *= k;
      p.vy *= k;
      p.vy -= p.rise * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
    }
    parts = parts.filter((p) => p.life > 0);

    for (const r of rings) r.life -= dt;
    rings = rings.filter((r) => r.life > 0);
  }

  // top = false draws everything except confetti; top = true draws only confetti.
  // (Confetti is drawn last so it shows over the win panel.)
  function draw(ctx, top) {
    if (!on) return;

    if (!top) {
      for (const r of rings) {
        const a = r.life / r.max;
        const rad = r.r0 + (r.r1 - r.r0) * (1 - a);
        ctx.strokeStyle = 'rgba(' + r.color + ',' + (a * 0.9) + ')';
        ctx.lineWidth = r.w * a + 0.5;
        ctx.beginPath();
        ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.lineCap = 'round';
    for (const p of parts) {
      const isConf = p.kind === 'conf';
      if (isConf !== !!top) continue;

      const a = Math.max(0, p.life / p.max);
      const col = 'rgba(' + p.color + ',' + a + ')';

      if (p.kind === 'bubble') {
        ctx.strokeStyle = 'rgba(' + p.color + ',' + (a * 0.85) + ')';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 + (1 - a) * 0.6), 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'spark') {
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(1, p.size * 0.7);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05);
        ctx.stroke();
      } else if (p.kind === 'plus') {
        const s = p.size * 1.6;
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x - s, p.y); ctx.lineTo(p.x + s, p.y);
        ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x, p.y + s);
        ctx.stroke();
      } else if (isConf) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = col;
        ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size);
        ctx.restore();
      } else {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // ---------- EFFECT RECIPES ----------
  // A ripple was canceled at a node
  function cancelAt(node) {
    burst(node.x, node.y, { n: 14, color: '125,255,176', speed: 95, life: 0.9,
                            size: 4, kind: 'bubble', rise: 50 });
    burst(node.x, node.y, { n: 8, color: '160,240,255', speed: 120, life: 0.5,
                            size: 2.5, kind: 'dot' });
    ring(node.x, node.y, { r0: node.r, r1: node.r + 55, life: 0.5, color: '125,255,176' });
  }

  // A ripple leaked through and hit a node
  function leakAt(node) {
    burst(node.x, node.y, { n: 18, color: '255,107,122', speed: 170, life: 0.7,
                            size: 3, kind: 'spark', rise: -140, drag: 0.8 });
    burst(node.x, node.y, { n: 6, color: '255,190,120', speed: 90, life: 0.5,
                            size: 3, kind: 'dot' });
    ring(node.x, node.y, { r0: node.r, r1: node.r + 70, life: 0.45,
                           color: '255,90,110', w: 4 });
  }

  // The splitter just locked onto a sweet spot
  function lockAt(x, y) {
    ring(x, y, { r0: 14, r1: 62, life: 0.5, color: '255,211,107', w: 3 });
    burst(x, y, { n: 9, color: '255,225,140', speed: 80, life: 0.6, size: 2.5, kind: 'dot' });
  }

  // Chambers flipped. High friction = amber, zero friction = cyan.
  function flipAt(x, y, high) {
    const c = high ? '255,170,60' : '80,220,255';
    ring(x, y, { r0: 10, r1: 130, life: 0.55, color: c, w: 4 });
    burst(x, y, { n: 12, color: c, speed: 150, dir: 0, spread: 0.35,
                  life: 0.45, size: 2.5, kind: 'spark', drag: 3 });
    burst(x, y, { n: 12, color: c, speed: 150, dir: Math.PI, spread: 0.35,
                  life: 0.45, size: 2.5, kind: 'spark', drag: 3 });
  }

  // The vent fired a new ripple
  function ventPuff(x, y) {
    burst(x, y, { n: 8, color: '255,154,166', speed: 55, dir: -Math.PI / 2,
                  spread: 1.3, life: 0.8, size: 3.5, kind: 'bubble', rise: 30 });
    ring(x, y, { r0: 10, r1: 34, life: 0.35, color: '255,107,122', w: 2 });
  }

  // Wake behind every ripple (call each frame)
  function trails(ripples, dt) {
    if (!on) return;
    const c = ripples.channels;
    for (const r of ripples.list) {
      const path = r.kind === 'stem' ? c.stem : (r.arm === 'A' ? c.armA : c.armB);
      if (r.d < 0 || r.d > path.len) continue;
      if (Math.random() > dt * 45) continue;
      const p = Ripples.pointAt(path, r.d);
      const quiet = r.kind === 'arm' && r.amp <= Interference.THRESHOLD;
      add({
        x: p.x + (Math.random() - 0.5) * 6,
        y: p.y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 14,
        vy: (Math.random() - 0.5) * 14,
        life: 0.5, max: 0.5,
        size: 2.2,
        color: quiet ? '125,255,176' : '255,107,122',
        kind: 'dot', rise: 0, drag: 1, rot: 0, spin: 0
      });
    }
  }

  // Sparkles streaming off a fast-moving splitter (call each frame)
  function splitterTrail(x, y, speed, high, dt) {
    if (!on || speed < 0.2) return;
    if (Math.random() > dt * speed * 40) return;
    add({
      x: x + (Math.random() - 0.5) * 14,
      y: y + 18 + Math.random() * 6,
      vx: (Math.random() - 0.5) * 20,
      vy: 20 + Math.random() * 20,
      life: 0.45, max: 0.45,
      size: 2.2,
      color: high ? '255,190,100' : '120,230,255',
      kind: 'dot', rise: 0, drag: 2, rot: 0, spin: 0
    });
  }

  // Debris falling around the splitter inside a crush core (call each frame)
  function crushAt(x, y, level, dt) {
    if (!on || level <= 0) return;
    if (Math.random() > dt * level * 50) return;
    add({
      x: x + (Math.random() - 0.5) * 70,
      y: y - 70 - Math.random() * 20,
      vx: (Math.random() - 0.5) * 20,
      vy: 80 + Math.random() * 60,
      life: 0.7, max: 0.7,
      size: 2.5 + Math.random() * 2,
      color: '190,150,255',
      kind: 'dot', rise: -200, drag: 0.5, rot: 0, spin: 0
    });
  }

  // Green plus signs rising from the hull bar
  function repairAt(x, y) {
    burst(x, y, { n: 8, color: '125,255,176', speed: 50, dir: -Math.PI / 2,
                  spread: 1.8, life: 1.0, size: 3, kind: 'plus', rise: 40 });
  }

  // Victory confetti from above the screen
  function confetti(W) {
    if (!on) return;
    const palette = ['255,211,107', '125,255,176', '107,227,255', '255,154,166', '190,150,255'];
    for (let i = 0; i < 130; i++) {
      const life = 2.2 + Math.random() * 1.6;
      add({
        x: Math.random() * W,
        y: -10 - Math.random() * 120,
        vx: (Math.random() - 0.5) * 90,
        vy: 80 + Math.random() * 120,
        life, max: life,
        size: 3 + Math.random() * 3,
        color: palette[i % palette.length],
        kind: 'conf', rise: -30, drag: 0.4,
        rot: Math.random() * 6.28,
        spin: (Math.random() - 0.5) * 10
      });
    }
  }

  return {
    isOn, clear, update, draw,
    cancelAt, leakAt, lockAt, flipAt, ventPuff,
    trails, splitterTrail, crushAt, repairAt, confetti
  };
})();