// Penggambar peta SVG dengan aset chibi: kartografi bersih, rumah, resto, motor+boks, dan sinkronisasi rute.
import { defs, houseGroup, restoGroup, motorGroup } from '../anim/chibi.js?v=5';

const PREFIX = 'm';
const ROADS = [15, 40, 60, 85];

// Blok tanah (kotak) peta; rumah diletakkan di tengah blok agar tidak keluar kotak.
const LOT_XS = [
  [-7, 11.2],
  [18.8, 36.2],
  [43.8, 56.2],
  [63.8, 81.2],
  [88.8, 107],
];
const LOT_YS = [
  [-9, 11.2],
  [18.8, 36.2],
  [43.8, 56.2],
  [63.8, 81.2],
  [88.8, 109],
];
const COL_CENTERS = LOT_XS.map(([a, b]) => (a + b) / 2);
const ROW_CENTERS = LOT_YS.map(([a, b]) => (a + b) / 2);
export const LOT_BOUNDS = Object.freeze({
  xs: Object.freeze(LOT_XS.map((p) => Object.freeze([...p]))),
  ys: Object.freeze(LOT_YS.map((p) => Object.freeze([...p]))),
});
export const HOUSE_SCALE = 0.78;
// Pusat vertikal gambar rumah + label + kemungkinan centang (satuan lokal houseGroup):
// bounds -9.1..11.6 -> 1.25. Menjaga centang tetap di dalam kotak setelah rumah terkirim.
const HOUSE_CENTER_Y = 1.25;
// Kaki/ambang pintu rumah (lokal y=5.9) dipakai sebagai titik jangkar rute & kurir.
const HOUSE_DOOR_Y = 5.9;
// Ukuran lokal gambar rumah + label + centang: tinggi 20.7 (-9.1..11.6), lebar 14.6 (-6.5..8.1).
const LOCAL_H = 20.7;
const LOCAL_W = 14.6;
const MARGIN = 0.5; // jarak aman dari garis kotak

function nearestIndex(v, centers) {
  let bi = 0;
  let bd = Infinity;
  for (let i = 0; i < centers.length; i++) {
    const d = Math.abs(v - centers[i]);
    if (d < bd) {
      bd = d;
      bi = i;
    }
  }
  return bi;
}

/**
 * Posisi gambar rumah di tengah blok kotak:
 * { cx, cy (tengah blok), tx, ty (translate rumah), scale }.
 * Skala menyesuaikan tinggi blok: baris tengah (blok pendek 12.4) memakai rumah lebih kecil
 * agar rumah + label + centang tetap muat di dalam kotak.
 */
export function housePlacement(order) {
  const ci = nearestIndex(order.x, COL_CENTERS);
  const ri = nearestIndex(order.y, ROW_CENTERS);
  const cx = COL_CENTERS[ci];
  const cy = ROW_CENTERS[ri];
  const [x0, x1] = LOT_XS[ci];
  const [y0, y1] = LOT_YS[ri];
  const fitH = (y1 - y0 - 2 * MARGIN) / LOCAL_H;
  const fitW = (x1 - x0 - 2 * MARGIN) / LOCAL_W;
  const scale = Math.max(0.3, Math.min(HOUSE_SCALE, fitH, fitW));
  return { cx, cy, scale, tx: cx, ty: cy - HOUSE_CENTER_Y * scale };
}

/** Titik jangkar di depan pintu rumah (tengah blok + kaki rumah) untuk rute, kurir, +Rp, kilau. */
export function mapPoint(order) {
  const { cx, cy, scale } = housePlacement(order);
  return { x: cx, y: cy + (HOUSE_DOOR_Y - HOUSE_CENTER_Y) * scale };
}

function line(route) {
  return 'M50 50' + route.map((a) => {
    const p = mapPoint(a);
    return `L${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
  }).join('');
}

function rp(n) {
  return 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
}

function isClear(x, y, orders, minDist = 8.2) {
  // Jaga jarak dari resto pusat (50,50) dan seluruh rumah order
  if (Math.hypot(x - 50, y - 50) < 12.5) return false;
  // Jaga jarak dari sumbu jalan utama
  for (const r of ROADS) {
    if (Math.abs(x - r) < 4.9 || Math.abs(y - r) < 4.9) return false;
  }
  for (const o of orders) {
    if (Math.hypot(x - o.x, y - o.y) < minDist) return false;
  }
  return true;
}

function treeSvg(x, y, s = 1, alt = false) {
  const fill = alt ? '#8cb380' : '#739e70';
  const stroke = alt ? '#6f9664' : '#5b8259';
  return (
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    `<ellipse cx=".4" cy="1.8" rx="2.4" ry=".85" fill="#3d3832" opacity=".1"/>` +
    `<rect x="-.42" y="-1" width=".84" height="2.7" rx=".25" fill="#8b6b52" stroke="#6b523e" stroke-width=".26"/>` +
    (alt
      ? `<polygon points="0,-5.3 -2.7,-0.8 2.7,-0.8" fill="${fill}" stroke="${stroke}" stroke-width=".34" stroke-linejoin="round"/>`
      : `<circle cx="0" cy="-2.8" r="2.3" fill="${fill}" stroke="${stroke}" stroke-width=".34"/>` +
        `<circle cx="-.6" cy="-3.4" r=".7" fill="#ffffff" opacity=".2"/>`) +
    `</g>`
  );
}

function bushSvg(x, y, s = 1) {
  return (
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    `<ellipse cx=".25" cy=".7" rx="1.9" ry=".6" fill="#3d3832" opacity=".09"/>` +
    `<rect x="-1.8" y="-1.1" width="3.6" height="1.9" rx=".95" fill="#85ab7c" stroke="#6a8f62" stroke-width=".3"/>` +
    `</g>`
  );
}

function drawTerrain() {
  // Kartografi editorial hangat (Apple Maps / dispatch utility)
  const xs = LOT_XS;
  const ys = LOT_YS;
  let s = `<rect x="-7" y="-9" width="114" height="118" fill="#f1ede5"/>`;
  xs.forEach(([x0, x1], xi) => {
    ys.forEach(([y0, y1], yi) => {
      const w = x1 - x0;
      const h = y1 - y0;
      const isCenter = xi === 2 && yi === 2;
      const isPark = !isCenter && ((xi === 0 && yi === 4) || (xi === 4 && yi === 0) || (xi === 1 && yi === 1) || (xi === 3 && yi === 3));
      const fill = isCenter ? '#fbf7f0' : isPark ? '#e8efe2' : '#f9f6f0';
      s += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="1.1" fill="${fill}" stroke="#dad3c7" stroke-width=".35"/>`;
    });
  });
  // Plaza Resto pusat dengan batas aksen putus-putus vermilion lembut
  s += `<rect x="44.8" y="44.8" width="10.4" height="10.4" rx="1.4" fill="#fdf6ee" stroke="#c9461d" stroke-width=".42" stroke-dasharray="1.4 1.1" opacity=".78"/>`;
  // Indikator kompas minimal di sudut kiri atas
  s +=
    `<g transform="translate(-1.5 -3.5)" font-family="system-ui, sans-serif">` +
    `<polygon points="0,-3 -1.35,1 0,.2 1.35,1" fill="#78716c"/>` +
    `<text x="0" y="3.3" font-size="2.2" font-weight="700" text-anchor="middle" fill="#78716c">U</text>` +
    `</g>`;
  return s;
}

function drawRoads() {
  let s = '';
  // Tepi trotoar lembut di bawah badan jalan
  for (const v of ROADS) {
    s += `<path d="M${v} -9V109M-7 ${v}H107" stroke="#e0d9cc" stroke-width="7.3" fill="none"/>`;
  }
  // Badan jalan putih bersih
  for (const v of ROADS) {
    s += `<path d="M${v} -9V109M-7 ${v}H107" stroke="#ffffff" stroke-width="6.6" fill="none"/>`;
  }
  // Garis tengah putus-putus halus
  for (const v of ROADS) {
    s += `<path d="M${v} -9V109M-7 ${v}H107" stroke="#d8d0c3" stroke-width=".42" stroke-dasharray="2.4 2.6" fill="none"/>`;
  }
  // Zebra cross halus di persimpangan utama
  for (const ix of [40, 60]) {
    for (const iy of [40, 60]) {
      for (const d of [-1.65, -.55, .55, 1.65]) {
        s += `<rect x="${ix + d - .24}" y="${iy - 3.25}" width=".48" height="1.05" rx=".15" fill="#e6dfd3"/>`;
        s += `<rect x="${ix + d - .24}" y="${iy + 2.2}" width=".48" height="1.05" rx=".15" fill="#e6dfd3"/>`;
        s += `<rect x="${ix - 3.25}" y="${iy + d - .24}" width="1.05" height=".48" rx=".15" fill="#e6dfd3"/>`;
        s += `<rect x="${ix + 2.2}" y="${iy + d - .24}" width="1.05" height=".48" rx=".15" fill="#e6dfd3"/>`;
      }
    }
  }
  return s;
}

function drawProps(orders) {
  let s = '';
  // Kolam lembut di sudut kanan atas bila kosong
  if (isClear(97, 3, orders, 7.5)) {
    s +=
      `<g transform="translate(97 2.5)">` +
      `<rect x="-5.6" y="-3.6" width="11.2" height="7.2" rx="2.2" fill="#cde1ea" stroke="#a6c4d1" stroke-width=".38"/>` +
      `<path d="M-3.2 -1.1H1.1M-1.6 1H3" stroke="#ffffff" stroke-width=".36" stroke-linecap="round" opacity=".82"/>` +
      `</g>`;
  }
  // Taman bunga lembut di sudut kiri bawah bila kosong
  if (isClear(3, 97, orders, 7.5)) {
    s +=
      `<g transform="translate(3 96)">` +
      `<rect x="-5.5" y="-4" width="11" height="8" rx="1.2" fill="#dde8d4" stroke="#c3d3b8" stroke-width=".35"/>` +
      `<circle cx="-2.7" cy="-1.2" r=".8" fill="#d97757" opacity=".85"/>` +
      `<circle cx="1.8" cy="-1.5" r=".8" fill="#dfa943" opacity=".85"/>` +
      `<circle cx="-.5" cy="1.6" r=".8" fill="#ffffff" stroke="#c9c1b4" stroke-width=".25"/>` +
      `<circle cx="2.9" cy="1.5" r=".8" fill="#d97757" opacity=".85"/>` +
      `</g>`;
  }

  // Pepohonan & semak (dicek agar tidak menabrak jalan, resto, atau rumah)
  const treeSpots = [
    [3, 2, .95, false],
    [25, 3, .85, true],
    [50, 3, .88, false],
    [73, 2, .9, true],
    [98, 25, .92, false],
    [3, 26, .88, true],
    [26, 27, .9, false],
    [73, 27, .95, true],
    [3, 50, .86, false],
    [27, 50, .85, true],
    [73, 50, .86, false],
    [97, 50, .92, true],
    [27, 73, .92, false],
    [50, 73, .88, true],
    [73, 73, .9, false],
    [98, 73, .88, true],
    [27, 97, .92, false],
    [50, 97, .86, true],
    [73, 97, .9, false],
    [97, 97, .95, true],
  ];
  for (const [x, y, sc, alt] of treeSpots) {
    if (isClear(x, y, orders, 8.6)) s += treeSvg(x, y, sc, alt);
  }

  const bushSpots = [
    [8.2, 6.2, .8],
    [32, 8.2, .75],
    [68, 7.6, .78],
    [91, 91, .8],
    [8.4, 72, .75],
    [92.5, 32, .75],
    [32, 92, .75],
    [67.5, 92, .72],
    [45.5, 45.2, .62],
    [54.5, 54.8, .62],
  ];
  for (const [x, y, sc] of bushSpots) {
    if (isClear(x, y, orders, 7.2)) s += bushSvg(x, y, sc);
  }
  return s;
}

/**
 * Gambar ulang peta.
 * runs: [{ route: [order...], color }].
 * state (opsional): { activeId, takenRoute, skippedIds, previewRoute, over, activeOrder }.
 */
export function drawMap(svg, orders, runs = [], state = null) {
  let s = defs(PREFIX);
  s += drawTerrain();
  s += drawRoads();
  s += drawProps(orders);

  // Pratinjau rute bila order aktif diambil (putus-putus lembut dengan halo putih)
  if (state?.previewRoute?.length) {
    const pd = line(state.previewRoute);
    const previewColor = state.over ? '#b8292f' : '#c9461d';
    s += `<path d="${pd}" fill="none" stroke="#ffffff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" opacity=".82"/>`;
    s += `<path class="route-preview" d="${pd}" fill="none" stroke="${previewColor}" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="2.2 2.2" opacity="0.55"/>`;
  }

  // Rute optimal sementara yang sudah diambil pemain (garis solid vermilion dengan halo putih)
  if (state?.takenRoute?.length) {
    const td = line(state.takenRoute);
    s += `<path d="${td}" fill="none" stroke="#ffffff" stroke-width="3.3" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>`;
    s += `<path class="route-taken" d="${td}" fill="none" stroke="#c9461d" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" opacity=".94"/>`;
  }

  // Halo putih lembut di bawah garis rute aktif agar kontras di atas jalan & taman
  runs.forEach((q) => {
    if (!q.route.length) return;
    const d = line(q.route);
    s += `<path d="${d}" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" opacity=".86"/>`;
  });
  runs.forEach((q) => {
    if (!q.route.length) return;
    s += `<path class="route-line" d="${line(q.route)}" fill="none" stroke="${q.color}" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="3.2 2.1" opacity=".9"/>`;
    q.route.forEach((a) => {
      const p = mapPoint(a);
      s += `<circle cx="${p.x}" cy="${p.y}" r="3.4" fill="none" stroke="${q.color}" stroke-width=".6" opacity=".4"/>`;
    });
  });

  // Landmark Resto pusat
  s += `<g transform="translate(50 50) scale(1.08)">${restoGroup(PREFIX)}</g>`;

  // Rumah penerima: ditempatkan di tengah blok kotak, diskala agar rumah + label muat di dalam kotak.
  // Variasi warna atap + pill #id bersih & indikator status tawaran tetap dipertahankan.
  let activePill = '';
  const activeAccent = state?.over ? '#b8292f' : '#c9461d';
  orders.forEach((a) => {
    const inRun = runs.some((q) => q.route.some((x) => x.id === a.id));
    const isActive = state != null && a.id === state.activeId;
    const takenIdx = state?.takenRoute ? state.takenRoute.findIndex((x) => x.id === a.id) : -1;
    const isTaken = takenIdx >= 0;
    const isSkipped = Boolean(state?.skippedIds?.has(a.id));

    const classes = ['house'];
    if (inRun) classes.push('in-run');
    if (isActive) classes.push('house-active');
    if (isTaken) classes.push('house-taken');
    if (isSkipped) classes.push('house-skipped');

    const roofVariant = ((a.id % 5) + 5) % 5;
    const houseSvg = roofVariant === 0 ? houseGroup(PREFIX) : houseGroup(PREFIX, roofVariant);
    const labelW = String(a.id).length > 1 ? 8.6 : 6.6;
    const { tx, ty, scale } = housePlacement(a);

    const pillFill = isActive ? activeAccent : '#ffffff';
    const pillStroke = isActive ? activeAccent : isTaken ? '#c9461d' : '#cfc7ba';
    const pillInk = isActive ? '#ffffff' : isTaken ? '#c9461d' : '#1c1917';

    const targetRing = isActive
      ? `<circle class="house-target-ring" cx="0" cy="-.6" r="8.2" fill="${activeAccent}" fill-opacity=".1" stroke="${activeAccent}" stroke-width=".95"/>`
      : '';
    const stopBadge = isTaken
      ? `<g class="house-stop-badge" transform="translate(-5.6 -6.2)">` +
        `<circle r="2.65" fill="#c9461d" stroke="#ffffff" stroke-width=".55"/>` +
        `<text y=".95" font-size="2.9" font-family="system-ui, sans-serif" font-weight="800" text-anchor="middle" fill="#ffffff">${takenIdx + 1}</text>` +
        `</g>`
      : '';

    s +=
      `<g class="${classes.join(' ')}" data-id="${a.id}" transform="translate(${tx} ${ty}) scale(${scale})"${isSkipped ? ' opacity=".46"' : ''}>` +
      targetRing +
      houseSvg +
      stopBadge +
      `<rect x="${(-labelW / 2).toFixed(2)}" y="7.1" width="${labelW}" height="4.4" rx="1.6" fill="${pillFill}" stroke="${pillStroke}" stroke-width=".42"/>` +
      `<text y="10.45" font-size="3.2" font-family="system-ui, sans-serif" text-anchor="middle" font-weight="700" fill="${pillInk}">#${a.id}</text>` +
      `</g>`;

    if (isActive) {
      const orderInfo = state.activeOrder || a;
      const text = `#${a.id} · ${rp(orderInfo.v)}`;
      const pillW = Math.max(19, text.length * 1.58 + 3.4);
      const pp = mapPoint(a);
      const px = Math.max(8, Math.min(92, pp.x));
      const py = Math.max(-6.5, pp.y - 13);
      activePill =
        `<g class="house-offer-pill" transform="translate(${px.toFixed(2)} ${py.toFixed(2)})">` +
        `<rect x="${(-pillW / 2).toFixed(2)}" y="-2.5" width="${pillW.toFixed(2)}" height="5" rx="2.2" fill="#ffffff" stroke="${activeAccent}" stroke-width=".55"/>` +
        `<text y=".95" font-size="2.7" font-family="system-ui, sans-serif" font-weight="700" text-anchor="middle" fill="#1c1917">${text}</text>` +
        `</g>`;
    }
  });

  if (activePill) s += activePill;

  // Kurir motor+boks
  runs.forEach((q, i) => {
    const shirt = i ? 'pu' : 'or';
    s +=
      `<g class="courier courier-${i}" id="courier${i}" data-run="${i}" transform="translate(50 50)">` +
      motorGroup(PREFIX, { shirt }) +
      `</g>`;
  });

  s += '<g id="fx"></g>';
  svg.innerHTML = s;
}

/**
 * Pindahkan motor ke (x,y). Menghadap arah jalan (+x = kanan, -x = kiri);
 * k: 0..1 progres langkah (untuk memantul kecil saat berangkat).
 */
export function moveCourier(svg, i, x, y, dir = 1) {
  const g = svg.querySelector(`#courier${i}`);
  if (!g) return;
  const flip = dir === -1 ? -1 : 1;
  g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${flip} 1)`);
}

/** Letakkan motor diam di titik (mis. awal rute di resto atau di depan rumah). */
export function placeCourier(svg, i, x, y, dir = 1) {
  moveCourier(svg, i, x, y, dir);
}

/** Asap 3 bulatan saat berangkat. */
export function spawnSmoke(svg, x, y, color = '#c9b8aa') {
  const fx = svg.querySelector('#fx');
  if (!fx) return;
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  for (let k = 0; k < 3; k++) {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', (x - 10 - k * 3).toFixed(2));
    c.setAttribute('cy', (y + 2 - k * 1.2).toFixed(2));
    c.setAttribute('r', String(2.8 - k * 0.5));
    c.setAttribute('fill', color);
    c.setAttribute('class', `smoke smoke-${k}`);
    g.appendChild(c);
  }
  fx.appendChild(g);
  setTimeout(() => g.remove(), 700);
}

/** +Rp melayang di atas rumah. */
export function spawnFloat(svg, order, text, color) {
  const fx = svg.querySelector('#fx');
  if (!fx) return;
  const p = mapPoint(order);
  const x = Math.max(8, Math.min(92, p.x));
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('class', 'fl');
  g.innerHTML =
    `<text x="${x}" y="${(p.y - 11).toFixed(2)}" font-size="5" font-weight="800" text-anchor="middle" fill="${color}" stroke="#ffffff" stroke-width=".9" paint-order="stroke">${text}</text>`;
  fx.appendChild(g);
  setTimeout(() => g.remove(), 1300);
}

/** Tanda centang di rumah yang sudah diantar (idempoten). */
export function markDelivered(svg, id) {
  const house = svg.querySelector(`.house[data-id="${id}"]`);
  if (!house || house.querySelector('.check')) return;
  house.classList.add('delivered');
  const ns = 'http://www.w3.org/2000/svg';
  const g = document.createElementNS(ns, 'g');
  g.setAttribute('class', 'check');
  const c = document.createElementNS(ns, 'circle');
  c.setAttribute('cx', '5.4');
  c.setAttribute('cy', '-6.4');
  c.setAttribute('r', '2.7');
  c.setAttribute('fill', '#2e8b57');
  c.setAttribute('stroke', '#ffffff');
  c.setAttribute('stroke-width', '0.6');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', 'M4.2 -6.5L5.1 -5.5L6.7 -7.4');
  p.setAttribute('fill', 'none');
  p.setAttribute('stroke', '#ffffff');
  p.setAttribute('stroke-width', '1');
  p.setAttribute('stroke-linecap', 'round');
  p.setAttribute('stroke-linejoin', 'round');
  g.appendChild(c);
  g.appendChild(p);
  house.appendChild(g);
}

/** Kilau singkat di rumah saat paket diserahkan. */
export function spawnSpark(svg, order, color) {
  const fx = svg.querySelector('#fx');
  if (!fx) return;
  const p = mapPoint(order);
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('class', 'spark');
  for (let k = 0; k < 6; k++) {
    const ang = (Math.PI * 2 * k) / 6;
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', (p.x + Math.cos(ang) * 6).toFixed(2));
    c.setAttribute('cy', (p.y + Math.sin(ang) * 4).toFixed(2));
    c.setAttribute('r', '1.1');
    c.setAttribute('fill', color);
    g.appendChild(c);
  }
  fx.appendChild(g);
  setTimeout(() => g.remove(), 800);
}
