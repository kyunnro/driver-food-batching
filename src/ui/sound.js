// Suara Web Audio opsional. Tidak melempar jika AudioContext tidak tersedia.

let ac = null;
let muted = false;

export function setMuted(v) {
  muted = !!v;
}

export function isMuted() {
  return muted;
}

export function beep(...freqs) {
  if (muted) return;
  try {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    ac = ac || new AC();
    if (ac.state === 'suspended') ac.resume();
    freqs.forEach((h, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      const t = ac.currentTime + i * 0.11;
      o.frequency.value = h;
      g.gain.setValueAtTime(0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + 0.22);
    });
  } catch {
    /* audio tidak penting untuk alur */
  }
}
