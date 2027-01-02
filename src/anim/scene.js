// Adegan dekat serah paket (kamera diam, potong langsung tanpa zoom/putar).
import { defs, figure, pkgGroup, RECIPIENTS } from './chibi.js?v=4';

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
  const roofKey = rec.shirt === 'pu' ? 'roof4' : 'te';
  return (
    defs(p) +
    // Langit pagi hangat bernuansa krem bersih (linearGradient terpisah agar hitungan radialGradient defs() tetap murni)
    `<defs><linearGradient id="${p}-sky" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#f3ece0"/><stop offset=".6" stop-color="#f9f5ee"/><stop offset="1" stop-color="#fdfbf7"/>` +
    `</linearGradient><linearGradient id="${p}-ground" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#eae3d6"/><stop offset="1" stop-color="#dad1c2"/>` +
    `</linearGradient></defs>` +
    `<rect width="120" height="56" fill="url(#${p}-sky)"/>` +
    // Cahaya matahari pagi lembut
    `<circle cx="19" cy="12" r="9.5" fill="#fff7df" opacity=".65"/>` +
    `<circle cx="19" cy="12" r="5.5" fill="#fffdf2" opacity=".9"/>` +
    // Awan bersih lembut
    `<g fill="#ffffff" opacity=".88">` +
    `<path d="M40 12.5a3.2 3.2 0 0 1 6.1-1 3.8 3.8 0 0 1 6.8.5 2.7 2.7 0 0 1-.4 5.3H41.2a2.5 2.5 0 0 1-1.2-4.8Z"/>` +
    `<path d="M77 9.5a2.6 2.6 0 0 1 5-.8 3.1 3.1 0 0 1 5.4.4 2.2 2.2 0 0 1-.3 4.3H78a2 2 0 0 1-1-3.9Z"/>` +
    `</g>` +
    // Bukit & pepohonan sage selaras peta
    `<path d="M-2 42Q18 28 40 37T82 35T122 38V44H-2Z" fill="#e5eee0" opacity=".95"/>` +
    `<path d="M-2 42Q25 33 52 39T108 37L122 40V44H-2Z" fill="#d6e4ce"/>` +
    `<circle cx="10" cy="37" r="4.5" fill="url(#${p}-leaf)" opacity=".82"/>` +
    `<circle cx="15.5" cy="38.2" r="3.4" fill="url(#${p}-leaf2)" opacity=".82"/>` +
    `<circle cx="48" cy="37.8" r="3.2" fill="url(#${p}-leaf2)" opacity=".68"/>` +
    // Trotoar / teras krem bersih
    `<rect y="42" width="120" height="14" fill="url(#${p}-ground)"/>` +
    `<rect y="41.2" width="120" height="1.5" rx=".75" fill="#ffffff" opacity=".95"/>` +
    `<path d="M0 49H120" stroke="#cbc2b2" stroke-width=".4" opacity=".48"/>` +
    `<path d="M18 42.7L12 56M42 42.7L38 56M68 42.7L71 56M95 42.7L101 56" stroke="#cbc2b2" stroke-width=".35" opacity=".4"/>` +
    // Rumah penerima di kanan dengan kanopi, pintu, keset & pot tanaman
    `<g transform="translate(101 9)">` +
    `<rect x="0" y="9" width="21" height="25" rx="3" fill="url(#${p}-wall)" stroke="#dad2c4" stroke-width=".4"/>` +
    `<path d="M-2.2 10.2Q10.5 -1 22 10.2Q10.5 13.5 -2.2 10.2Z" fill="url(#${p}-${roofKey})"/>` +
    // Kanopi pintu bergaris kecil
    `<rect x="3.5" y="16.5" width="12" height="2.4" rx=".8" fill="#ffffff"/>` +
    `<rect x="4.5" y="16.5" width="2" height="2.4" fill="#c9461d"/>` +
    `<rect x="8.5" y="16.5" width="2" height="2.4" fill="#c9461d"/>` +
    `<rect x="12.5" y="16.5" width="2" height="2.4" fill="#c9461d"/>` +
    // Pintu kayu melengkung
    `<rect x="5" y="18.6" width="9" height="15.4" rx="2.5" fill="#7c563c"/>` +
    `<rect x="6.5" y="20.4" width="6" height="4.2" rx="1" fill="#fae596" opacity=".9"/>` +
    `<circle cx="11.8" cy="27.5" r=".85" fill="#ffe3cc"/>` +
    // Keset depan pintu
    `<ellipse cx="9.2" cy="35.1" rx="5.6" ry="1.2" fill="#b48352" opacity=".7"/>` +
    `</g>` +
    // Pot tanaman kecil di sebelah pintu
    `<g transform="translate(97 43.2)">` +
    `<path d="M-2.4 -4.5H2.4L1.7 0H-1.7Z" fill="#c87854"/>` +
    `<rect x="-2.8" y="-5.2" width="5.6" height="1.2" rx=".5" fill="#da8d69"/>` +
    `<circle cx="-1.3" cy="-6.8" r="2.1" fill="url(#${p}-leaf)"/>` +
    `<circle cx="1.4" cy="-6.5" r="1.9" fill="url(#${p}-leaf2)"/>` +
    `<circle cx="0" cy="-8.2" r="1.8" fill="url(#${p}-leaf)"/>` +
    `</g>` +
    // Driver di kiri
    `<ellipse cx="31" cy="47.4" rx="13" ry="2.6" fill="#3d38321f"/>` +
    `<g class="driver-chibi" transform="translate(31 31.5) scale(1.25)">${figure({ shirt: 'or', helmet: true }, p, { shadow: false })}</g>` +
    // Penerima di kanan (melambai saat sampai, senang saat serah)
    `<ellipse cx="86" cy="47.4" rx="12" ry="2.4" fill="#3d38321f"/>` +
    `<g class="recipient" transform="translate(86 31.5) scale(1.25)">${figure({ recipientPreset: v, waveArm: true }, p, { shadow: false })}</g>` +
    // Paket di antara mereka
    `<g transform="translate(56 36)"><g class="pkg">${pkgGroup(p)}</g></g>` +
    // Uang melayang
    `<g class="money-float"><text x="60" y="17" text-anchor="middle" font-size="7" font-weight="800" fill="#1f7a4c" stroke="#ffffff" stroke-width="1.1" paint-order="stroke">+${rp(order.v)}</text></g>` +
    ``
  );
}

export { rp };
