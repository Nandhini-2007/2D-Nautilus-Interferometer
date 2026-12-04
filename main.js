// Trench Phase - Phase 2: game state machine
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

// ---------- STATES ----------
const STATE = { MENU: 'menu', PLAY: 'play', WIN: 'win', LOSE: 'lose' };

const game = {
  state: STATE.MENU,
  time: 0,        // total time running
  stateTime: 0,   // time since current state began
  level: 1
};

function setState(next) {
  game.state = next;
  game.stateTime = 0;
}

function startLevel(n) {
  game.level = n;
  setState(STATE.PLAY);
}

// ---------- TEMPORARY TEST KEYS (replaced by real input in Phase 3) ----------
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (game.state === STATE.MENU && k === 'enter') startLevel(1);
  else if (game.state === STATE.PLAY) {
    if (k === 'w') setState(STATE.WIN);   // test win
    if (k === 'l') setState(STATE.LOSE);  // test lose
  }
  if (k === 'r' && game.state !== STATE.MENU) startLevel(game.level); // instant restart
  if (k === 'escape') setState(STATE.MENU);
});

// ---------- UPDATE ----------
function update(dt) {
  game.time += dt;
  game.stateTime += dt;

  switch (game.state) {
    case STATE.MENU: break;
    case STATE.PLAY: break; // gameplay goes here in later phases
    case STATE.WIN:  break;
    case STATE.LOSE: break;
  }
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

function text(str, x, y, size, color) {
  ctx.fillStyle = color || '#8be9ff';
  ctx.font = size + 'px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(str, x, y);
}

function renderMenu() {
  text('TRENCH PHASE', W / 2, H / 2 - 20, 40);
  text('Chamber-Ballast Interferometer', W / 2, H / 2 + 10, 16, '#5fb8d6');
  // blinking prompt
  if (Math.floor(game.stateTime * 2) % 2 === 0) {
    text('Press ENTER to dive', W / 2, H / 2 + 70, 18, '#ffffff');
  }
}

function renderPlay() {
  text('LEVEL ' + game.level, W / 2, 40, 20);
  text('Gameplay goes here', W / 2, H / 2, 16, '#5fb8d6');
  text('[W] test win   [L] test lose   [R] restart   [ESC] menu', W / 2, H - 20, 12, '#3d7f96');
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