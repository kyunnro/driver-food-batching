// Penggambar peta SVG dengan aset chibi: diorama lingkungan, rumah, resto, motor+boks, dan kontrol gerak.
import { defs, houseGroup, restoGroup, motorGroup } from '../anim/chibi.js?v=4';

const PREFIX = 'm';
const ROADS = [15, 40, 60, 85];

function line(route) {
  return 'M50 50' + route.map((a) => `L${a.x} ${a.y}`).join('');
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
  const fill = alt ? '#6f9c60' : '#4a7a4f';
  return (
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    `<ellipse cx=".55" cy="1.8" rx="2.6" ry=".9" fill="#1b1917" opacity=".18"/>` +
    `<rect x="-.45" y="-1" width=".9" height="2.8" fill="#6b442b" stroke="#1b1917" stroke-width=".3"/>` +
    (alt
      ? `<polygon points="0,-5.4 -2.8,-0.8 2.8,-0.8" fill="${fill}" stroke="#1b1917" stroke-width=".4" stroke-linejoin="round"/>`
      : `<circle cx="0" cy="-2.8" r="2.35" fill="${fill}" stroke="#1b1917" stroke-width=".4"/>` +
        `<path d="M-1.1 -2.2H1.1" stroke="#1b1917" stroke-width=".22" opacity=".3"/>`) +
    `</g>`
  );
}

function bushSvg(x, y, s = 1) {
  return (
    `<g transform="translate(${x} ${y}) scale(${s})">` +
    `<ellipse cx=".3" cy=".7" rx="2" ry=".65" fill="#1b1917" opacity=".16"/>` +
    `<rect x="-1.8" y="-1.1" width="3.6" height="1.9" rx=".6" fill="#5a8a52" stroke="#1b1917" stroke-width=".35"/>` +
    `</g>`
  );
}

function drawTerrain() {
  // Blok peta arsitektural bertinta (gaya peta cetak risograph)
  const xs = [
    [-7, 11.2],
    [18.8, 36.2],
    [43.8, 56.2],
    [63.8, 81.2],
    [88.8, 107],
  ];
  const ys = [
    [-9, 11.2],
    [18.8, 36.2],
    [43.8, 56.2],
    [63.8, 81.2],
    [88.8, 109],
  ];
  let s = `<rect x="-7" y="-9" width="114" height="118" fill="#cfc7b6"/>`;
  xs.forEach(([x0, x1], xi) => {
    ys.forEach(([y0, y1], yi) => {
      const w = x1 - x0;
      const h = y1 - y0;
      const isCenter = xi === 2 && yi === 2;
      const fill = isCenter ? '#efe5cf' : (xi + yi) % 2 === 0 ? '#dbe2ca' : '#e6e9d7';
      s += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx=".7" fill="${fill}" stroke="#1b1917" stroke-width=".42"/>`;
    });
  });
  // Halaman kotak tegas di sekitar Resto pusat
  s += `<rect x="44.8" y="44.8" width="10.4" height="10.4" fill="#f7eed8" stroke="#1b1917" stroke-width=".38" stroke-dasharray="1.4 1"/>`;
  // Penanda kompas mini sudut kiri atas
  s += `<g transform="translate(-1.5 -3.5)" font-family="monospace">` +
    `<polygon points="0,-3.2 -1.6,1.2 1.6,1.2" fill="#1b1917"/>` +
    `<text x="0" y="3.4" font-size="2.3" font-weight="800" text-anchor="middle" fill="#1b1917">U</text>` +
    `</g>`;
  return s;
}

function drawRoads() {
  let s = '';
  // Badan aspal abu-krem datar
  for (const v of ROADS) {
    s += `<path d="M${v} -9V109M-7 ${v}H107" stroke="#cdc5b5" stroke-width="6.8" fill="none"/>`;
  }
  // Garis marka putus-putus tinta putih-krem
  for (const v of ROADS) {
    s += `<path d="M${v} -9V109M-7 ${v}H107" stroke="#fbf8f1" stroke-width=".48" stroke-dasharray="2.6 2.4" fill="none"/>`;
  }
  // Zebra cross tegas di persimpangan utama
  for (const ix of [40, 60]) {
    for (const iy of [40, 60]) {
      for (const d of [-1.7, -.58, .58, 1.7]) {
        s += `<rect x="${ix + d - .26}" y="${iy - 3.3}" width=".52" height="1.15" fill="#fbf8f1"/>`;
        s += `<rect x="${ix + d - .26}" y="${iy + 2.15}" width=".52" height="1.15" fill="#fbf8f1"/>`;
        s += `<rect x="${ix - 3.3}" y="${iy + d - .26}" width="1.15" height=".52" fill="#fbf8f1"/>`;
        s += `<rect x="${ix + 2.15}" y="${iy + d - .26}" width="1.15" height=".52" fill="#fbf8f1"/>`;
      }
    }
  }
  return s;
}

function drawProps(orders) {
  let s = '';
  // Kolam kontur tinta di sudut kanan atas bila kosong
  if (isClear(97, 3, orders, 7.5)) {
    s +=
      `<g transform="translate(97 2.5)">` +
      `<rect x="-5.6" y="-3.6" width="11.2" height="7.2" rx="1.6" fill="#7ab2c4" stroke="#1b1917" stroke-width=".42"/>` +
      `<path d="M-3.4 -1.2H1.2M-1.8 1H3.2" stroke="#fbf8f1" stroke-width=".38" stroke-linecap="square" opacity=".8"/>` +
      `</g>`;
  }
  // Taman bunga kotak di sudut kiri bawah bila kosong
  if (isClear(3, 97, orders, 7.5)) {
    s +=
      `<g transform="translate(3 96)">` +
      `<rect x="-5.5" y="-4" width="11" height="8" rx=".6" fill="#cfd8b8" stroke="#1b1917" stroke-width=".38"/>` +
      `<rect x="-3.4" y="-1.9" width="1.4" height="1.4" fill="#c83e1b"/>` +
      `<rect x="1.1" y="-2.2" width="1.4" height="1.4" fill="#cf9323"/>` +
      `<rect x="-1.2" y="1" width="1.4" height="1.4" fill="#fbf8f1" stroke="#1b1917" stroke-width=".25"/>` +
      `<rect x="2.2" y=".9" width="1.4" height="1.4" fill="#c83e1b"/>` +
      `</g>`;
  }

  // Pepohonan & semak tanah liat (dicek agar tidak menabrak jalan, resto, atau rumah)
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
 * runs: [{ route: [order...], color }]. Rute digambar putus-putus berwarna dengan halo kontras.
 */
export function drawMap(svg, orders, runs = []) {
  let s = defs(PREFIX);
  s += drawTerrain();
  s += drawRoads();
  s += drawProps(orders);

  // Halo putih lembut di bawah garis rute aktif agar kontras di atas aspal & taman
  runs.forEach((q) => {
    if (!q.route.length) return;
    const d = line(q.route);
    s += `<path d="${d}" fill="none" stroke="#fffdf7" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" opacity=".78"/>`;
  });
  runs.forEach((q) => {
    if (!q.route.length) return;
    s += `<path class="route-line" d="${line(q.route)}" fill="none" stroke="${q.color}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="3.2 2.1" opacity=".88"/>`;
    q.route.forEach((a) => {
      s += `<circle cx="${a.x}" cy="${a.y}" r="3.4" fill="none" stroke="${q.color}" stroke-width=".6" opacity=".4"/>`;
    });
  });

  // Landmark Resto pusat
  s += `<g transform="translate(50 50) scale(1.08)">${restoGroup(PREFIX)}</g>`;

  // Rumah penerima dengan variasi warna atap + lencana tiket #id bertinta
  orders.forEach((a) => {
    const inRun = runs.some((q) => q.route.some((x) => x.id === a.id));
    const roofVariant = ((a.id % 5) + 5) % 5;
    const houseSvg = roofVariant === 0 ? houseGroup(PREFIX) : houseGroup(PREFIX, roofVariant);
    const labelW = String(a.id).length > 1 ? 8.4 : 6.4;
    s +=
      `<g class="house${inRun ? ' in-run' : ''}" data-id="${a.id}" transform="translate(${a.x} ${a.y}) scale(1.12)">` +
      houseSvg +
      `<rect x="${(-labelW / 2 + 0.45).toFixed(2)}" y="7.7" width="${labelW}" height="4.4" rx=".5" fill="#1b1917"/>` +
      `<rect x="${(-labelW / 2).toFixed(2)}" y="7.2" width="${labelW}" height="4.4" rx=".5" fill="#fbf8f1" stroke="#1b1917" stroke-width=".42"/>` +
      `<text y="10.65" font-size="3.5" font-family="monospace" text-anchor="middle" font-weight="800" fill="#1b1917">#${a.id}</text>` +
      `</g>`;
  });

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
  const x = Math.max(8, Math.min(92, order.x));
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('class', 'fl');
  g.innerHTML =
    `<text x="${x}" y="${order.y - 10}" font-size="5" font-weight="800" text-anchor="middle" fill="${color}" stroke="#ffffff" stroke-width=".9" paint-order="stroke">${text}</text>`;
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
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('class', 'spark');
  for (let k = 0; k < 6; k++) {
    const ang = (Math.PI * 2 * k) / 6;
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', (order.x + Math.cos(ang) * 6).toFixed(2));
    c.setAttribute('cy', (order.y + Math.sin(ang) * 4).toFixed(2));
    c.setAttribute('r', '1.1');
    c.setAttribute('fill', color);
    g.appendChild(c);
  }
  fx.appendChild(g);
  setTimeout(() => g.remove(), 800);
}
