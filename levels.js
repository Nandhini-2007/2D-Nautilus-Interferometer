// Trench Phase - Phase 19: tuned level data (assist, repair, pacing)
const Levels = (() => {
  const LIST = [
    {
      id: 1,
      name: 'Abyssal Trench Vents',
      goal: 'Cancel 6 ripples to seal the vent',
      winText: 'VENT SEALED',
      target: 6,
      tutorial: true,
      briefing: [],
      wavelength: 300,                              // 4 sweet spots
      assist: 1.0,                                  // detent strength (0 = none)
      repair: { every: 3, amount: 6 },              // clean-cancel streak -> hull repair
      rig: { x: 180, y: 400, length: 600, startT: 0.20 },
      ripples: { firstSpawn: 3.0, spawnEvery: 4.0, speed: 90, ramp: 0, rampSpawn: 0 },
      stars: { three: 70, two: 40 },
      gradients: []                                 // none in Level 1
    },
    {
      id: 2,
      name: 'Crushing Depths',
      goal: 'Cancel 12 ripples before the trench crushes you',
      winText: 'TRENCH CLEARED',
      target: 12,
      tutorial: false,
      briefing: [
        'Longer waves: only 2 sweet spots (33% and 67%)',
        'Depth gradients sweep the splitter and crush the hull',
        'Amber rooms resist the current. Flip early.',
        'Chain 3 clean cancels in a row to repair the hull'
      ],
      wavelength: 400,                              // only 2 sweet spots
      assist: 0.6,
      repair: { every: 3, amount: 5 },
      rig: { x: 180, y: 400, length: 600, startT: 0.50 },
      // ramp: ripples get up to 25% faster; rampSpawn: up to 20% more frequent
      ripples: { firstSpawn: 2.5, spawnEvery: 2.8, speed: 115, ramp: 0.25, rampSpawn: 0.2 },
      stars: { three: 60, two: 30 },
      // center/range/width are fractions of the rail; period is seconds per swing.
      // Phases start each band at an outer edge so the player gets ~2.6s of calm.
      gradients: [
        { center: 0.30, range: 0.18, width: 0.14, period: 7, phase: -Math.PI / 2 },
        { center: 0.70, range: 0.18, width: 0.14, period: 9, phase: Math.PI / 2 }
      ]
    }
  ];

  function get(id) { return LIST.find((l) => l.id === id) || null; }
  function count() { return LIST.length; }

  return { LIST, get, count };
})();