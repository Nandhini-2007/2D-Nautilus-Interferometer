// Trench Phase - Phase 15: hull, damage, hit feedback, and pressure crush
const Damage = (() => {
  const MAX_HP = 100;
  const CRUSH_RATE = 8;   // hull points per second at full crush

  const CRACK_ANGLES = [0.4, 2.1, 3.6, 5.0, 1.2, 4.4];

  function create() {
    return {
      hp: MAX_HP,
      max: MAX_HP,
      hurt: 0,
      shake: 0,
      nodeHurt: { A: 0, B: 0 },
      popups: [],
      taken: 0,
      crushAcc: 0     // fractional crush damage waiting to become whole points
    };
  }

  // Damage from a leaked ripple hitting a node
  function hit(d, arm, strength, x, y) {
    const dmg = Math.round(4 + 8 * strength);
    d.hp = Math.max(0, d.hp - dmg);
    d.taken += dmg;
    d.hurt = 1;
    d.shake = 1;
    d.nodeHurt[arm] = 1;
    d.popups.push({ x, y: y - 40, text: '-' + dmg, life: 1 });
    return dmg;
  }

  // Slow damage from a depth gradient. level = 0..1 (how deep in the crush core)
  function crush(d, dt, level) {
    if (level <= 0) return;
    d.crushAcc += CRUSH_RATE * level * dt;
    const whole = Math.floor(d.crushAcc);
    if (whole >= 1) {
      d.crushAcc -= whole;
      const dmg = Math.min(whole, d.hp);
      d.hp -= dmg;
      d.taken += dmg;
    }
    d.hurt = Math.max(d.hurt, 0.35 * level);   // gentle red edge, no screen shake
  }

  function update(d, dt) {
    d.hurt = Math.max(0, d.hurt - dt * 1.8);
    d.shake = Math.max(0, d.shake - dt * 3.5);
    d.nodeHurt.A = Math.max(0, d.nodeHurt.A - dt * 3);
    d.nodeHurt.B = Math.max(0, d.nodeHurt.B - dt * 3);
    for (const p of d.popups) { p.life -= dt * 0.9; p.y -= 30 * dt; }
    d.popups = d.popups.filter((p) => p.life > 0);
  }

  function dead(d) { return d.hp <= 0; }

  function applyShake(ctx, d, time) {
    if (d.shake > 0) {
      ctx.translate(Math.sin(time * 90) * 7 * d.shake, Math.cos(time * 77) * 7 * d.shake);
    }
  }

  function drawCracks(ctx, d, rig) {
    const frac = 1 - d.hp / d.max;
    if (frac >= 0.15) {
      const count = Math.min(CRACK_ANGLES.length, Math.ceil(frac * CRACK_ANGLES.length));
      for (const n of [rig.nodeA, rig.nodeB]) {
        ctx.strokeStyle = 'rgba(255,107,122,0.9)';
        ctx.lineWidth = 2;
        for (let i = 0; i < count; i++) {
          const a = CRACK_ANGLES[i];
          const x0 = n.x + Math.cos(a) * n.r;
          const y0 = n.y + Math.sin(a) * n.r;
          const x1 = n.x + Math.cos(a + 0.25) * (n.r * 0.35);
          const y1 = n.y + Math.sin(a + 0.25) * (n.r * 0.35);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo((x0 + x1) / 2 + 3, (y0 + y1) / 2 - 3);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
      }
    }
    for (const key of ['A', 'B']) {
      const f = d.nodeHurt[key];
      if (f <= 0) continue;
      const n = key === 'A' ? rig.nodeA : rig.nodeB;
      ctx.fillStyle = 'rgba(255,60,80,' + (f * 0.55) + ')';
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r + 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPopups(ctx, d) {
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    for (const p of d.popups) {
      ctx.fillStyle = 'rgba(255,107,122,' + Math.min(1, p.life * 1.5) + ')';
      ctx.fillText(p.text, p.x, p.y);
    }
  }

  function drawVignette(ctx, d, W, H, time) {
    const low = d.hp / d.max < 0.3 ? 0.12 + 0.08 * Math.sin(time * 6) : 0;
    const a = Math.max(d.hurt * 0.45, low);
    if (a <= 0.01) return;
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85);
    g.addColorStop(0, 'rgba(255,0,40,0)');
    g.addColorStop(1, 'rgba(255,0,40,' + a + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function drawBar(ctx, d, x, y, w, h) {
    const f = d.hp / d.max;
    ctx.fillStyle = '#12394d';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = f > 0.6 ? '#7dffb0' : f > 0.3 ? '#ffb347' : '#ff6b7a';
    ctx.fillRect(x, y, w * f, h);
    ctx.strokeStyle = '#2f89ad';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#8be9ff';
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('HULL ' + d.hp + '/' + d.max, x + w, y - 5);
  }

  return {
    create, hit, crush, update, dead,
    applyShake, drawCracks, drawPopups, drawVignette, drawBar
  };
})();