// Trench Phase - Phase 9: hull damage wired in, losing is now possible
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
  level: 1,
  rig: null,
  ripples: null,
  interf: null,
  damage: null
};

function setState(next) {
  game.state = next;
  game.stateTime = 0;
}

function startLevel(n) {
  game.level = n;
  game.rig = Rig.create(180, 400, 600);
  game.ripples = Ripples.create(game.rig);
  game.interf = Interference.compute(game.rig);
  game.damage = Damage.create();
  setState(STATE.PLAY);
}

// Called by Ripples when a ripple collides with a node
function onRippleHit(arm, strength, canceled) {
  if (canceled) return;
  const node = arm === 'A' ? game.rig.nodeA : game.rig.nodeB;
  Damage.hit(game.damage, arm, strength, node.x, node.y);
}

// ---------- UPDATE ----------
function update(dt) {
  game.time += dt;
  game.stateTime += dt;

  if (Input.wasPressed('menu')) setState(STATE.MENU);
  if (Input.wasPressed('restart') && game.state !== STATE.MENU) startLevel(game.level);

  switch (game.state) {
    case STATE.MENU:
      if (Input.wasPressed('confirm') || Input.mouse.clicked) startLevel(1);
      break;

    case STATE.PLAY:
      if (Input.wasPressed('toggle')) Rig.toggle(game.rig);
      Rig.update(game.rig, dt, Input.axis(), Input.mouse);
      game.interf = Interference.compute(game.rig);
      Ripples.update(game.ripples, dt, game.interf, game.rig, onRippleHit);
      Damage.update(game.damage, dt);

      if (Damage.dead(game.damage)) setState(STATE.LOSE);
      if (Input.wasPressed('testWin')) setState(STATE.WIN);
      if (Input.wasPressed('testLose')) setState(STATE.LOSE);
      break;

    case STATE.WIN:
    case STATE.LOSE:
      break;
  }

  Input.endStep();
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

function renderHud() {
  const rig = game.rig;
  const p = Rig.pathLengths(rig);
  const ch = Rig.chamberAt(rig, rig.t);
  const high = ch.state === 'high';

  text('SPLITTER  ' + (rig.t * 100).toFixed(1) + '%', 30, 40, 14, '#ffd36b', 'left');
  text('Path A: ' + Math.round(p.a) + '   Path B: ' + Math.round(p.b), 30, 60, 12, '#5fb8d6', 'left');
  text('Path difference: ' + Math.round(game.interf.delta), 30, 78, 12, '#5fb8d6', 'left');

  text('CHAMBER: ' + (high ? 'HIGH FRICTION' : 'ZERO FRICTION'), 30, 104, 14,
       high ? '#ffb347' : '#6be3ff', 'left');

  const ready = rig.toggleCd <= 0;
  ctx.fillStyle = '#12394d';
  ctx.fillRect(30, 114, 120, 8);
  ctx.fillStyle = ready ? '#7dffb0' : '#5fb8d6';
  ctx.fillRect(30, 114, 120 * (ready ? 1 : 1 - rig.toggleCd / 0.6), 8);
  text(ready ? 'FLIP READY [SPACE]' : 'recharging...', 160, 122, 11, '#5fb8d6', 'left');

  text('RIPPLES SENT: ' + game.ripples.spawned, W - 30, 40, 14, '#ff9aa6', 'right');
  text('CANCELED: ' + game.ripples.canceled, W - 30, 60, 12, '#7dffb0', 'right');
  text('LEAKED: ' + game.ripples.leaked, W - 30, 78, 12, '#ff6b7a', 'right');

  Damage.drawBar(ctx, game.damage, W - 230, 104, 200, 14);
}

function renderPlay() {
  text('LEVEL ' + game.level, W / 2, 40, 20);
  text('Abyssal Trench Vents', W / 2, 62, 12, '#5fb8d6');

  // World layer shakes when the hull is hit
  ctx.save();
  Damage.applyShake(ctx, game.damage, game.time);
  Ripples.drawChannels(ctx, game.ripples, game.time);
  Rig.draw(ctx, game.rig, game.time, Input.mouse);
  Damage.drawCracks(ctx, game.damage, game.rig);
  Interference.drawMarkers(ctx, game.rig, game.time);
  Interference.drawScope(ctx, game.rig, 330, 200, 300, 110, game.time);
  Ripples.drawRipples(ctx, game.ripples, game.rig, game.time);
  Damage.drawPopups(ctx, game.damage);
  ctx.restore();

  Damage.drawVignette(ctx, game.damage, W, H, game.time);
  renderHud();

  const m = Input.mouse;
  ctx.strokeStyle = m.down ? '#ffffff' : '#3d7f96';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(m.x, m.y, 8, 0, Math.PI * 2);
  ctx.stroke();

  text('Park the splitter on a green marker   SPACE: flip chambers   R: restart   ESC: menu',
       W / 2, H - 16, 12, '#3d7f96');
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
  text('Ripples canceled: ' + game.ripples.canceled + '   Damage taken: ' + game.damage.taken,
       W / 2, H / 2 + 24, 14, '#ff9aa6');
  text('Press R to retry', W / 2, H / 2 + 56, 16, '#ffffff');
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