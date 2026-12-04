// Trench Phase - Phase 15: gradients push the splitter and crush the hull
const Gradients = (() => {
  const TOP = 125;      // band top (px)
  const BOTTOM = 480;   // band bottom (px)
  const T_MIN = 0.05;   // same rail limits as rig.js
  const T_MAX = 0.95;
  const CRUSH_START = 0.5;  // depth at which crushing begins (inner half of band)

  function place(g, time) {
    const ang = (2 * Math.PI * time) / g.period + g.phase;
    g.t = g.center + g.range * Math.sin(ang);
    // velocity in rail fractions per second
    g.vel = g.range * Math.cos(ang) * (2 * Math.PI) / g.period;
  }

  function create(list) {
    const state = { time: 0, list: [] };
    for (const c of list || []) {
      const g = {
        center: c.center,
        range: c.range,
        width: c.width,
        period: c.period,
        phase: c.phase || 0,
        t: c.center,
        vel: 0
      };
      place(g, 0);
      state.list.push(g);
    }
    return state;
  }

  function update(state, dt) {
    state.time += dt;
    for (const g of state.list) place(g, state.time);
  }

  // Is rail position t inside a band? Returns { g, depth } or null.
  function at(state, t) {
    let best = null;
    for (const g of state.list) {
      const half = g.width / 2;
      const d = Math.abs(t - g.t);
      if (d <= half) {
        const depth = 1 - d / half;
        if (!best || depth > best.depth) best = { g, depth };
      }
    }
    return best;
  }

  // Push the splitter. Call right AFTER Rig.update.
  // high = true when the splitter is in a high-friction chamber.
  // Returns { crush (0..1), grip (0..1) } so the game can apply damage and show the HUD.
  function apply(rig, dt, zone, high) {
    if (!zone) return { crush: 0, grip: 0 };

    const g = zone.g;
    const grip = high ? 0.3 : 1.0;                 // amber rooms resist the current
    const away = rig.t >= g.t ? 1 : -1;            // which side of the band center
    const target = g.vel + away * 0.12;            // ride the band + shove off the core

    if (rig.grabbed) {
      // Holding the splitter with the mouse: the band still drags it, but weakly
      rig.t += target * zone.depth * 0.5 * grip * dt;
    } else {
      rig.v += (target - rig.v) * 3.5 * zone.depth * grip * dt;
    }
    rig.t = Math.max(T_MIN, Math.min(T_MAX, rig.t));

    const crush = zone.depth > CRUSH_START ? (zone.depth - CRUSH_START) / (1 - CRUSH_START) : 0;
    return { crush, grip };
  }

  // Draw AFTER the channels and BEFORE the rig
  function draw(ctx, state, rig, time) {
    for (const g of state.list) {
      const px = rig.x + g.t * rig.length;
      const w = g.width * rig.length;
      const x0 = px - w / 2, x1 = px + w / 2;
      const h = BOTTOM - TOP;

      const grad = ctx.createLinearGradient(x0, 0, x1, 0);
      grad.addColorStop(0, 'rgba(120,80,255,0)');
      grad.addColorStop(0.5, 'rgba(70,30,170,0.5)');
      grad.addColorStop(1, 'rgba(120,80,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x0, TOP, w, h);

      // darker crush core (the inner half where hull damage happens)
      const cw = w * (1 - CRUSH_START);
      ctx.fillStyle = 'rgba(40,10,110,0.35)';
      ctx.fillRect(px - cw / 2, TOP, cw, h);

      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, TOP, w, h);
      ctx.clip();
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let col = -1; col <= 1; col++) {
        const cx = px + col * w * 0.26;
        for (let i = 0; i < 9; i++) {
          const y = TOP + ((time * 70 + i * (h / 9)) % h);
          const fade = Math.sin(((y - TOP) / h) * Math.PI);
          ctx.strokeStyle = 'rgba(190,160,255,' + (0.15 + 0.5 * fade) + ')';
          ctx.beginPath();
          ctx.moveTo(cx - 12, y - 7);
          ctx.lineTo(cx, y + 3);
          ctx.lineTo(cx + 12, y - 7);
          ctx.stroke();
        }
      }
      ctx.restore();

      ctx.strokeStyle = 'rgba(170,130,255,0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -time * 20;
      ctx.beginPath();
      ctx.moveTo(x0, TOP); ctx.lineTo(x0, BOTTOM);
      ctx.moveTo(x1, TOP); ctx.lineTo(x1, BOTTOM);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#c9b3ff';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      const label = g.vel > 0.005 ? 'DEPTH GRADIENT >>'
                  : g.vel < -0.005 ? '<< DEPTH GRADIENT' : 'DEPTH GRADIENT';
      ctx.fillText(label, px, TOP - 8);
    }
  }

  // Ring around the splitter: violet in a band, red and pulsing when crushing
  function drawZoneRing(ctx, zone, sx, sy, time, crushing) {
    if (!zone) return;
    const col = crushing ? '255,90,110' : '190,150,255';
    ctx.strokeStyle = 'rgba(' + col + ',' + (0.5 + 0.4 * zone.depth) + ')';
    ctx.lineWidth = crushing ? 4 : 3;
    const r = 40 - zone.depth * 6 + Math.sin(time * (crushing ? 18 : 10)) * 2;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  return { create, update, at, apply, draw, drawZoneRing };
})();