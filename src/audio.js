// Web Audio: chant-techno soundtrack + SFX, all synthesized (no audio files to load).
// iOS: the context is created/resumed inside the first user gesture (unlock()).
let ctx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
let muted = localStorage.getItem('nd.muted') === '1';
let musicOn = false, nextNoteTime = 0, step = 0, timer = null;
const BPM = 128, SPB = 60 / BPM / 4; // 16th notes

export function isMuted() { return muted; }
export function setMuted(m) {
  muted = m; localStorage.setItem('nd.muted', m ? '1' : '0');
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.05);
}

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.55; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // iOS: play a silent buffer inside the gesture to fully unlock output
    const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);
  }
  if (ctx.state !== 'running') ctx.resume();
}

document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend(); else if (musicOn) ctx.resume();
});

function env(g, t, a, peak, dec, end = 0.0001) {
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(end, t + a + dec);
}
function noise(t, dur, type, freq, q, peak, bus) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); env(g, t, 0.002, peak, dur);
  s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  return f;
}
function tone(t, freq, dur, type, peak, bus, a = 0.005) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  const g = ctx.createGain(); env(g, t, a, peak, dur);
  o.connect(g).connect(bus); o.start(t); o.stop(t + a + dur + 0.05); return o;
}

// ---- Music: 4-on-the-floor techno + Gregorian-style "ah" choir chant (formant-filtered saws) ----
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
// D dorian chant phrase (one note per beat, 0 = rest)
const CHANT = [62, 62, 65, 67, 69, 69, 67, 65, 67, 69, 72, 69, 67, 65, 62, 0, 62, 65, 67, 69, 67, 65, 64, 62, 60, 62, 65, 64, 62, 62, 0, 0];
const BASS = [38, 0, 38, 50, 0, 38, 0, 50, 38, 0, 38, 50, 0, 41, 0, 43];
function kick(t) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  env(g, t, 0.002, 1.0, 0.28); o.connect(g).connect(musicBus); o.start(t); o.stop(t + 0.35);
}
function chant(t, midi, dur) {
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.16, t + 0.08); g.gain.setValueAtTime(0.16, t + dur * 0.75); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 730; f1.Q.value = 6;
  const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1090; f2.Q.value = 8;
  const f3 = ctx.createBiquadFilter(); f3.type = 'bandpass'; f3.frequency.value = 2440; f3.Q.value = 10;
  const mix = ctx.createGain(); mix.gain.value = 2.2;
  [f1, f2, f3].forEach((f) => f.connect(mix)); mix.connect(g).connect(musicBus);
  for (const [oct, det] of [[0, -7], [0, 6], [-12, 0], [-12, 9]]) {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(midi + oct); o.detune.value = det;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.2; lg.gain.value = 6; lfo.connect(lg).connect(o.detune);
    o.connect(f1); o.connect(f2); o.connect(f3); o.start(t); o.stop(t + dur + 0.05); lfo.start(t); lfo.stop(t + dur + 0.05);
  }
}
function schedule() {
  while (nextNoteTime < ctx.currentTime + 0.12) {
    const t = nextNoteTime, s = step % 16, bar = Math.floor(step / 16);
    if (s % 4 === 0) kick(t);
    if (s % 4 === 2) noise(t, 0.05, 'highpass', 8000, 0.7, 0.35, musicBus);
    if (s % 2 === 1) noise(t, 0.02, 'highpass', 10000, 0.7, 0.12, musicBus);
    if (s === 4 || s === 12) noise(t, 0.16, 'bandpass', 1800, 0.8, 0.45, musicBus);
    const b = BASS[s];
    if (b) { const o = tone(t, mtof(b), 0.16, 'sawtooth', 0.22, musicBus); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; o.disconnect(); const g = ctx.createGain(); env(g, t, 0.004, 0.22, 0.16); o.connect(lp).connect(g).connect(musicBus); }
    if (bar >= 2 && s % 4 === 0) { // choir enters after 2 bars
      const idx = ((bar - 2) * 4 + s / 4) % CHANT.length, n = CHANT[idx];
      if (n) chant(t, n, SPB * 4 * 0.98);
    }
    if (s === 0 && bar % 8 === 7) noise(t, 1.2, 'bandpass', 3000, 0.5, 0.12, musicBus); // riser sweep
    nextNoteTime += SPB; step++;
  }
}
export function startMusic() {
  if (!ctx || musicOn) return;
  musicOn = true; step = 0; nextNoteTime = ctx.currentTime + 0.08;
  musicBus.gain.setTargetAtTime(0.55, ctx.currentTime, 0.1);
  timer = setInterval(schedule, 25);
}
export function stopMusic() {
  if (!ctx || !musicOn) return;
  musicOn = false; clearInterval(timer);
  musicBus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15);
  setTimeout(() => { if (!musicOn) musicBus.gain.value = 0.55; }, 700);
}

// ---- SFX ----
export function sfx(name) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  switch (name) {
    case 'jump': { const o = tone(t, 280, 0.18, 'square', 0.12, sfxBus); o.frequency.exponentialRampToValueAtTime(720, t + 0.15); noise(t, 0.15, 'bandpass', 2500, 1, 0.12, sfxBus); break; }
    case 'slide': { const f = noise(t, 0.35, 'bandpass', 3000, 1.5, 0.3, sfxBus); f.frequency.exponentialRampToValueAtTime(500, t + 0.35); break; }
    case 'lane': { const f = noise(t, 0.12, 'bandpass', 1500, 2, 0.18, sfxBus); f.frequency.exponentialRampToValueAtTime(3500, t + 0.12); break; }
    case 'coin': { tone(t, 1318, 0.08, 'square', 0.07, sfxBus); tone(t + 0.06, 1976, 0.22, 'square', 0.07, sfxBus); break; }
    case 'hit': { const o = tone(t, 160, 0.35, 'sawtooth', 0.35, sfxBus); o.frequency.exponentialRampToValueAtTime(40, t + 0.3); noise(t, 0.3, 'lowpass', 1200, 0.7, 0.6, sfxBus); break; }
    case 'shield': { noise(t, 0.25, 'highpass', 4000, 0.7, 0.3, sfxBus); tone(t, 880, 0.3, 'triangle', 0.2, sfxBus); break; }
    case 'power': { [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.07, f, 0.25, 'triangle', 0.18, sfxBus)); break; }
    case 'land': { noise(t, 0.08, 'lowpass', 600, 0.7, 0.25, sfxBus); break; }
    case 'over': { [392, 330, 262, 196].forEach((f, i) => tone(t + i * 0.18, f, 0.35, 'triangle', 0.22, sfxBus)); break; }
    case 'win': { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(t + i * 0.12, f, 0.4, 'triangle', 0.2, sfxBus)); chant(t + 0.2, 62, 1.6); chant(t + 0.2, 69, 1.6); break; }
    case 'click': tone(t, 900, 0.05, 'square', 0.08, sfxBus); break;
  }
}
