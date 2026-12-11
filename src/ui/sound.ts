let ctx: AudioContext | null = null;
let enabled = true;
export function setSoundEnabled(v: boolean) {
  enabled = v;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.15) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, ctx.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + start);
  o.stop(ctx.currentTime + start + dur);
}

function ensure() {
  if (!enabled) return false;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return true;
  } catch {
    return false;
  }
}

export const sound = {
  move() {
    if (ensure()) tone(220, 0, 0.07, 'triangle', 0.2);
  },
  capture() {
    if (ensure()) {
      tone(180, 0, 0.08, 'square', 0.08);
      tone(120, 0.05, 0.1, 'triangle', 0.15);
    }
  },
  good() {
    if (ensure()) {
      tone(660, 0, 0.12);
      tone(880, 0.1, 0.18);
    }
  },
  win() {
    if (ensure()) [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.25));
  },
  bad() {
    if (ensure()) tone(150, 0, 0.25, 'sawtooth', 0.08);
  },
};
