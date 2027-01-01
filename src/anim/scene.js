// Adegan dekat serah paket (kamera diam, potong langsung tanpa zoom/putar).
import { defs, figure, pkgGroup } from './chibi.js?v=2';
import { RECIPIENTS } from './chibi.js?v=2';

function rp(n) {
  return 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
}

/** Penerima ke-(id % 2) supaya dua variasi penerima terpakai bergantian. */
export function recipientVariant(order) {
  return ((order.id % 2) + 2) % 2;
}

/** Isi SVG adegan serah paket (viewBox 0 0 120 56). */
export function handoffScene(order) {
  const v = recipientVariant(order);
  const rec = RECIPIENTS[v];
  const p = 's';
  return (
    defs(p) +
    `<rect width="120" height="56" fill="#ffe9d6"/>` +
    `<rect y="42" width="120" height="14" fill="#d9b38c"/>` +
    `<rect y="41.2" width="120" height="1.2" fill="#c79a72" opacity=".7"/>` +
    // rumah penerima di kanan
    `<g transform="translate(103 12)">` +
    `<rect x="0" y="12" width="19" height="34" rx="7" fill="url(#${p}-te)"/>` +
    `<rect x="5" y="26" width="9" height="20" rx="2.5" fill="#8a5a3b"/>` +
    `<circle cx="11.5" cy="36" r=".8" fill="#ffe3cc"/>` +
    `</g>` +
    // driver di kiri
    `<ellipse cx="31" cy="47.4" rx="13" ry="2.6" fill="#0002"/>` +
    `<g class="driver-chibi" transform="translate(31 31.5) scale(1.25)">${figure({ shirt: 'or', helmet: true }, p, { shadow: false })}</g>` +
    // penerima di kanan (melambai saat sampai, senang saat serah)
    `<ellipse cx="86" cy="47.4" rx="12" ry="2.4" fill="#0002"/>` +
    `<g class="recipient" transform="translate(86 31.5) scale(1.25)">${figure({ recipientPreset: v, waveArm: true }, p, { shadow: false })}</g>` +
    // paket di antara mereka
    `<g transform="translate(56 36)"><g class="pkg">${pkgGroup(p)}</g></g>` +
    // uang melayang
    `<g class="money-float"><text x="60" y="17" text-anchor="middle" font-size="7" font-weight="800" fill="#2e8b57" stroke="#ffffff" stroke-width=".9" paint-order="stroke">+${rp(order.v)}</text></g>` +
    ``
  );
}

export { rp };
