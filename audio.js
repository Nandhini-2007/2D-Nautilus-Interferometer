// Trench Phase - Phase 18: synthesized sound effects (Web Audio, no files)
// Named Sfx because "Audio" is already a built-in browser constructor.
const Sfx = (() => {
  const KEY = 'trenchPhaseMuted';
  let ac = null, master = null, noiseBuf = null;
  let crushGain = null, humOsc = null, humGain = null;
  let muted = false;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) { /* ignore */ }

  // ---------- SETUP (needs a user gesture) ----------
  function init() {
    if (ac) {
      if (ac.state === 'suspended') ac.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();

    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ac.destination);

    // 2 seconds of white noise, reused by every noise effect
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // Ambient drone: two slow oscillators through a low-pass filter
    const ambFilter = ac.createBiquadFilter();
    ambFilter.type = 'lowpass';
    ambFilter.frequency.value = 220;
    const ambGain = ac.createGain();
    ambGain.gain.value = 0.07;
    for (const f of [55, 82.5]) {
      const o = ac.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f;
      o.connect(ambFilter);
      o.start();
    }
    ambFilter.connect(ambGain);
    ambGain.connect(master);

    // Crush rumble loop (silent until you sit in a crush core)
    const crushSrc = ac.createBufferSource();
    crushSrc.buffer = noiseBuf;
    crushSrc.loop = true;
    const crushFilter = ac.createBiquadFilter();
    crushFilter.type = 'lowpass';
    crushFilter.frequency.value = 170;
    crushGain = ac.createGain();
    crushGain.gain.value = 0;
    crushSrc.connect(crushFilter);
    crushFilter.connect(crushGain);
    crushGain.connect(master);
    crushSrc.start();

    // Splitter hum (silent until the splitter moves)
    humOsc = ac.createOscillator();
    humOsc.type = 'sine';
    humOsc.frequency.value = 90;
    humGain = ac.createGain();
    humGain.gain.value = 0;
    humOsc.connect(humGain);
    humGain.connect(master);
    humOsc.start();
  }

  // ---------- BUILDING BLOCKS ----------
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ac) return;
    const t = ac.currentTime + (delay || 0);
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function noise(dur, vol, cutoff, delay) {
    if (!ac) return;
    const t = ac.currentTime + (delay || 0);
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  // ---------- SOUND EFFECTS ----------
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];   // pentatonic steps for streak chimes

  function cancel(streak) {
    const semi = SCALE[Math.min(Math.max(streak, 1) - 1, SCALE.length - 1)];
    const f = 523.25 * Math.pow(2, semi / 12);
    tone(f, 0.25, 'sine', 0.16);
    tone(f * 1.5, 0.3, 'sine', 0.1, 0, 0.07);
  }
  function leak() {
    tone(140, 0.38, 'sine', 0.4, 45);
    noise(0.28, 0.3, 700);
  }
  function lock()      { tone(880, 0.14, 'sine', 0.09, 1320); }
  function flip(toHigh) {
    if (toHigh) tone(420, 0.2, 'triangle', 0.13, 200);
    else        tone(200, 0.2, 'triangle', 0.13, 420);
    noise(0.07, 0.1, 3000);
  }
  function zoneEnter() {
    tone(62, 0.7, 'sawtooth', 0.1, 34);
    noise(0.6, 0.12, 220);
  }
  function spawn()     { tone(110, 0.28, 'sine', 0.08, 70); }
  function heartbeat() {
    tone(62, 0.13, 'sine', 0.28, 40);
    tone(56, 0.15, 'sine', 0.22, 38, 0.17);
  }
  function restart()   { tone(600, 0.09, 'square', 0.05, 900); }
  function star(i) {
    const f = [784, 988, 1175][Math.min(i, 2)];
    tone(f, 0.28, 'triangle', 0.15);
  }
  function win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i === 3 ? 0.7 : 0.25, 'triangle', 0.15, 0, i * 0.13));
  }
  function lose() {
    tone(330, 0.55, 'sawtooth', 0.14, 110);
    tone(247, 0.8, 'sawtooth', 0.12, 70, 0.25);
    noise(0.6, 0.18, 400, 0.1);
  }
  function whoosh() {
    if (!ac) return;
    const t = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(200, t);
    f.frequency.exponentialRampToValueAtTime(1800, t + 0.5);
    f.frequency.exponentialRampToValueAtTime(250, t + 1.3);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t, Math.random());
    src.stop(t + 1.5);
  }

  // ---------- CONTINUOUS LOOPS ----------
  // crush: 0..1 depth in a crush core. speed: splitter speed. high: in a high-friction room.
  function setLoops(crush, speed, high) {
    if (!ac) return;
    const t = ac.currentTime;
    crushGain.gain.setTargetAtTime(crush * 0.3, t, 0.08);
    humGain.gain.setTargetAtTime(Math.min(0.06, speed * 0.08), t, 0.05);
    humOsc.frequency.setTargetAtTime(70 + speed * 140 + (high ? 0 : 30), t, 0.08);
  }

  // ---------- MUTE ----------
  function setMuted(m) {
    muted = m;
    try { localStorage.setItem(KEY, m ? '1' : '0'); } catch (e) { /* ignore */ }
    if (ac) master.gain.setTargetAtTime(m ? 0 : 0.5, ac.currentTime, 0.03);
  }
  function toggleMute() { init(); setMuted(!muted); }
  function isMuted() { return muted; }

  // Unlock audio on the first interaction, and wire up the M key
  function unlock() { init(); }
  window.addEventListener('keydown', (e) => {
    unlock();
    if (e.key.toLowerCase() === 'm' && !e.repeat) toggleMute();
  });
  window.addEventListener('mousedown', unlock);
  window.addEventListener('touchstart', unlock, { passive: true });

  return {
    cancel, leak, lock, flip, zoneEnter, spawn, heartbeat, restart,
    star, win, lose, whoosh, setLoops, toggleMute, isMuted
  };
})();