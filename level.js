// Trench Phase - Phase 13: generic level runner driven by a Levels config
// (replaces level1.js: delete that file)
const Level = (() => {
  function create(cfg) {
    return { cfg, moved: false, flipped: false };
  }

  // Track what the player has tried so tutorial hints can move on
  function update(l, rig) {
    if (Math.abs(rig.t - l.cfg.rig.startT) > 0.03) l.moved = true;
    if (rig.toggleCd > 0) l.flipped = true;
  }

  function won(l, ripples) {
    return ripples.canceled >= l.cfg.target;
  }

  function hint(l, interf, ripples) {
    const left = l.cfg.target - ripples.canceled;
    const remaining = left + (left === 1 ? ' more ripple' : ' more ripples') + ' to go';
    if (!l.cfg.tutorial) return remaining;

    if (!l.moved) return 'Push the splitter with A / D, or drag it with the mouse';
    if (ripples.canceled === 0 && !interf.canceled)
      return 'Park the splitter on a green diamond. The scope goes flat when waves cancel.';
    if (!l.flipped) return 'Press SPACE to flip chambers: amber rooms are precise, cyan rooms glide';
    return remaining;
  }

  function drawProgress(ctx, l, ripples, cx, y) {
    const target = l.cfg.target;
    const w = 240, h = 12;
    const f = Math.min(1, ripples.canceled / target);
    ctx.fillStyle = '#12394d';
    ctx.fillRect(cx - w / 2, y, w, h);
    ctx.fillStyle = '#7dffb0';
    ctx.fillRect(cx - w / 2, y, w * f, h);
    ctx.strokeStyle = '#2f89ad';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - w / 2, y, w, h);
    for (let i = 1; i < target; i++) {
      const x = cx - w / 2 + (w * i) / target;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + h);
      ctx.stroke();
    }
    ctx.fillStyle = '#7dffb0';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('VENT SEAL ' + ripples.canceled + '/' + target, cx, y + h + 14);
  }

  function drawHint(ctx, msg, W, y) {
    ctx.font = '14px monospace';
    ctx.textAlign = 'center';
    const w = ctx.measureText(msg).width + 36;
    ctx.fillStyle = 'rgba(2,12,20,0.8)';
    ctx.fillRect(W / 2 - w / 2, y - 18, w, 30);
    ctx.strokeStyle = '#2f89ad';
    ctx.lineWidth = 1;
    ctx.strokeRect(W / 2 - w / 2, y - 18, w, 30);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(msg, W / 2, y + 2);
  }

  // Title card that fades out over the first 2.5 seconds
  function drawIntro(ctx, l, t, W, H) {
    const a = Math.min(1, 2.5 - t);
    if (a <= 0) return;
    ctx.fillStyle = 'rgba(1,5,9,' + (a * 0.7) + ')';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(139,233,255,' + a + ')';
    ctx.font = '36px monospace';
    ctx.fillText('LEVEL ' + l.cfg.id, W / 2, H / 2 - 30);
    ctx.font = '20px monospace';
    ctx.fillText(l.cfg.name, W / 2, H / 2 + 6);
    ctx.fillStyle = 'rgba(255,233,168,' + a + ')';
    ctx.font = '14px monospace';
    ctx.fillText(l.cfg.goal, W / 2, H / 2 + 40);
  }

  return { create, update, won, hint, drawProgress, drawHint, drawIntro };
})();