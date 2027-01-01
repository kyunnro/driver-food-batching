// Penggambar peta SVG dengan aset chibi: rumah, resto, motor+boks, dan kontrol gerak.
import { defs, houseGroup, restoGroup, motorGroup } from '../anim/chibi.js?v=2';

const PREFIX = 'm';

function line(route) {
  return 'M50 50' + route.map((a) => `L${a.x} ${a.y}`).join('');
}

/**
 * Gambar ulang peta.
 * runs: [{ route: [order...], color }]. Rute digambar putus-putus berwarna.
 */
export function drawMap(svg, orders, runs = []) {
  let s = defs(PREFIX);
  for (const v of [15, 40, 60, 85]) {
    s += `<path d="M${v} -9V109M-7 ${v}H107" stroke="#ffffff" stroke-width="4" fill="none"/>`;
  }
  runs.forEach((q) => {
    if (!q.route.length) return;
    s += `<path class="route-line" d="${line(q.route)}" fill="none" stroke="${q.color}" stroke-width="1.4" stroke-linejoin="round" stroke-dasharray="3 2" opacity=".6"/>`;
  });
  s += `<g transform="translate(50 50) scale(1.05)">${restoGroup(PREFIX)}</g>`;

  orders.forEach((a) => {
    const inRun = runs.some((q) => q.route.some((x) => x.id === a.id));
    s +=
      `<g class="house${inRun ? ' in-run' : ''}" data-id="${a.id}" transform="translate(${a.x} ${a.y}) scale(1.12)">` +
      houseGroup(PREFIX) +
      `<text y="11.2" font-size="4.2" text-anchor="middle" font-weight="700" fill="#2a2320" stroke="#e9f3e1" stroke-width=".8" paint-order="stroke">#${a.id}</text>` +
      `</g>`;
  });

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
