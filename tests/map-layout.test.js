// Uji kerapian peta: rumah + label + centang harus muat di dalam kotak blok tanah.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { makeOrders } from '../src/core/index.js';
import { housePlacement, mapPoint, HOUSE_SCALE, LOT_BOUNDS } from '../src/ui/map-view.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const map = readFileSync(root + 'src/ui/map-view.js', 'utf8');
const app = readFileSync(root + 'src/ui/app.js', 'utf8');

// Bounds lokal gambar rumah (houseGroup + label #id + centang delivered markDelivered).
const LOCAL = {
  minX: -6.5, // atap kiri
  maxX: 8.1, // lingkaran centang (5.4 + 2.7)
  minY: -9.1, // centang (top -6.4 - 2.7; atap -8.1)
  maxY: 11.6, // bawah label (7.2 + 4.4)
};

test('semua 20 spot order: rumah + label + centang muat di dalam kotak bloknya', () => {
  const orders = makeOrders(5, 20);
  assert.equal(orders.length, 20);
  for (const a of orders) {
    const { cx, cy, tx, ty, scale } = housePlacement(a);
    // cari blok yang memuat pusat rumah (cx, cy)
    const bx = LOT_BOUNDS.xs.find(([x0, x1]) => cx > x0 && cx < x1);
    const by = LOT_BOUNDS.ys.find(([y0, y1]) => cy > y0 && cy < y1);
    assert.ok(bx && by, `order #${a.id} (${a.x},${a.y}) tidak punya blok`);
    const [x0, x1] = bx;
    const [y0, y1] = by;
    const left = tx + LOCAL.minX * scale;
    const right = tx + LOCAL.maxX * scale;
    const top = ty + LOCAL.minY * scale;
    const bottom = ty + LOCAL.maxY * scale;
    assert.ok(left >= x0, `#${a.id} (${a.x},${a.y}) kiri ${left.toFixed(2)} < ${x0}`);
    assert.ok(right <= x1, `#${a.id} (${a.x},${a.y}) kanan ${right.toFixed(2)} > ${x1}`);
    assert.ok(top >= y0, `#${a.id} (${a.x},${a.y}) atas ${top.toFixed(2)} < ${y0}`);
    assert.ok(bottom <= y1, `#${a.id} (${a.x},${a.y}) bawah ${bottom.toFixed(2)} > ${y1}`);
    // tetap ada margin dari garis kotak (tidak menempel)
    assert.ok(left - x0 >= 0.5 && x1 - right >= 0.5, `margin kiri/kanan #${a.id}`);
    assert.ok(top - y0 >= 0.4 && y1 - bottom >= 0.4, `margin atas/bawah #${a.id}`);
    // titik jangkar (pintu) juga di dalam blok
    const p = mapPoint(a);
    assert.ok(p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1, `anchor #${a.id}`);
  }
});

test('housePlacement: tiap spot order dapat blok unik & terpusat (tidak ada yang bertumpuk)', () => {
  const orders = makeOrders(9, 20);
  const cells = new Set();
  const anchors = new Set();
  for (const a of orders) {
    const { cx, cy } = housePlacement(a);
    cells.add(`${cx},${cy}`);
    const p = mapPoint(a);
    anchors.add(`${p.x.toFixed(2)},${p.y.toFixed(2)}`);
  }
  assert.equal(cells.size, 20, '20 order harus menempati 20 blok berbeda');
  assert.equal(anchors.size, 20);
  // sumbu 20 order harus menempati 20 blok berbeda; baris tengah (blok pendek) memakai skala lebih kecil
  const scales = new Set(orders.map((a) => housePlacement(a).scale.toFixed(3)));
  assert.ok(scales.size >= 2, 'skala menyesuaikan tinggi blok (baris tengah lebih kecil)');
  for (const a of orders) {
    const { scale } = housePlacement(a);
    assert.ok(scale > 0.5 && scale <= HOUSE_SCALE, `skala #${a.id} di rentang wajar`);
  }
  // rumah tidak diletakkan di koordinat mentah order (yang menempel tepi blok)
  const rawEdge = orders.filter((a) => {
    const { cx, cy } = housePlacement(a);
    return Math.abs(cx - a.x) < 0.01 && Math.abs(cy - a.y) < 0.01;
  });
  assert.equal(rawEdge.length, 0, 'tidak boleh ada rumah di koordinat mentah yang keluar kotak');
});

test('map-view: rumah memakai housePlacement + HOUSE_SCALE; rute, kurir, +Rp, kilau memakai mapPoint', () => {
  assert.match(map, /export function housePlacement/);
  assert.match(map, /export function mapPoint/);
  assert.match(map, /const \{ tx, ty, scale \} = housePlacement\(a\)/);
  assert.match(map, /transform="translate\(\$\{tx\} \$\{ty\}\) scale\(\$\{scale\}\)"/);
  // skala menyesuaikan tinggi blok; baris tengah yang pendek memakai skala lebih kecil dari HOUSE_SCALE
  assert.match(map, /const scale = Math\.max\(0\.3, Math\.min\(HOUSE_SCALE, fitH, fitW\)\)/);
  assert.match(map, /function line\(route\)[\s\S]*?mapPoint\(a\)/);
  assert.match(map, /q\.route\.forEach\(\(a\) => \{\s*const p = mapPoint\(a\)/);
  assert.match(map, /export function spawnFloat[\s\S]*?const p = mapPoint\(order\)/);
  assert.match(map, /export function spawnSpark[\s\S]*?const p = mapPoint\(order\)/);
  // skala lebih kecil dari sebelumnya (1.12) agar muat
  assert.ok(HOUSE_SCALE < 1.12);
});

test('app.js: gerak kurir memakai mapPoint (titik pintu rumah), bukan koordinat mentah', () => {
  assert.match(app, /import \{[^}]*mapPoint[^}]*\} from '\.\/map-view\.js/);
  assert.match(app, /const from = prev \? mapPoint\(prev\) : HUB;/);
  assert.match(app, /const to = mapPoint\(a\);/);
  assert.match(app, /const x = from\.x \+ \(to\.x - from\.x\) \* p;/);
  assert.match(app, /const y = from\.y \+ \(to\.y - from\.y\) \* p;/);
  assert.match(app, /moveCourier\(els\.map, 0, to\.x, to\.y, dir\)/);
  // runDual memakai s.to
  assert.match(app, /const to = mapPoint\(a\);/);
  assert.match(app, /px = s\.from\.x \+ \(s\.to\.x - s\.from\.x\) \* k;/);
  assert.match(app, /px = lastS\.to\.x;/);
});
