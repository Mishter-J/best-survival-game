// Tiny WebAudio synth: soft thuds, pickups and night growls, no files.
let audioContext = null;

export function ensureAudio() {
  if (!audioContext) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (Factory) audioContext = new Factory();
  }
  if (audioContext && audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function playTone(frequency, seconds, type, gainValue, slideTo) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + seconds);
}

export function playSwingSound() {
  playTone(320, 0.09, 'triangle', 0.05, 140);
}

export function playHitSound() {
  playTone(150, 0.12, 'square', 0.07, 70);
}

export function playPickupSound() {
  playTone(660, 0.1, 'sine', 0.06, 990);
}

export function playCraftSound() {
  playTone(440, 0.14, 'triangle', 0.07, 660);
}

export function playEatSound() {
  playTone(240, 0.16, 'sine', 0.06, 320);
}

export function playGrowlSound() {
  playTone(85, 0.4, 'sawtooth', 0.05, 55);
}
