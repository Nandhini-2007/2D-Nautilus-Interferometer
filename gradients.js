// Trench Phase - Phase 14: moving crushing depth gradients
const Gradients = (() => {
  const TOP = 125;      // band top (px)
  const BOTTOM = 480;   // band bottom (px)

  // Place one band for a given time. t = center position along the rail (0..1)
  function place(g, time) {
    const ang = (2 * Math.PI * time) / g.period + g.phase;
    g.t = g.center + g.range * Math.sin(ang);
    // velocity in rail fractions per second (used by Phase 15)
    g.vel = g.range * Math.cos(ang) * (2 * Math.PI) / g.period;
  }

  // list = array of configs from Levels: { center, range, width, period, phase }
  function create(list) {
    const state = { time: 0, list: [] };
    for (const c of list || []) {
      const g = {
        center: c.center,
        range: c.range,
        width: c.width,       // band width as a fraction of the rail
        period: c.period,     // seconds for one full swing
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
  // depth: 0 at the edge, 1 at the center. Deepest band wins.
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

  // Draw AFTER the channels and BEFORE the rig so the rig stays readable on top
  function draw(ctx, state, rig, time) {
    for (const g of state.list) {
      const px = rig.x + g.t * rig.length;
      const w = g.width * rig.length;
      const x0 = px - w / 2, x1 = px + w / 2;
      const h = BOTTOM - TOP;

      // soft pressure body
      const grad = ctx.createLinearGradient(x0, 0, x1, 0);
      grad.addColorStop(0, 'rgba(120,80,255,0)');
      grad.addColorStop(0.5, 'rgba(70,30,170,0.5)');
      grad.addColorStop(1, 'rgba(120,80,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x0, TOP, w, h);

      // crushing chevrons falling downward, clipped to the band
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

      // dashed warning edges
      ctx.strokeStyle = 'rgba(170,130,255,0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -time * 20;
      ctx.beginPath();
      ctx.moveTo(x0, TOP); ctx.lineTo(x0, BOTTOM);
      ctx.moveTo(x1, TOP); ctx.lineTo(x1, BOTTOM);
      ctx.stroke();
      ctx.setLineDash([]);

      // label with a motion arrow
      ctx.fillStyle = '#c9b3ff';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      const arrow = g.vel > 0.005 ? ' >>' : g.vel < -0.005 ? '<< ' : '';
      ctx.fillText(arrow.startsWith('<') ? '<< DEPTH GRADIENT' : 'DEPTH GRADIENT' + arrow, px, TOP - 8);
    }
  }

  // Violet ring around the splitter while it is inside a band
  function drawZoneRing(ctx, zone, sx, sy, time) {
    if (!zone) return;
    ctx.strokeStyle = 'rgba(190,150,255,' + (0.5 + 0.4 * zone.depth) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, 40 - zone.depth * 6 + Math.sin(time * 10) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  return { create, update, at, draw, drawZoneRing };
})();