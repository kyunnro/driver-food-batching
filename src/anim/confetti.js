// Konfeti ringan saat selesai (1500 ms).
import { DUR } from './motion.js?v=2';

export const CONFETTI_COLORS = Object.freeze([
  '#d9431a',
  '#6b2fd6',
  '#2e8b57',
  '#e0a100',
  '#2563a8',
  '#ff9a62',
]);

/** Data potongan konfeti deterministik dari rng (0..1). */
export function confettiPieces(count = 26, rng = Math.random) {
  const colors = CONFETTI_COLORS;
  const pieces = [];
  for (let i = 0; i < count; i++) {
    pieces.push({
      left: Math.round(rng() * 1000) / 10, // persen 0..100
      color: colors[i % colors.length],
      delay: Math.round(rng() * 350),
      duration: Math.round(DUR.confetti * (0.7 + rng() * 0.3)),
      rotate: Math.round(rng() * 180 - 90),
      width: 6 + Math.round(rng() * 4),
      height: 9 + Math.round(rng() * 5),
      round: rng() > 0.7,
    });
  }
  return pieces;
}

/**
 * Jalankan konfeti di container (elemen DOM). Mengembalikan fungsi pembersih.
 * reducedMotion: true -> tidak ada gerakan.
 */
export function launchConfetti(
  container,
  { count = 26, reducedMotion = false, rng = Math.random, speed = 1 } = {},
) {
  if (!container) return () => {};
  container.innerHTML = '';
  if (reducedMotion) return () => {};
  const sp = speed === 2 ? 2 : 1;
  const pieces = confettiPieces(count, rng);
  for (const p of pieces) {
    const el = document.createElement('span');
    el.className = 'confetti-piece';
    el.style.left = p.left + '%';
    el.style.background = p.color;
    el.style.width = p.width + 'px';
    el.style.height = p.height + 'px';
    el.style.borderRadius = p.round ? '50%' : '2px';
    el.style.animationDelay = Math.round(p.delay / sp) + 'ms';
    el.style.animationDuration = Math.max(1, Math.round(p.duration / sp)) + 'ms';
    el.style.setProperty('--rot', p.rotate + 'deg');
    container.appendChild(el);
  }
  const timer = setTimeout(() => {
    container.innerHTML = '';
  }, Math.round((DUR.confetti + 500) / sp));
  return () => {
    clearTimeout(timer);
    container.innerHTML = '';
  };
}
