// Trench Phase - Phase 19: magnetic detent that helps park on sweet spots
const Assist = (() => {
  const KEY = 'trenchPhaseAssist';
  const RADIUS = 0.03;   // rail fraction: how close before the detent grabs
  const PULL = 5.0;      // pull strength (per second)
  let on = true;
  try { on = localStorage.getItem(KEY) !== '0'; } catch (e) { /* ignore */ }

  function isOn() { return on; }

  function toggle() {
    on = !on;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* ignore */ }
    return on;
  }

  // Call right after Rig.update.
  // axis: keyboard push (-1, 0, +1). strength: per-level multiplier (0 = off).
  // Returns true while the detent is holding the splitter.
  function apply(rig, dt, axis, strength) {
    if (!on || !(strength > 0)) return false;
    if (rig.grabbed || axis !== 0) return false;                       // never fight the player
    if (Rig.chamberAt(rig, rig.t).state !== 'high') return false;      // amber rooms only

    let spot = null, best = RADIUS;
    for (const s of Interference.sweetSpots(rig)) {
      const d = Math.abs(s - rig.t);
      if (d < best) { best = d; spot = s; }
    }
    if (spot === null) return false;

    rig.t += (spot - rig.t) * Math.min(1, PULL * strength * dt);
    rig.v *= 1 - Math.min(1, 6 * dt);   // extra settling
    return true;
  }

  return { isOn, toggle, apply };
})();