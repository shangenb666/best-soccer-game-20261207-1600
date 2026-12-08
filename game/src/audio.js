// Golden Boot Cup: every sound is made in code with the WebAudio API — no audio
// files, no network. A tiny synth: whistle (two-tone square wave), kick thump (a
// fast pitch drop), crowd cheer (filtered noise that swells), goal horn (a low
// sawtooth chord), and UI clicks. The module is silent until the player first
// interacts, because browsers block audio before a gesture; `unlock` is called on
// the first key or click, and `enabled` is the M-key toggle the HUD shows.

let ctx = null;
let enabled = true;
let crowdGain = null;

export function setSoundEnabled(value) {
  enabled = value;
}

export function isSoundEnabled() {
  return enabled;
}

function audioContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  // A looping crowd bed, very quiet, so the stadium never sounds dead. It is built
  // from white noise through a low-pass filter, and its gain is the crowd's mood.
  const length = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  crowdGain = ctx.createGain();
  crowdGain.gain.value = 0.012;
  source.connect(filter);
  filter.connect(crowdGain);
  crowdGain.connect(ctx.destination);
  source.start();
  return ctx;
}

export function unlockAudio() {
  const ac = audioContext();
  if (ac && ac.state === 'suspended') ac.resume();
}

// Turn the crowd bed up or down for a screen: the title screen murmurs, a live
// match hums louder, the trophy screen roars once (see SFX.trophy).
export function setCrowdLevel(level) {
  if (!crowdGain || !ctx) return;
  crowdGain.gain.linearRampToValueAtTime(level, ctx.currentTime + 0.5);
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!enabled) return;
  const ac = audioContext();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, freq = 900) {
  if (!enabled) return;
  const ac = audioContext();
  if (!ac) return;
  const t0 = ac.currentTime;
  const length = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ac.createGain();
  gain.gain.value = vol;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  source.start(t0);
}

// The crowd bed swells for a few seconds after a big moment, then settles back.
export function crowdSwell(level = 0.05, seconds = 3) {
  if (!enabled || !crowdGain || !ctx) return;
  const t = ctx.currentTime;
  crowdGain.gain.cancelScheduledValues(t);
  crowdGain.gain.setValueAtTime(crowdGain.gain.value, t);
  crowdGain.gain.linearRampToValueAtTime(level, t + 0.25);
  crowdGain.gain.linearRampToValueAtTime(0.012, t + seconds);
}

export const SFX = {
  click() {
    tone(660, 0.07, 'triangle', 0.12);
  },
  kick(power = 1) {
    tone(150 + 60 * power, 0.12, 'sine', 0.35, 0, 55);
    noiseBurst(0.06, 0.12, 700);
  },
  bounce() {
    tone(220, 0.06, 'sine', 0.1, 0, 120);
  },
  whistle(times = 1) {
    // A referee whistle is two short blasts, or three at full time.
    for (let i = 0; i < times; i += 1) {
      tone(2350, 0.28, 'square', 0.07, i * 0.38);
      tone(2450, 0.28, 'square', 0.05, i * 0.38);
    }
  },
  goalHorn() {
    tone(196, 0.9, 'sawtooth', 0.16, 0);
    tone(262, 0.9, 'sawtooth', 0.14, 0);
    tone(330, 0.9, 'sawtooth', 0.12, 0.05);
    noiseBurst(1.2, 0.1, 1200);
    crowdSwell(0.07, 5);
  },
  save() {
    tone(520, 0.12, 'triangle', 0.16, 0, 300);
    crowdSwell(0.04, 2);
  },
  tackle() {
    noiseBurst(0.12, 0.2, 500);
  },
  post() {
    tone(880, 0.25, 'sine', 0.18, 0, 620);
  },
  shootoutGoal() {
    tone(523, 0.3, 'triangle', 0.16);
    tone(659, 0.3, 'triangle', 0.16, 0.12);
    crowdSwell(0.05, 3);
  },
  trophy() {
    // A little fanfare: C E G C, each note stepping up.
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => tone(n, 0.5, 'triangle', 0.16, i * 0.18));
    crowdSwell(0.06, 6);
  },
};
