// Aset SVG chibi gaya mainan tanah liat. Karakter orisinal buatan sendiri.
// Semua fungsi aset mengembalikan string SVG utuh; grup dipakai untuk scene/peta.

export const PALETTE = Object.freeze({
  skin: ['#ffe3cc', '#e9a98a'],
  or: ['#c9461d', '#b43b15'],
  pu: ['#5926b8', '#4c1ea3'],
  te: ['#2d7a64', '#266956'],
  wall: ['#fffdf8', '#f5eee0'],
  box: ['#e0b06e', '#c99652'],
  // Variasi atap rumah & properti kartografi hangat
  roof1: ['#c9461d', '#b43b15'],
  roof2: ['#3d6b99', '#315880'],
  roof3: ['#cf9323', '#ba821b'],
  roof4: ['#8c4470', '#77375f'],
  leaf: ['#5d8b60', '#4d7750'],
  leaf2: ['#7ca672', '#6a9261'],
  pond: ['#9ec6d6', '#84b2c4'],
});

const ROOF_KEYS = ['te', 'roof1', 'roof2', 'roof3', 'roof4'];

export const RECIPIENTS = Object.freeze([
  { hair: '#2b1b12', shirt: 'te', style: 'bun' },
  { hair: '#6b3b1f', shirt: 'pu', style: 'short' },
]);

/** Definisi gradien dengan prefix unik agar aman saat beberapa SVG di satu halaman. */
export function defs(prefix = 'c') {
  const grads = Object.entries(PALETTE)
    .map(
      ([name, [a, b]]) =>
        `<radialGradient id="${prefix}-${name}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`,
    )
    .join('');
  return `<defs>${grads}</defs>`;
}

/**
 * Chibi kepala besar (~2,5 kepala): bayangan oval, badan, kepala, rambut/helm, wajah.
 * Wajah punya dua grup (calm & happy); CSS menampilkan happy saat serah terima.
 */
export function figure(opts = {}, prefix = 'c', { shadow = true } = {}) {
  const { shirt = 'or', hair = '#3b2418', helmet = false, waveArm = false, recipientPreset = null } = opts;
  const rec = recipientPreset == null ? null : RECIPIENTS[recipientPreset % RECIPIENTS.length];
  const shirtKey = rec ? rec.shirt : shirt;
  const hairColor = rec ? rec.hair : hair;

  const arm = waveArm
    ? `<g class="wave-arm">` +
      `<path d="M-4.6 3.2L-11.6 -3.2" stroke="url(#${prefix}-${shirtKey})" stroke-width="3.2" stroke-linecap="round"/>` +
      `<circle cx="-12.2" cy="-3.8" r="1.9" fill="url(#${prefix}-skin)"/>` +
      `</g>`
    : '';

  const head = `<circle cy="-6" r="9" fill="url(#${prefix}-skin)"/>`;

  let headTop;
  if (helmet) {
    headTop =
      `<path d="M-10.2 -5.4Q-10.2 -19.4 0 -19.4Q10.2 -19.4 10.2 -5.4Q5 -7.4 0 -7.4Q-5 -7.4 -10.2 -5.4Z" fill="url(#${prefix}-${shirtKey})"/>` +
      `<path d="M-9.8 -6.6Q0 -3.4 9.8 -6.6" fill="none" stroke="#2a2320" stroke-width=".9" opacity=".35"/>` +
      `<rect x="-10" y="-9.4" width="20" height="1.7" rx=".85" fill="#ffffff" opacity=".72"/>` +
      `<path d="M-8.8 -5.2Q-9.6 0 -6.6 2.6M8.8 -5.2Q9.6 0 6.6 2.6" fill="none" stroke="#2a2320" stroke-width=".7" opacity=".35"/>`;
  } else {
    headTop =
      `<path d="M-9 -7Q-9 -18 1 -16Q10 -15 9 -6Q3 -12 -9 -7Z" fill="${hairColor}"/>` +
      (rec && rec.style === 'bun'
        ? `<circle cx="0.5" cy="-17.6" r="3.1" fill="${hairColor}"/><circle cx="0.5" cy="-17.6" r="1.2" fill="#d9431a" opacity=".7"/>`
        : '') +
      (rec && rec.style === 'short'
        ? `<path d="M-9.2 -6.6Q-10.4 -0.6 -7.6 2.2M9.2 -6.6Q10.4 -0.6 7.6 2.2" fill="none" stroke="${hairColor}" stroke-width="2" stroke-linecap="round"/>`
        : '');
  }

  const cheeks =
    `<ellipse cx="-5.6" cy="-2" rx="1.8" ry="1" fill="#f77" opacity=".55"/>` +
    `<ellipse cx="5.6" cy="-2" rx="1.8" ry="1" fill="#f77" opacity=".55"/>`;

  const faces =
    `<g class="face-calm">` +
    `<circle cx="-3.3" cy="-5" r="1.3" fill="#2a1a14"/><circle cx="3.3" cy="-5" r="1.3" fill="#2a1a14"/>` +
    `<circle cx="-2.9" cy="-5.4" r=".4" fill="#fff"/><circle cx="3.7" cy="-5.4" r=".4" fill="#fff"/>` +
    cheeks +
    `<path d="M-2.5 -1Q0 2 2.5 -1" fill="none" stroke="#7a3b2a" stroke-width=".9" stroke-linecap="round"/>` +
    `</g>` +
    `<g class="face-happy">` +
    `<path d="M-5.2 -5.4Q-3.6 -7.6 -2 -5.4" fill="none" stroke="#2a1a14" stroke-width="1" stroke-linecap="round"/>` +
    `<path d="M2 -5.4Q3.6 -7.6 5.2 -5.4" fill="none" stroke="#2a1a14" stroke-width="1" stroke-linecap="round"/>` +
    `<ellipse cx="-5.6" cy="-2" rx="2" ry="1.1" fill="#f77" opacity=".72"/>` +
    `<ellipse cx="5.6" cy="-2" rx="2" ry="1.1" fill="#f77" opacity=".72"/>` +
    `<path d="M-3.2 -0.8Q0 3.8 3.2 -0.8Z" fill="#7a3b2a"/>` +
    `<path d="M-2.4 -0.5Q0 0.9 2.4 -0.5" fill="none" stroke="#fff" stroke-width=".7" opacity=".8"/>` +
    `</g>`;

  return (
    (shadow ? `<ellipse cy="13" rx="9" ry="2.5" fill="#0002"/>` : '') +
    arm +
    `<rect x="-6" y="1" width="12" height="12" rx="5" fill="url(#${prefix}-${shirtKey})"/>` +
    head +
    headTop +
    faces
  );
}

/** Motor dengan boks dan driver berhelm; menghadap ke kanan (+x). */
export function motorGroup(prefix = 'm', { shirt = 'or' } = {}) {
  const body = shirt === 'pu' ? '#5926b8' : '#c9461d';
  return (
    `<g class="motor">` +
    // Bayangan lembut
    `<ellipse cx=".6" cy="5.5" rx="10.6" ry="1.8" fill="#3d3832" opacity=".12"/>` +
    // Sorot lampu depan lembut
    `<path d="M8.8 -2L15.4 -4V1L8.8 -.2Z" fill="#f5d565" opacity=".4"/>` +
    // Roda belakang & depan
    `<circle cx="-6" cy="2.4" r="3.1" fill="#3d3832"/><circle cx="-6" cy="2.4" r="1.25" fill="#f5f1e8"/>` +
    `<circle cx="6" cy="2.4" r="3.1" fill="#3d3832"/><circle cx="6" cy="2.4" r="1.25" fill="#f5f1e8"/>` +
    // Bodi motor
    `<rect x="-7.5" y="-1" width="15" height="3.4" rx="1" fill="url(#${prefix}-${shirt})" stroke="#3d3832" stroke-width=".42"/>` +
    // Lampu depan
    `<circle cx="7.5" cy="-.6" r="1" fill="#f5d565" stroke="#3d3832" stroke-width=".36"/>` +
    // Boks makanan + garis strip + lampu belakang
    `<rect x="-12.4" y="-8.6" width="8.8" height="7.8" rx="2" fill="url(#${prefix}-wall)" stroke="#3d3832" stroke-width=".42"/>` +
    `<rect x="-12.1" y="-5.2" width="8.2" height="1.4" fill="${body}"/>` +
    `<rect x="-13" y="-3.2" width="1" height="2" fill="#b8292f" stroke="#3d3832" stroke-width=".28"/>` +
    // Setang
    `<path d="M5.4 0.4L8.8 -6.6" stroke="#3d3832" stroke-width="1" stroke-linecap="round"/>` +
    `<rect x="7.8" y="-9.2" width="4.4" height="1.7" rx=".6" fill="#3d3832"/>` +
    `<g transform="translate(0.8 -5.2) scale(.46)">${figure({ shirt, helmet: true }, prefix, { shadow: false })}</g>` +
    `</g>`
  );
}

/** Rumah penerima; pusat di (0,0), lebar ~13. */
export function houseGroup(prefix = 'm', variant = 0) {
  const roofKey = ROOF_KEYS[((variant | 0) % ROOF_KEYS.length + ROOF_KEYS.length) % ROOF_KEYS.length];
  return (
    // Bayangan lembut
    `<rect x="-4.1" y="-1.1" width="9.8" height="7.4" rx=".8" fill="#3d3832" opacity=".12"/>` +
    // Cerobong bata
    `<rect x="2.2" y="-7.6" width="1.9" height="3.8" fill="#c88662" stroke="#3d3832" stroke-width=".38"/>` +
    `<rect x="1.8" y="-8.1" width="2.7" height="1" rx=".25" fill="#3d3832"/>` +
    // Dinding krem hangat
    `<rect x="-4.8" y="-2" width="9.6" height="7.6" rx=".7" fill="url(#${prefix}-wall)" stroke="#3d3832" stroke-width=".42"/>` +
    `<rect x="-2.1" y="5" width="4.2" height=".9" rx=".2" fill="#e4ddd0" stroke="#3d3832" stroke-width=".3"/>` +
    // Atap pelana rapi
    `<polygon points="-6.5,-0.9 0,-7.6 6.5,-0.9" fill="url(#${prefix}-${roofKey})" stroke="#3d3832" stroke-width=".42" stroke-linejoin="round"/>` +
    // Garis tekstur atap halus
    `<path d="M-4.3 -2.6H4.3M-2.4 -4.8H2.4" stroke="#3d3832" stroke-width=".22" opacity=".18"/>` +
    // Pintu kayu + gagang
    `<rect x="-1.6" y="1.4" width="3.1" height="4.1" rx=".35" fill="#7c563c" stroke="#3d3832" stroke-width=".35"/>` +
    `<circle cx=".85" cy="3.5" r=".32" fill="#f5d565"/>` +
    // Jendela bermullion
    `<rect x="2.1" y=".1" width="2" height="2" rx=".2" fill="#fae596" stroke="#3d3832" stroke-width=".34"/>` +
    `<path d="M3.1 .1V2.1M2.1 1.1H4.1" stroke="#3d3832" stroke-width=".22"/>` +
    // Jendela kiri kecil
    `<rect x="-4.1" y=".1" width="1.8" height="2" rx=".2" fill="#fae596" stroke="#3d3832" stroke-width=".34"/>` +
    `<path d="M-3.2 .1V2.1" stroke="#3d3832" stroke-width=".22"/>`
  );
}

/** Resto pusat; pusat di (0,0), lebar ~17. */
export function restoGroup(prefix = 'm') {
  return (
    // Bayangan lembut
    `<rect x="-6.4" y="-2.2" width="14.8" height="9.2" rx="1" fill="#3d3832" opacity=".12"/>` +
    // Pot semak samping
    `<rect x="-8.6" y="3.8" width="2.2" height="2.4" rx=".4" fill="#4f826a" stroke="#3d3832" stroke-width=".36"/>` +
    `<rect x="6.4" y="3.8" width="2.2" height="2.4" rx=".4" fill="#4f826a" stroke="#3d3832" stroke-width=".36"/>` +
    // Badan resto
    `<rect x="-7.2" y="-3" width="14.4" height="9.2" rx="1" fill="url(#${prefix}-or)" stroke="#3d3832" stroke-width=".42"/>` +
    // Papan nama "Resto"
    `<rect x="-6.6" y="-9.2" width="13.2" height="4.8" rx=".8" fill="#ffffff" stroke="#3d3832" stroke-width=".42"/>` +
    `<text x="0" y="-5.85" font-size="2.75" font-weight="900" letter-spacing=".06em" text-anchor="middle" fill="#1c1917">Resto</text>` +
    // Kanopi bergaris kafe
    `<path d="M-7.8 -.8H7.8L7.1 1.5H-7.1Z" fill="#ffffff" stroke="#3d3832" stroke-width=".38" stroke-linejoin="round"/>` +
    `<rect x="-6.2" y="-.7" width="1.8" height="2.1" fill="#c9461d"/>` +
    `<rect x="-2.4" y="-.7" width="1.8" height="2.1" fill="#c9461d"/>` +
    `<rect x="1.4" y="-.7" width="1.8" height="2.1" fill="#c9461d"/>` +
    `<rect x="5.2" y="-.7" width="1.5" height="2.1" fill="#c9461d"/>` +
    // Jendela etalase & pintu
    `<rect x="-4.5" y="1.8" width="4.8" height="3.1" rx=".3" fill="#fae596" stroke="#3d3832" stroke-width=".36"/>` +
    `<path d="M-3.5 2.4L-2.2 4.3" stroke="#ffffff" stroke-width=".45" stroke-linecap="round"/>` +
    `<rect x="1.4" y="1.8" width="3" height="4.4" rx=".3" fill="#3d3832"/>` +
    `<circle cx="2" cy="4.1" r=".32" fill="#f5d565"/>`
  );
}

/** Paket makanan; pusat di (0,0), lebar ~11. */
export function pkgGroup(prefix = 's') {
  return (
    `<ellipse cy="6" rx="6" ry="1.5" fill="#0002"/>` +
    `<rect x="-5.5" y="-5" width="11" height="10" rx="2" fill="url(#${prefix}-box)"/>` +
    `<rect x="-1" y="-5" width="2" height="10" fill="#fff2d0" opacity=".9"/>` +
    `<path d="M-5.5 -1.5H5.5" stroke="#8a5a3b" stroke-width=".5" opacity=".5"/>` +
    `<path d="M-3 -5Q-4.6 -8 0 -7Q4.6 -8 3 -5Z" fill="#fff2d0"/>`
  );
}

/* ---------- Aset SVG utuh (sesuai daftar skill) ---------- */

export function assetDriver(p = 'ad') {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -25 32 44" role="img" aria-label="Driver berhelm">` +
    defs(p) +
    figure({ shirt: 'or', helmet: true }, p) +
    `</svg>`
  );
}

export function assetRecipient(variant = 0, p = 'ar') {
  const v = variant % RECIPIENTS.length;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -28 38 46" role="img" aria-label="Penerima ${v + 1}">` +
    defs(p) +
    figure({ recipientPreset: v, waveArm: true }, p) +
    `</svg>`
  );
}

export function assetMotor(p = 'am') {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-17 -15 34 26" role="img" aria-label="Motor dengan boks dan driver">` +
    defs(p) +
    motorGroup(p, { shirt: 'or' }) +
    `</svg>`
  );
}

export function assetHouse(p = 'ah', variant = 0) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-34 -38 68 56" role="img" aria-label="Rumah penerima">` +
    defs(p) +
    `<g transform="translate(0 4) scale(3.4)">${houseGroup(p, variant)}</g>` +
    `</svg>`
  );
}

export function assetResto(p = 'as') {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-38 -42 76 62" role="img" aria-label="Resto">` +
    defs(p) +
    `<g transform="translate(0 6) scale(3.4)">${restoGroup(p)}</g>` +
    `</svg>`
  );
}

export function assetPackage(p = 'ap') {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-26 -26 52 46" role="img" aria-label="Paket makanan">` +
    defs(p) +
    `<g transform="translate(0 4) scale(3)">${pkgGroup(p)}</g>` +
    `</svg>`
  );
}
