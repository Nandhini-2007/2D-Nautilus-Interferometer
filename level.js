// Trench Phase - Phase 16: level runner with escalation, briefing, and context hints
const Level = (() => {
  function create(cfg) {
    return { cfg, moved: false, flipped: false };
  }

  // Tracks tutorial progress and applies the level's difficulty ramp
  function update(l, rig, ripples) {
    if (Math.abs(rig.t - l.cfg.rig.startT) > 0.03) l.moved = true;
    if (rig.toggleCd > 0) l.flipped = true;

    if (ripples) {
      const rc = l.cfg.ripples;
      const prog = Math.min(1, ripples.canceled / l.cfg.target);
      ripples.speed = rc.speed * (1 + (rc.ramp || 0) * prog);
      ripples.spawnEvery = rc.spawnEvery * (1 - (rc.rampSpawn || 0) * prog);
    }
  }

  function won(l, ripples) {
    return ripples.canceled >= l.cfg.target;
  }

  // extras (optional): { zone, push, high }
  function hint(l, interf, ripples, extras) {
    const left = l.cfg.target - ripples.canceled;
    const remaining = left + (left === 1 ? ' more ripple' : ' more ripples') + ' to go';

    if (l.cfg.tutorial) {
      if (!l.moved) return 'Push the splitter with A / D, or drag it with the mouse';
      if (ripples.canceled === 0 && !interf.canceled)
        return 'Park the splitter on a green diamond. The scope goes flat when waves cancel.';
      if (!l.flipped) return 'Press SPACE to flip chambers: amber rooms are precise, cyan rooms glide';
      return remaining;
    }

    // Finale: react to what is happening right now
    if (extras && extras.push && extras.push.crush > 0)
      return 'Get out of the dark core! Move off the band or flip to amber.';
    if (extras && extras.zone && !extras.high)
      return 'Cyan rooms get swept by the band. Press SPACE to flip to amber.';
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

  // Title card with an optional briefing. Fades out after the hold time.
  function drawIntro(ctx, l, t, W, H) {
    const lines = l.cfg.briefing || [];
    const hold = lines.length ? 4.5 : 2.5;
    const a = Math.min(1, hold - t);
    if (a <= 0) return;

    ctx.fillStyle = 'rgba(1,5,9,' + (a * 0.75) + ')';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';

    ctx.fillStyle = 'rgba(139,233,255,' + a + ')';
    ctx.font = '36px monospace';
    ctx.fillText('LEVEL ' + l.cfg.id, W / 2, H / 2 - 60);
    ctx.font = '20px monospace';
    ctx.fillText(l.cfg.name, W / 2, H / 2 - 26);

    ctx.fillStyle = 'rgba(255,233,168,' + a + ')';
    ctx.font = '14px monospace';
    ctx.fillText(l.cfg.goal, W / 2, H / 2 + 10);

    ctx.fillStyle = 'rgba(190,160,255,' + a + ')';
    ctx.font = '13px monospace';
    lines.forEach((line, i) => {
      ctx.fillText('> ' + line, W / 2, H / 2 + 46 + i * 22);
    });
  }

  return { create, update, won, hint, drawProgress, drawHint, drawIntro };
})();