// All sound is synthesized with WebAudio: no audio files, no network.
// A crack is filtered noise, a thud is a low sine drop, a detonation is
// both at once, and the radio blips when the foreman speaks.
export function makeAudio() {
  let ctx = null;
  let enabled = true;
  function ac() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch (e) {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function noiseBurst(freq, dur, gain) {
    const c = ac();
    if (!c || !enabled) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const g = c.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(c.destination);
    src.start();
  }
  function tone(freq, dur, gain, slideTo) {
    const c = ac();
    if (!c || !enabled) return;
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  }
  return {
    unlock() { ac(); },
    toggle() { enabled = !enabled; return enabled; },
    get enabled() { return enabled; },
    crack(materialFreq) {
      noiseBurst(materialFreq ?? 800, 0.12, 0.25);
      tone(180, 0.09, 0.12, 70);
    },
    thud(strength) {
      tone(95, 0.16, Math.min(0.3, 0.08 + strength * 0.2), 45);
    },
    blast() {
      noiseBurst(320, 0.7, 0.5);
      tone(70, 0.8, 0.5, 28);
    },
    clink() { tone(1250, 0.06, 0.08, 900); },
    radio() { tone(880, 0.07, 0.06); setTimeout(() => tone(1170, 0.07, 0.06), 90); },
    win() {
      [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.22, 0.12), i * 110));
    },
    place() { tone(420, 0.05, 0.08, 300); },
  };
}
