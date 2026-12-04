// Trench Phase - Phase 14: Level 2 now has moving depth gradients
const Levels = (() => {
  const LIST = [
    {
      id: 1,
      name: 'Abyssal Trench Vents',
      goal: 'Cancel 6 ripples to seal the vent',
      winText: 'VENT SEALED',
      target: 6,
      tutorial: true,
      rig: { x: 180, y: 400, length: 600, startT: 0.20 },
      ripples: { firstSpawn: 4.0, spawnEvery: 4.0, speed: 90 },
      stars: { three: 70, two: 40 },
      gradients: []                                // none in Level 1
    },
    {
      id: 2,
      name: 'Crushing Depths',
      goal: 'Cancel 10 ripples before the trench crushes you',
      winText: 'TRENCH CLEARED',
      target: 10,
      tutorial: false,
      rig: { x: 180, y: 400, length: 600, startT: 0.50 },
      ripples: { firstSpawn: 3.0, spawnEvery: 2.8, speed: 115 },
      stars: { three: 60, two: 30 },
      // center/range/width are fractions of the rail; period is seconds per swing
      gradients: [
        { center: 0.30, range: 0.18, width: 0.14, period: 7, phase: 0 },
        { center: 0.70, range: 0.18, width: 0.14, period: 7, phase: Math.PI }
      ]
    }
  ];

  function get(id) { return LIST.find((l) => l.id === id) || null; }
  function count() { return LIST.length; }

  return { LIST, get, count };
})();