// Trench Phase - Phase 16: interference math with per-level wavelength
const Interference = (() => {
  const WAVELENGTH = 300;   // default wavelength (pixels)
  const THRESHOLD = 0.3;    // leftover strength at or below this = canceled

  function wavelengthOf(rig) {
    return rig.wavelength || WAVELENGTH;
  }

  // Compute interference from the current splitter position
  function compute(rig) {
    const p = Rig.pathLengths(rig);
    const delta = Math.abs(p.a - p.b);                          // path difference
    const phase = (2 * Math.PI * delta) / wavelengthOf(rig);    // phase shift
    const residual = Math.abs(Math.cos(phase / 2));             // 1 = full strength, 0 = canceled
    return { delta, phase, residual, canceled: residual <= THRESHOLD };
  }

  // Splitter positions (0..1) where cancellation is perfect
  function sweetSpots(rig) {
    const wl = wavelengthOf(rig);
    const spots = [];
    for (let k = 0; ; k++) {
      const f = ((k + 0.5) * wl) / rig.length; // equals |2t - 1|
      if (f > 0.9) break;
      spots.push(0.5 - f / 2, 0.5 + f / 2);
    }
    return spots.sort((a, b) => a - b);
  }

  // Green diamonds under the rail + lock ring around the splitter when canceling
  function drawMarkers(ctx, rig, time) {
    const s = compute(rig);
    for (const t of sweetSpots(rig)) {
      const x = rig.x + t * rig.length;
      const y = rig.y + 38;
      const pulse = 0.5 + 0.5 * Math.sin(time * 4);
      ctx.strokeStyle = 'rgba(125,255,176,' + (0.6 + pulse * 0.4) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y - 8);
      ctx.lineTo(x + 6, y);
      ctx.lineTo(x, y + 8);
      ctx.lineTo(x - 6, y);
      ctx.closePath();
      ctx.stroke();
    }
    if (s.canceled) {
      const sx = Rig.splitterX(rig);
      ctx.strokeStyle = '#7dffb0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, rig.y, 32 + Math.sin(time * 8) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Live scope: wave A, wave B, and their sum
  function drawScope(ctx, rig, x, y, w, h, time) {
    const s = compute(rig);

    ctx.fillStyle = 'rgba(2,12,20,0.75)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = s.canceled ? '#7dffb0' : '#2f89ad';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    const mid = y + h / 2 + 6;
    const amp = h * 0.28;
    const k = 0.09, om = 6;

    function wave(fn, color, lw) {
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      for (let i = 0; i <= w; i += 3) {
        const py = mid - fn(i) * amp;
        if (i === 0) ctx.moveTo(x + i, py); else ctx.lineTo(x + i, py);
      }
      ctx.stroke();
    }

    const a = (i) => Math.sin(k * i - om * time);
    const b = (i) => Math.sin(k * i - om * time + s.phase);

    wave(a, 'rgba(107,227,255,0.55)', 1.5);
    wave(b, 'rgba(255,179,71,0.55)', 1.5);
    wave((i) => (a(i) + b(i)) / 2, s.canceled ? '#7dffb0' : '#ff6b7a', 3);

    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#5fb8d6';
    ctx.fillText('INTERFERENCE SCOPE', x + 8, y + 14);
    ctx.textAlign = 'right';
    ctx.fillStyle = s.canceled ? '#7dffb0' : '#ff9aa6';
    ctx.fillText(s.canceled ? 'CANCELED' : 'Leftover ' + Math.round(s.residual * 100) + '%',
                 x + w - 8, y + 14);
  }

  return { WAVELENGTH, THRESHOLD, compute, sweetSpots, drawMarkers, drawScope };
})();