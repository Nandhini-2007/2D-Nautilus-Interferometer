// Trench Phase - Phase 16: Level 2 tuned as the high-pressure finale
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
      rig: { x: 180, y: 400, length: 600, startT: 0.20 },
      ripples: { firstSpawn: 4.0, spawnEvery: 4.0, speed: 90, ramp: 0, rampSpawn: 0 },
      stars: { three: 70, two: 40 },
      gradients: []                                 // none in Level 1
    },
    {
      id: 2,
      name: 'Crushing Depths',
      goal: 'Cancel 10 ripples before the trench crushes you',
      winText: 'TRENCH CLEARED',
      target: 10,
      tutorial: false,
      briefing: [
        'Longer waves: only 2 sweet spots (33% and 67%)',
        'Depth gradients sweep the splitter and crush the hull',
        'Amber rooms resist the current. Flip early.'
      ],
      wavelength: 400,                              // only 2 sweet spots
      rig: { x: 180, y: 400, length: 600, startT: 0.50 },
      // ramp: ripples get up to 25% faster; rampSpawn: up to 20% more frequent
      ripples: { firstSpawn: 3.0, spawnEvery: 2.8, speed: 115, ramp: 0.25, rampSpawn: 0.2 },
      stars: { three: 60, two: 30 },
      // center/range/width are fractions of the rail; period is seconds per swing
      gradients: [
        { center: 0.30, range: 0.18, width: 0.14, period: 7, phase: 0 },
        { center: 0.70, range: 0.18, width: 0.14, period: 9, phase: Math.PI }
      ]
    }
  ];

  function get(id) { return LIST.find((l) => l.id === id) || null; }
  function count() { return LIST.length; }

  return { LIST, get, count };
})();