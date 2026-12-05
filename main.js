// Trench Phase - Phase 12: particles and visual effects wired in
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
  playTime: 0,
  flash: 0,
  level: 1,
  cfg: null,
  rig: null,
  ripples: null,
  interf: null,
  damage: null,
  gradients: null,
  zone: null,
  push: { crush: 0, grip: 0 },
  lvl: null,
  result: null,
  punch: 0,
  streak: 0,
  streakPulse: 0,
  wasLocked: false,
  wasZone: false,
  lastSpawned: 0,
  heartT: 0,
  starsPlayed: 0,
  paused: false,
  introT: 0,
  assistHold: false,
  repairT: 0,
  repairAmt: 0,
  repairFlash: 0
};

// ---------- LEVEL LOCKS ----------
const sessionWins = {};
let lockedUntil = 0;

function isUnlocked(id) {
  if (id <= 1) return true;
  // Session wins only: saved progress is ignored, so every fresh load starts locked
  return !!sessionWins[id - 1];
}

function setState(next) {
  game.state = next;
  game.stateTime = 0;
  game.paused = false;
}

// ---------- INTRO ----------
function introHold() {
  const b = game.cfg && game.cfg.briefing;
  return b && b.length ? 4.5 : 2.5;
}

function introDone() {
  return game.introT >= introHold();
}

// ---------- START LEVEL ----------
function startLevel(id, intro) {
  const cfg = Levels.get(id);

  if (!cfg || !isUnlocked(id)) return;

  game.level = id;
  game.cfg = cfg;
  game.rig = Rig.create(cfg.rig.x, cfg.rig.y, cfg.rig.length);
  game.rig.t = cfg.rig.startT;
  game.rig.wavelength = cfg.wavelength || Interference.WAVELENGTH;
  game.ripples = Ripples.create(game.rig, cfg.ripples);
  game.interf = Interference.compute(game.rig);
  game.damage = Damage.create();
  game.gradients = Gradients.create(cfg.gradients);
  game.zone = null;
  game.push = { crush: 0, grip: 0 };
  game.lvl = Level.create(cfg);
  game.playTime = 0;
  game.result = null;
  game.flash = 1;
  game.punch = 0;
  game.streak = 0;
  game.streakPulse = 0;
  game.wasLocked = game.interf.canceled;
  game.wasZone = false;
  game.lastSpawned = 0;
  game.heartT = 0;
  game.starsPlayed = 0;
  game.assistHold = false;
  game.repairT = 0;
  game.repairFlash = 0;
  game.introT = intro ? 0 : introHold();

  Fx.clear();
  setState(STATE.PLAY);
}

// ---------- AUTO PAUSE ----------
window.addEventListener('blur', () => {
  if (game.state === STATE.PLAY && introDone()) {
    game.paused = true;
  }
});

// ---------- TRANSITIONS ----------
function diveTo(id) {

  // Prevent entering locked levels
  if (!isUnlocked(id)) return;

  const fromMenu = game.state === STATE.MENU;

  const ok = Transition.start({
    label: fromMenu ? 'DIVING' : 'DESCENDING',
    sub: Levels.get(id).name,
    from: fromMenu ? 0 : Transition.depth(game.level),
    to: Transition.depth(id),
    hold: 1.2,

    onMid() {
      startLevel(id, true);
      game.flash = 0;
    }
  });

  if (ok) Sfx.whoosh();
}

function surface() {
  const ok = Transition.start({
    label: 'SURFACING',
    sub: 'Returning to the surface',
    from: Transition.depth(game.level),
    to: 0,
    hold: 0.9,

    onMid() {
      setState(STATE.MENU);
    }
  });

  if (ok) Sfx.whoosh();
}

// ---------- STARS ----------
function calcStars(hp) {
  const s = game.cfg.stars;

  return hp >= s.three ? 3 :
         hp >= s.two ? 2 : 1;
}

// ---------- END LEVEL ----------
function endLevel(won) {

  const hp = game.damage.hp;
  const stars = won ? calcStars(hp) : 0;

  game.result = {
    won,
    hp,
    stars,
    canceled: game.ripples.canceled,
    leaked: game.ripples.leaked,
    time: game.playTime,
    hasNext: game.level < Levels.count(),
    newBest: won ? Screens.saveBest(game.level, stars, hp) : false
  };

  // Remember the level win for this session
  if (won) sessionWins[game.level] = true;

  game.starsPlayed = 0;

  if (won) {
    Sfx.win();
    game.punch = 1.5;
    Fx.confetti(W);
  } else {
    Sfx.lose();
    Fx.leakAt(game.rig.nodeA);
    Fx.leakAt(game.rig.nodeB);
  }

  setState(won ? STATE.WIN : STATE.LOSE);
}

// ---------- RIPPLE HIT ----------
function onRippleHit(arm, strength, canceled) {

  const node = arm === 'A' ? game.rig.nodeA : game.rig.nodeB;

  if (!canceled) {
    Damage.hit(game.damage, arm, strength, node.x, node.y);
  }

  if (canceled) Fx.cancelAt(node);
  else Fx.leakAt(node);

  if (arm === 'A') {

    if (canceled) {

      game.streak++;
      game.streakPulse = 1;
      game.punch = Math.max(game.punch, 0.7);

      Sfx.cancel(game.streak);

      const rep = game.cfg.repair;

      if (rep && game.streak % rep.every === 0 &&
          game.damage.hp < game.damage.max) {

        const before = game.damage.hp;

        game.damage.hp = Math.min(
          game.damage.max,
          before + rep.amount
        );

        game.repairAmt = game.damage.hp - before;
        game.repairT = 1.6;
        game.repairFlash = 1;

        Sfx.star(2);
        Fx.repairAt(W - 130, 111);
      }

    } else {

      game.streak = 0;
      Sfx.leak();

    }
  }
}

// ---------- NEXT IMPACT ----------
function nextImpactEta() {

  const r = game.ripples;
  let best = Infinity;

  for (const rp of r.list) {

    let remain;

    if (rp.kind === 'stem') {
      remain = (r.channels.stem.len - rp.d) +
               r.channels.armA.len;
    }
    else if (rp.arm === 'A') {
      remain = r.channels.armA.len - rp.d;
    }
    else {
      continue;
    }

    best = Math.min(
      best,
      Math.max(0, remain - 30) / r.speed
    );
  }

  return best;
}

// ---------- MENU BUTTONS ----------
function menuButtons() {

  const best = Screens.loadBest();

  return [
    {
      id: 1,
      x: W / 2 - 210,
      y: 300,
      w: 190,
      h: 64,
      unlocked: true,
      best: best[1]
    },
    {
      id: 2,
      x: W / 2 + 20,
      y: 300,
      w: 190,
      h: 64,
      unlocked: isUnlocked(2),
      best: best[2]
    }
  ];
}

// START button: begins Level 1
function startButton() {
  return { x: W / 2 - 100, y: 198, w: 200, h: 48 };
}

function inside(b, p) {
  return p.x >= b.x &&
         p.x <= b.x + b.w &&
         p.y >= b.y &&
         p.y <= b.y + b.h;
}

// ---------- UPDATE ----------
function update(dt) {

  game.time += dt;

  game.flash = Math.max(0, game.flash - dt * 3);
  game.punch = Math.max(0, game.punch - dt * 4);
  game.streakPulse = Math.max(0, game.streakPulse - dt * 3);
  game.repairT = Math.max(0, game.repairT - dt);
  game.repairFlash = Math.max(0, game.repairFlash - dt * 2);

  Transition.update(dt);

  if (Transition.busy()) {
    Sfx.setLoops(0, 0, false);
    Input.endStep();
    return;
  }

  game.stateTime += dt;

  if (Input.wasPressed('menu')) {
    setState(STATE.MENU);
  }

  // Restart current level
  if (Input.wasPressed('restart') &&
      game.state !== STATE.MENU) {

    Sfx.restart();
    startLevel(game.level, false);
  }

  if (Input.wasPressed('assist')) {
    Assist.toggle();
    Sfx.lock();
  }

  switch (game.state) {

    // ---------- MENU ----------
    case STATE.MENU:

      if (Input.wasPressed('confirm')) {
        diveTo(1);
      }

      if (Input.mouse.clicked) {

        if (inside(startButton(), Input.mouse)) {
          diveTo(1);
          break;
        }

        for (const b of menuButtons()) {

          if (!inside(b, Input.mouse)) continue;

          if (b.unlocked) {
            diveTo(b.id);
          }
          else {

            // Locked level message and sound
            lockedUntil = game.time + 1.6;
            Sfx.flip(true);

          }
        }
      }

      break;

    // ---------- PLAY ----------
    case STATE.PLAY: {

      // Intro
      if (!introDone()) {

        game.introT += dt;

        if (game.stateTime > 0.4 &&
            (Input.wasPressed('confirm') ||
             Input.mouse.clicked)) {

          game.introT = Math.max(
            game.introT,
            introHold() - 0.3
          );
        }

        Sfx.setLoops(0, 0, false);
        break;
      }

      // Pause
      if (game.paused) {

        if (Input.wasPressed('pause') ||
            Input.mouse.clicked) {

          game.paused = false;
        }

        Sfx.setLoops(0, 0, false);
        break;
      }

      if (Input.wasPressed('pause')) {

        game.paused = true;
        Sfx.setLoops(0, 0, false);
        break;
      }

      // Simulation
      game.playTime += dt;

      const axis = Input.axis();

      if (Input.wasPressed('toggle')) {

        if (Rig.toggle(game.rig)) {

          const nowHigh =
            Rig.chamberAt(game.rig, game.rig.t).state === 'high';

          Sfx.flip(nowHigh);

          Fx.flipAt(
            Rig.splitterX(game.rig),
            game.rig.y,
            nowHigh
          );
        }
      }

      Rig.update(game.rig, dt, axis, Input.mouse);

      game.assistHold = Assist.apply(
        game.rig,
        dt,
        axis,
        game.cfg.assist || 0
      );

      Gradients.update(game.gradients, dt);

      game.zone = Gradients.at(
        game.gradients,
        game.rig.t
      );

      const high =
        Rig.chamberAt(game.rig, game.rig.t).state === 'high';

      game.push = Gradients.apply(
        game.rig,
        dt,
        game.zone,
        high
      );

      Damage.crush(
        game.damage,
        dt,
        game.push.crush
      );

      game.interf = Interference.compute(game.rig);

      Level.update(
        game.lvl,
        game.rig,
        game.ripples
      );

      Ripples.update(
        game.ripples,
        dt,
        game.interf,
        game.rig,
        onRippleHit
      );

      Damage.update(game.damage, dt);

      // Sound and effects
      const sx = Rig.splitterX(game.rig);

      if (game.ripples.spawned > game.lastSpawned) {

        game.lastSpawned = game.ripples.spawned;

        Sfx.spawn();

        Fx.ventPuff(
          game.ripples.channels.vent.x,
          game.ripples.channels.vent.y
        );
      }

      if (game.interf.canceled && !game.wasLocked) {

        Sfx.lock();
        Fx.lockAt(sx, game.rig.y);
      }

      game.wasLocked = game.interf.canceled;

      if (game.zone && !game.wasZone) {
        Sfx.zoneEnter();
      }

      game.wasZone = !!game.zone;

      const speed = game.rig.grabbed
        ? Math.abs(game.rig.dragV)
        : Math.abs(game.rig.v);

      Sfx.setLoops(
        game.push.crush,
        speed,
        high
      );

      // Continuous effects
      Fx.trails(game.ripples, dt);

      Fx.splitterTrail(
        sx,
        game.rig.y,
        speed,
        high,
        dt
      );

      Fx.crushAt(
        sx,
        game.rig.y,
        game.push.crush,
        dt
      );

      Fx.update(dt);

      if (game.damage.hp / game.damage.max < 0.3 &&
          game.damage.hp > 0) {

        game.heartT -= dt;

        if (game.heartT <= 0) {
          Sfx.heartbeat();
          game.heartT = 0.9;
        }
      }

      if (Level.won(game.lvl, game.ripples)) {
        endLevel(true);
      }
      else if (Damage.dead(game.damage)) {
        endLevel(false);
      }

      break;
    }

    // ---------- WIN / LOSE ----------
    case STATE.WIN:
    case STATE.LOSE:

      Damage.update(game.damage, dt);
      Fx.update(dt);

      if (game.state === STATE.WIN) {

        while (
          game.starsPlayed < game.result.stars &&
          game.stateTime >= 0.5 + 0.3 * game.starsPlayed
        ) {

          Sfx.star(game.starsPlayed);
          game.starsPlayed++;
        }
      }

      if (game.stateTime >= Screens.ACCEPT_DELAY &&
          (Input.wasPressed('confirm') ||
           Input.mouse.clicked)) {

        if (game.state === STATE.WIN) {

          if (game.result.hasNext) {
            diveTo(game.level + 1);
          }
          else {
            surface();
          }

        }
        else {

          Sfx.restart();
          startLevel(game.level, false);

        }
      }

      break;
  }

  if (game.state !== STATE.PLAY) {
    Sfx.setLoops(0, 0, false);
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

// ---------- SOUND LABEL ----------
function drawSoundLabel() {

  text(
    '[M] SOUND ' + (Sfx.isMuted() ? 'OFF' : 'ON'),
    W - 14,
    H - 16,
    12,
    Sfx.isMuted() ? '#ff9aa6' : '#5fb8d6',
    'right'
  );

  text(
    '[F] EFFECTS ' + (Fx.isOn() ? 'ON' : 'OFF'),
    W - 14,
    H - 48,
    12,
    Fx.isOn() ? '#5fb8d6' : '#ff9aa6',
    'right'
  );
}

// ---------- RENDER MENU ----------
function renderMenu() {

  text('TRENCH PHASE', W / 2, 150, 44);

  text(
    'Chamber-Ballast Interferometer',
    W / 2,
    182,
    16,
    '#5fb8d6'
  );

  // START button
  {
    const sb = startButton();
    const sHover = inside(sb, Input.mouse);
    const pulse = 0.5 + 0.5 * Math.sin(game.time * 3);

    ctx.fillStyle = sHover
      ? 'rgba(125,255,176,0.35)'
      : 'rgba(125,255,176,' + (0.14 + 0.08 * pulse) + ')';
    ctx.fillRect(sb.x, sb.y, sb.w, sb.h);

    ctx.strokeStyle = sHover ? '#ffffff' : '#7dffb0';
    ctx.lineWidth = 2;
    ctx.strokeRect(sb.x, sb.y, sb.w, sb.h);

    text('START', sb.x + sb.w / 2, sb.y + 31, 24,
         sHover ? '#ffffff' : '#7dffb0');
  }

  text('or choose a dive', W / 2, 270, 16, '#ffffff');

  for (const b of menuButtons()) {

    const cfg = Levels.get(b.id);
    const hover = b.unlocked && inside(b, Input.mouse);

    ctx.fillStyle = b.unlocked
      ? (hover
          ? 'rgba(107,227,255,0.28)'
          : 'rgba(107,227,255,0.12)')
      : 'rgba(60,70,80,0.25)';

    ctx.fillRect(b.x, b.y, b.w, b.h);

    ctx.strokeStyle = b.unlocked
      ? (hover ? '#ffffff' : '#6be3ff')
      : '#3a4650';

    ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y, b.w, b.h);

    const cx = b.x + b.w / 2;

    text(
      'LEVEL ' + b.id,
      cx,
      b.y + 24,
      18,
      b.unlocked ? '#8be9ff' : '#5a6772'
    );

    if (b.unlocked) {

      text(
        cfg.name,
        cx,
        b.y + 42,
        11,
        '#5fb8d6'
      );

      const stars = b.best
        ? '*'.repeat(b.best.stars) +
          '-'.repeat(3 - b.best.stars)
        : '---';

      text(stars, cx, b.y + 58, 12, '#ffd36b');

    }
    else {

      text(
        'LOCKED: beat Level 1',
        cx,
        b.y + 46,
        11,
        '#5a6772'
      );

    }
  }

  // Locked level warning
  if (game.time < lockedUntil) {

    text(
      'Beat Level 1 first!',
      W / 2,
      420,
      18,
      '#ff9aa6'
    );

  }
  else if (Math.floor(game.stateTime * 2) % 2 === 0) {

    text(
      'Click START, or press ENTER',
      W / 2,
      420,
      15,
      '#ffffff'
    );
  }

  text(
    'P: pause    H: assist ' +
    (Assist.isOn() ? 'ON' : 'OFF') +
    '    M: mute    F: effects',
    W / 2,
    452,
    12,
    '#3d7f96'
  );

  text(
    'Sound starts on your first key or click.',
    W / 2,
    472,
    12,
    '#3d7f96'
  );

  const m = Input.mouse;

  ctx.strokeStyle = '#3d7f96';
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.arc(m.x, m.y, 8, 0, Math.PI * 2);
  ctx.stroke();
}

// ---------- IMPACT GAUGE ----------
function drawImpactGauge(y) {

  const eta = nextImpactEta();

  if (!isFinite(eta)) {

    text(
      'NEXT IMPACT: --',
      W - 30,
      y,
      12,
      '#5a6f8a',
      'right'
    );

    return;
  }

  const locked = game.interf.canceled;
  const urgent = eta < 1.6;

  const col = locked
    ? '#7dffb0'
    : urgent
      ? '#ff6b7a'
      : '#ffb347';

  text(
    'NEXT IMPACT ' + eta.toFixed(1) + 's',
    W - 30,
    y,
    13,
    col,
    'right'
  );

  const bx = W - 150;
  const bw = 120;

  const f = 1 - Math.min(1, eta / 5);

  ctx.fillStyle = '#12394d';
  ctx.fillRect(bx, y + 8, bw, 8);

  ctx.fillStyle = col;
  ctx.fillRect(bx, y + 8, bw * f, 8);

  ctx.strokeStyle = '#2f89ad';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx, y + 8, bw, 8);

  text(
    locked
      ? 'LOCKED: hold it!'
      : urgent
        ? 'GET ON A DIAMOND!'
        : 'standing by',
    W - 30,
    y + 32,
    11,
    col,
    'right'
  );
}

// ---------- HUD ----------
function renderHud() {

  const rig = game.rig;
  const p = Rig.pathLengths(rig);
  const ch = Rig.chamberAt(rig, rig.t);
  const high = ch.state === 'high';

  // Left column
  text(
    'SPLITTER  ' + (rig.t * 100).toFixed(1) + '%',
    30, 40, 14, '#ffd36b', 'left'
  );

  text(
    'Path A: ' + Math.round(p.a) +
    '   Path B: ' + Math.round(p.b),
    30, 60, 12, '#5fb8d6', 'left'
  );

  text(
    'Path difference: ' + Math.round(game.interf.delta),
    30, 78, 12, '#5fb8d6', 'left'
  );

  text(
    'CHAMBER: ' + (high ? 'HIGH FRICTION' : 'ZERO FRICTION'),
    30, 104, 14,
    high ? '#ffb347' : '#6be3ff',
    'left'
  );

  const ready = rig.toggleCd <= 0;

  ctx.fillStyle = '#12394d';
  ctx.fillRect(30, 114, 120, 8);

  ctx.fillStyle = ready ? '#7dffb0' : '#5fb8d6';

  ctx.fillRect(
    30,
    114,
    120 * (ready ? 1 : 1 - rig.toggleCd / 0.6),
    8
  );

  text(
    ready ? 'FLIP READY [SPACE]' : 'recharging...',
    160, 122, 11, '#5fb8d6', 'left'
  );

  if (game.gradients.list.length) {

    if (game.zone) {

      text(
        'PRESSURE: ' + Math.round(game.zone.depth * 100) + '%',
        30, 146, 14, '#c9b3ff', 'left'
      );

      text(
        high
          ? 'Current: resisted (high friction)'
          : 'Current: STRONG (zero friction)',
        30, 164, 11,
        high ? '#ffb347' : '#6be3ff',
        'left'
      );

      if (game.push.crush > 0) {

        const blink = Math.floor(game.time * 6) % 2 === 0;

        text(
          'CRUSHING! HULL TAKING DAMAGE',
          30, 184, 13,
          blink ? '#ff6b7a' : '#ffb3bd',
          'left'
        );
      }

    }
    else {

      text(
        'Pressure: clear',
        30, 146, 12, '#5a6f8a', 'left'
      );

    }
  }

  // Right column
  text(
    'RIPPLES SENT: ' + game.ripples.spawned,
    W - 30, 40, 14, '#ff9aa6', 'right'
  );

  text(
    'CANCELED: ' + game.ripples.canceled,
    W - 30, 60, 12, '#7dffb0', 'right'
  );

  text(
    'LEAKED: ' + game.ripples.leaked,
    W - 30, 78, 12, '#ff6b7a', 'right'
  );

  Damage.drawBar(
    ctx,
    game.damage,
    W - 230,
    104,
    200,
    14
  );

  if (game.repairFlash > 0) {

    ctx.strokeStyle =
      'rgba(125,255,176,' + game.repairFlash + ')';

    ctx.lineWidth = 3;
    ctx.strokeRect(W - 232, 102, 204, 18);
  }

  const base = game.cfg.ripples.speed;

  if (game.ripples.speed > base * 1.01) {

    text(
      'Ripple speed +' +
      Math.round((game.ripples.speed / base - 1) * 100) +
      '%',
      W - 30, 140, 12, '#ff9aa6', 'right'
    );
  }

  if (game.streak >= 1) {

    text(
      'STREAK x' + game.streak,
      W - 30,
      164,
      14 + Math.round(8 * game.streakPulse),
      '#ffd36b',
      'right'
    );
  }

  const rep = game.cfg.repair;

  if (game.repairT > 0) {

    text(
      'HULL REPAIRED +' + game.repairAmt,
      W - 30, 184, 13, '#7dffb0', 'right'
    );

  }
  else if (
    rep &&
    game.streak > 0 &&
    game.damage.hp < game.damage.max
  ) {

    text(
      'Repair in ' + (rep.every - (game.streak % rep.every)),
      W - 30, 184, 11, '#5fb8d6', 'right'
    );
  }

  drawImpactGauge(214);
}

// ---------- GAME SCENE ----------
function renderScene() {

  const n = game.cfg.gradients.length;

  text(
    'LEVEL ' + game.level,
    W / 2, 34, 20
  );

  text(
    game.cfg.name +
    '  |  Depth gradients: ' +
    (n ? n + ' active' : 'none'),
    W / 2, 52, 12, '#5fb8d6'
  );

  Level.drawProgress(
    ctx,
    game.lvl,
    game.ripples,
    W / 2,
    62
  );

  ctx.save();

  const zoom = 1 + 0.012 * game.punch;

  ctx.translate(W / 2, H / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-W / 2, -H / 2);

  Damage.applyShake(ctx, game.damage, game.time);

  Ripples.drawChannels(
    ctx,
    game.ripples,
    game.time
  );

  Gradients.draw(
    ctx,
    game.gradients,
    game.rig,
    game.time
  );

  Rig.draw(
    ctx,
    game.rig,
    game.time,
    Input.mouse
  );

  Gradients.drawZoneRing(
    ctx,
    game.zone,
    Rig.splitterX(game.rig),
    game.rig.y,
    game.time,
    game.push.crush > 0
  );

  Damage.drawCracks(ctx, game.damage, game.rig);

  Interference.drawMarkers(
    ctx,
    game.rig,
    game.time
  );

  Interference.drawScope(
    ctx,
    game.rig,
    330,
    200,
    300,
    110,
    game.time
  );

  Ripples.drawRipples(
    ctx,
    game.ripples,
    game.rig,
    game.time
  );

  Fx.draw(ctx, false);

  Damage.drawPopups(ctx, game.damage);

  ctx.restore();

  Damage.drawVignette(
    ctx,
    game.damage,
    W,
    H,
    game.time
  );

  renderHud();
}

// ---------- PAUSE ----------
function renderPause() {

  ctx.fillStyle = 'rgba(1,5,9,0.72)';
  ctx.fillRect(0, 0, W, H);

  text(
    'PAUSED',
    W / 2,
    H / 2 - 20,
    46,
    '#8be9ff'
  );

  text(
    'P or click: resume    R: restart    ESC: menu',
    W / 2,
    H / 2 + 24,
    16,
    '#ffffff'
  );

  text(
    'The game also pauses when you leave the tab.',
    W / 2,
    H / 2 + 52,
    12,
    '#3d7f96'
  );
}

// ---------- PLAY RENDER ----------
function renderPlay() {

  renderScene();

  const high =
    Rig.chamberAt(game.rig, game.rig.t).state === 'high';

  const extras = {
    zone: game.zone,
    push: game.push,
    high
  };

  Level.drawHint(
    ctx,
    Level.hint(
      game.lvl,
      game.interf,
      game.ripples,
      extras
    ),
    W,
    H - 52
  );

  Level.drawIntro(
    ctx,
    game.lvl,
    game.introT,
    W,
    H
  );

  if (
    !introDone() &&
    game.stateTime > 0.4 &&
    Math.floor(game.time * 2) % 2 === 0
  ) {

    ctx.globalAlpha = Math.max(
      0,
      Math.min(1, introHold() - game.introT)
    );

    text(
      'ENTER or click to begin',
      W / 2,
      H - 70,
      15,
      '#ffffff'
    );

    ctx.globalAlpha = 1;
  }

  const m = Input.mouse;

  ctx.strokeStyle = m.down ? '#ffffff' : '#3d7f96';
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.arc(m.x, m.y, 8, 0, Math.PI * 2);
  ctx.stroke();

  text(
    'A/D or arrows: push   Drag splitter   SPACE: flip   P: pause   R: restart   ESC: menu',
    W / 2 - 60,
    H - 16,
    12,
    '#3d7f96'
  );

  text(
    '[H] ASSIST ' + (Assist.isOn() ? 'ON' : 'OFF'),
    W - 14,
    H - 32,
    12,
    !Assist.isOn()
      ? '#ff9aa6'
      : game.assistHold
        ? '#7dffb0'
        : '#5fb8d6',
    'right'
  );

  if (game.paused) {
    renderPause();
  }
}

// ---------- MAIN RENDER ----------
function render() {

  drawBackground();

  switch (game.state) {

    case STATE.MENU:
      renderMenu();
      break;

    case STATE.PLAY:
      renderPlay();
      break;

    case STATE.WIN:

      renderScene();

      Screens.drawWin(
        ctx,
        game,
        W,
        H
      );

      Fx.draw(ctx, true);
      break;

    case STATE.LOSE:

      renderScene();

      Screens.drawLose(
        ctx,
        game,
        W,
        H
      );

      break;
  }

  if (game.flash > 0) {

    ctx.fillStyle =
      'rgba(139,233,255,' +
      (game.flash * 0.35) +
      ')';

    ctx.fillRect(0, 0, W, H);
  }

  drawSoundLabel();

  Transition.draw(ctx, W, H);
}

// ---------- FIXED TIMESTEP LOOP ----------
const STEP = 1 / 60;

let last = performance.now();
let acc = 0;

function frame(now) {

  acc += Math.min(
    (now - last) / 1000,
    0.1
  );

  last = now;

  while (acc >= STEP) {

    update(STEP);
    acc -= STEP;
  }

  render();

  requestAnimationFrame(frame);
}

// ---------- URL LEVEL CHECK ----------
const q = parseInt(
  new URLSearchParams(location.search).get('level'),
  10
);

// Direct URL access also checks the level lock
if (Levels.get(q) && isUnlocked(q)) {
  startLevel(q, true);
}

requestAnimationFrame(frame);