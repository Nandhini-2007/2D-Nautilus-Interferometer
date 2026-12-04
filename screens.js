// Trench Phase - Phase 11: animated win/lose screens + saved best scores
const Screens = (() => {
  const ACCEPT_DELAY = 0.5;       // seconds before ENTER/click can restart
  const SAVE_KEY = 'trenchPhaseBest';

  // ---------- SAVED BEST ----------
  function loadBest() {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; }
    catch (e) { return {}; }
  }

  // Returns true if this run is a new best
  function saveBest(level, stars, hp) {
    const best = loadBest();
    const cur = best[level];
    if (!cur || stars > cur.stars || (stars === cur.stars && hp > cur.hp)) {
      best[level] = { stars, hp };
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(best)); } catch (e) { /* ignore */ }
      return true;
    }
    return false;
  }

  // ---------- HELPERS ----------
  function ease(x) {
    x = Math.max(0, Math.min(1, x));
    return 1 - Math.pow(1 - x, 3);
  }

  function fmtTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function star(ctx, cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 ? r * 0.45 : r;
      const x = cx + Math.cos(ang) * rad, y = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function txt(ctx, s, x, y, size, color, align) {
    ctx.fillStyle = color;
    ctx.font = size + 'px monospace';
    ctx.textAlign = align || 'center';
    ctx.fillText(s, x, y);
  }

  // Shared panel: returns its top-left and size, with slide/fade applied via alpha
  function panel(ctx, W, H, t, tint, border) {
    const w = 480, h = 320;
    const a = ease(t / 0.35);
    const slide = (1 - ease(t / 0.45)) * 36;
    const x = (W - w) / 2, y = (H - h) / 2 + slide;

    ctx.fillStyle = 'rgba(1,5,9,' + (0.55 * a) + ')';
    ctx.fillRect(0, 0, W, H);

    ctx.globalAlpha = a;
    ctx.fillStyle = tint;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = border;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    return { x, y, w, h, a };
  }

  function prompt(ctx, p, t, message) {
    if (t < ACCEPT_DELAY) return;
    if (Math.floor(t * 2) % 2 === 0) {
      txt(ctx, message, p.x + p.w / 2, p.y + p.h - 22, 15, '#ffffff');
    }
  }

  // ---------- WIN ----------
  function drawWin(ctx, game, W, H) {
    const t = game.stateTime;
    const r = game.result;
    const p = panel(ctx, W, H, t, 'rgba(4,40,32,0.92)', '#7dffb0');
    const cx = p.x + p.w / 2;

    txt(ctx, 'VENT SEALED', cx, p.y + 52, 38, '#7dffb0');

    // stars pop in one by one (earned = gold, others = outline)
    for (let i = 0; i < 3; i++) {
      const sx = cx + (i - 1) * 70, sy = p.y + 112;
      const start = 0.5 + i * 0.3;
      const earned = i < r.stars;
      const k = ease((t - start) / 0.3);
      const scale = t < start ? 0 : 1 + 0.35 * (1 - k);

      if (!earned) {
        ctx.strokeStyle = '#2f6f5f';
        ctx.lineWidth = 2;
        star(ctx, sx, sy, 24);
        ctx.stroke();
      } else if (scale > 0) {
        ctx.fillStyle = '#ffd36b';
        ctx.strokeStyle = '#fff3c4';
        ctx.lineWidth = 2;
        star(ctx, sx, sy, 26 * scale);
        ctx.fill();
        ctx.stroke();
      }
    }

    // stats count up
    const k = ease((t - 0.4) / 0.9);
    const rows = [
      ['Hull remaining', Math.round(r.hp * k) + ' / ' + game.damage.max],
      ['Ripples canceled', Math.round(r.canceled * k)],
      ['Leaks', Math.round(r.leaked * k)],
      ['Time', fmtTime(r.time * k)]
    ];
    rows.forEach((row, i) => {
      const y = p.y + 176 + i * 24;
      txt(ctx, row[0], p.x + 90, y, 15, '#8be9ff', 'left');
      txt(ctx, String(row[1]), p.x + p.w - 90, y, 15, '#ffffff', 'right');
    });

    if (r.newBest && t > 1.5) {
      const pulse = 0.7 + 0.3 * Math.sin(t * 8);
      txt(ctx, 'NEW BEST!', cx, p.y + 90 + 0, 14, 'rgba(255,211,107,' + pulse + ')');
    }

    prompt(ctx, p, t, 'R / ENTER / click: play again');
    ctx.globalAlpha = 1;
  }

  // ---------- LOSE ----------
  function tipFor(r) {
    if (r.canceled === 0) return 'Tip: park the splitter on a green diamond before the ripple arrives.';
    if (r.leaked >= 3) return 'Tip: amber rooms stop the splitter fast. Use them to settle on a diamond.';
    return 'Tip: SPACE flips every room. Flip early so the splitter is in an amber room.';
  }

  function drawLose(ctx, game, W, H) {
    const t = game.stateTime;
    const r = game.result;
    const p = panel(ctx, W, H, t, 'rgba(52,6,14,0.92)', '#ff6b7a');
    const cx = p.x + p.w / 2;

    txt(ctx, 'CRUSHED BY THE DEPTHS', cx, p.y + 52, 30, '#ff6b7a');
    txt(ctx, 'Hull breached', cx, p.y + 78, 14, '#ff9aa6');

    // vent seal progress reached
    const target = Level1.CFG.target;
    const k = ease((t - 0.3) / 0.8);
    const bw = 300, bx = cx - bw / 2, by = p.y + 100;
    ctx.fillStyle = '#3a1219';
    ctx.fillRect(bx, by, bw, 14);
    ctx.fillStyle = '#7dffb0';
    ctx.fillRect(bx, by, bw * Math.min(1, r.canceled / target) * k, 14);
    ctx.strokeStyle = '#ff6b7a';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, bw, 14);
    txt(ctx, 'VENT SEAL ' + r.canceled + '/' + target, cx, by + 32, 12, '#ffc9d0');

    const rows = [
      ['Damage taken', Math.round(game.damage.taken * k)],
      ['Leaks', Math.round(r.leaked * k)],
      ['Time survived', fmtTime(r.time * k)]
    ];
    rows.forEach((row, i) => {
      const y = p.y + 172 + i * 24;
      txt(ctx, row[0], p.x + 90, y, 15, '#ffb3bd', 'left');
      txt(ctx, String(row[1]), p.x + p.w - 90, y, 15, '#ffffff', 'right');
    });

    txt(ctx, tipFor(r), cx, p.y + 266, 12, '#ffe9a8');

    prompt(ctx, p, t, 'R / ENTER / click: retry');
    ctx.globalAlpha = 1;
  }

  return { ACCEPT_DELAY, loadBest, saveBest, drawWin, drawLose };
})();