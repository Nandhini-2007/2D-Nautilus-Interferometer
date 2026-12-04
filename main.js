// Trench Phase - Phase 3: uses the Input module
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
Input.bindCanvas(canvas);

// ---------- STATES ----------
const STATE = { MENU: 'menu', PLAY: 'play', WIN: 'win', LOSE: 'lose' };

const game = {
  state: STATE.MENU,
  time: 0,
  stateTime: 0,
  level: 1
};

// Temporary input test object (removed in Phase 4)
const probe = { x: W / 2, y: H / 2, speed: 260, friction: false };

function setState(next) {
  game.state = next;
  game.stateTime = 0;
}

function startLevel(n) {
  game.level = n;
  probe.x = W / 2;
  probe.friction = false;
  setState(STATE.PLAY);
}

// ---------- UPDATE ----------
function update(dt) {
  game.time += dt;
  game.stateTime += dt;

  // Global actions
  if (Input.wasPressed('menu')) setState(STATE.MENU);
  if (Input.wasPressed('restart') && game.state !== STATE.MENU) startLevel(game.level);

  switch (game.state) {
    case STATE.MENU:
      if (Input.wasPressed('confirm') || Input.mouse.clicked) startLevel(1);
      break;

    case STATE.PLAY:
      // Keyboard: A/D or arrows move the probe
      probe.x += Input.axis() * probe.speed * dt;
      // Mouse: hold left button to pull the probe toward the cursor
      if (Input.mouse.down) {
        probe.x += (Input.mouse.x - probe.x) * 6 * dt;
      }
      // Space / Shift toggles a flag (becomes the friction chamber later)
      if (Input.wasPressed('toggle')) probe.friction = !probe.friction;
      // Clamp to screen
      probe.x = Math.max(40, Math.min(W - 40, probe.x));

      // Debug win/lose
      if (Input.wasPressed('testWin')) setState(STATE.WIN);
      if (Input.wasPressed('testLose')) setState(STATE.LOSE);
      break;

    case STATE.WIN:
    case STATE.LOSE:
      break;
  }

  Input.endStep(); // always last
}

// ---------- RENDER ----------
function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a2a3f');
  g.addColorStop(1, '#010509');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(120,220,255,0.15)';
  for (let i = 0; i < 30; i++) {
    const x = (i * 83) % W;
    const y = H - ((game.time * 20 + i * 47) % H);
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
}

function text(str, x, y, size, color, align) {
  ctx.fillStyle = color || '#8be9ff';
  ctx.font = size + 'px monospace';
  ctx.textAlign = align || 'center';
  ctx.fillText(str, x, y);
}

function renderMenu() {
  text('TRENCH PHASE', W / 2, H / 2 - 20, 40);
  text('Chamber-Ballast Interferometer', W / 2, H / 2 + 10, 16, '#5fb8d6');
  if (Math.floor(game.stateTime * 2) % 2 === 0) {
    text('Press ENTER or click to dive', W / 2, H / 2 + 70, 18, '#ffffff');
  }
}

function renderPlay() {
  text('LEVEL ' + game.level, W / 2, 40, 20);

  // Probe: cyan when friction off, amber when on
  ctx.fillStyle = probe.friction ? '#ffb347' : '#6be3ff';
  ctx.beginPath();
  ctx.arc(probe.x, probe.y, 18, 0, Math.PI * 2);
  ctx.fill();

  // Mouse crosshair
  const m = Input.mouse;
  ctx.strokeStyle = m.down ? '#ffffff' : '#3d7f96';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(m.x, m.y, 10, 0, Math.PI * 2);
  ctx.moveTo(m.x - 16, m.y); ctx.lineTo(m.x + 16, m.y);
  ctx.moveTo(m.x, m.y - 16); ctx.lineTo(m.x, m.y + 16);
  ctx.stroke();

  text('A/D or arrows: move   Hold mouse: pull   SPACE: toggle   R: restart   ESC: menu',
       W / 2, H - 20, 12, '#3d7f96');
}

function renderWin() {
  ctx.fillStyle = 'rgba(0,40,30,0.6)';
  ctx.fillRect(0, 0, W, H);
  text('RIPPLES CANCELED', W / 2, H / 2 - 10, 36, '#7dffb0');
  text('Press R to replay', W / 2, H / 2 + 40, 16, '#ffffff');
}

function renderLose() {
  ctx.fillStyle = 'rgba(60,0,10,0.6)';
  ctx.fillRect(0, 0, W, H);
  text('CRUSHED BY THE DEPTHS', W / 2, H / 2 - 10, 36, '#ff6b7a');
  text('Press R to retry', W / 2, H / 2 + 40, 16, '#ffffff');
}

function render() {
  drawBackground();
  switch (game.state) {
    case STATE.MENU: renderMenu(); break;
    case STATE.PLAY: renderPlay(); break;
    case STATE.WIN:  renderWin();  break;
    case STATE.LOSE: renderLose(); break;
  }
}

// ---------- FIXED TIMESTEP LOOP (60 Hz) ----------
const STEP = 1 / 60;
let last = performance.now(), acc = 0;
function frame(now) {
  acc += Math.min((now - last) / 1000, 0.1);
  last = now;
  while (acc >= STEP) { update(STEP); acc -= STEP; }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);