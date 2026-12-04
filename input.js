// Trench Phase - Phase 3: input system
// Tracks held keys, one-frame "pressed" keys, and mouse position in canvas coordinates.
const Input = (() => {
  const held = new Set();      // keys currently down
  const pressed = new Set();   // keys that went down since last update step
  const mouse = { x: 480, y: 270, down: false, clicked: false, wheel: 0 };

  // Action bindings: one action can have several keys
  const BINDINGS = {
    left:     ['arrowleft', 'a'],
    right:    ['arrowright', 'd'],
    toggle:   [' ', 'shift'],        // flip friction chamber (Phase 6)
    confirm:  ['enter'],
    restart:  ['r'],
    menu:     ['escape'],
    testWin:  ['w'],                 // temporary debug keys
    testLose: ['l']
  };

  const GAME_KEYS = new Set(
    Object.values(BINDINGS).flat().concat(['arrowup', 'arrowdown'])
  );

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (GAME_KEYS.has(k)) e.preventDefault(); // stop page scrolling on space/arrows
    if (!held.has(k)) pressed.add(k);
    held.add(k);
  });

  window.addEventListener('keyup', (e) => {
    held.delete(e.key.toLowerCase());
  });

  // Clear everything if the tab loses focus so keys never get "stuck"
  window.addEventListener('blur', () => {
    held.clear();
    pressed.clear();
    mouse.down = false;
  });

  // Convert screen mouse position to canvas (960x540) coordinates
  function bindCanvas(canvas) {
    function toCanvas(e) {
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    }
    canvas.addEventListener('mousemove', toCanvas);
    canvas.addEventListener('mousedown', (e) => {
      toCanvas(e);
      mouse.down = true;
      mouse.clicked = true;
    });
    window.addEventListener('mouseup', () => { mouse.down = false; });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      mouse.wheel += Math.sign(e.deltaY);
    }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // Is any key bound to this action held down?
  function isDown(action) {
    return BINDINGS[action].some((k) => held.has(k));
  }

  // Was any key bound to this action pressed this step?
  function wasPressed(action) {
    return BINDINGS[action].some((k) => pressed.has(k));
  }

  // -1, 0, or +1 from left/right actions
  function axis() {
    return (isDown('right') ? 1 : 0) - (isDown('left') ? 1 : 0);
  }

  // Call at the END of every update step
  function endStep() {
    pressed.clear();
    mouse.clicked = false;
    mouse.wheel = 0;
  }

  return { mouse, isDown, wasPressed, axis, endStep, bindCanvas };
})();