// Uji render UI murni (string HTML, tanpa DOM) + statika index.html.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { makeOrders, buildTable, solveDP, route, conclude, breakdown, grade, ordersOfMask } from '../src/core/index.js';
import { renderOffer } from '../src/ui/offer-view.js';
import { renderConclusion } from '../src/ui/conclusion-view.js';
import { rupiah, escapeHtml } from '../src/ui/format.js';

const root = fileURLToPath(new URL('..', import.meta.url));

test('rupiah: format id-ID dan tahan nilai aneh', () => {
  assert.equal(rupiah(12500), 'Rp12.500');
  assert.equal(rupiah(0), 'Rp0');
  assert.equal(rupiah(undefined), 'Rp0');
  assert.equal(rupiah('9000'), 'Rp9.000');
  assert.match(rupiah(1234567), /^Rp1\.234\.567$/);
});

test('escapeHtml: menetralkan tag dan kutip', () => {
  assert.equal(escapeHtml('<b>"x" & \'y\'</b>'), '&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;');
  assert.equal(escapeHtml('Ayam geprek'), 'Ayam geprek');
});

test('renderOffer: grade, ongkir, waktu sekarang -> berikut, tombol aktif', () => {
  const orders = makeOrders(42);
  const t = buildTable(orders);
  const a = orders[0];
  const g = grade(a);
  const html = renderOffer({
    order: a,
    index: 0,
    total: 10,
    grade: g.grade,
    color: g.color,
    nowMinutes: 0,
    nextMinutes: a.minutes,
    limit: 45,
    gotCount: 0,
  });
  assert.match(html, /Orderan masuk 1 dari 10/);
  assert.match(html, new RegExp(a.f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(html, new RegExp(`>${g.grade}</span>`));
  assert.match(html, /Rp/);
  assert.match(html, /aria-label="Grade [SABC]"/);
  assert.match(html, /id="yes" type="button" class="primary">Ambil/);
  assert.doesNotMatch(html, /id="yes"[^>]*disabled/);
  assert.match(html, /id="go" type="button" disabled/);
  assert.match(html, /diambil/i);
  assert.match(html, /grade-key/);
});

test('renderOffer: order yang membuat lewat batas -> Ambil disabled, Antonio aktif bila ada paket', () => {
  const orders = makeOrders(42);
  const t = buildTable(orders);
  const g = grade(orders[3]);
  const html = renderOffer({
    order: orders[3],
    index: 3,
    total: 10,
    grade: g.grade,
    color: g.color,
    nowMinutes: 12,
    nextMinutes: 46,
    limit: 45,
    gotCount: 2,
  });
  assert.match(html, /id="yes"[^>]*disabled/);
  assert.match(html, /id="go" type="button">Antar sekarang \(2 paket\)/);
  assert.match(html, /tidak bisa diambil/);
  assert.match(html, /12 \u2192 46 menit \/ 45 menit/);
  assert.match(html, /stat wide over/);
});

test('renderOffer: tanpa paket, Antar sekarang disabled', () => {
  const orders = makeOrders(42);
  const a = orders[1];
  const g = grade(a);
  const html = renderOffer({
    order: a,
    index: 1,
    total: 10,
    grade: g.grade,
    color: g.color,
    nowMinutes: 0,
    nextMinutes: a.minutes,
    limit: 45,
    gotCount: 0,
  });
  assert.match(html, /id="go"[^>]*disabled/);
  assert.match(html, /<b>\d+ menit \/ 45 menit<\/b>/);
});

test('kesimpulan: lima poin berwarna muncul sesuai aturan', () => {
  const orders = makeOrders(42);
  const t = buildTable(orders);
  const W = 45;
  const worst = [...t.o].sort((a, b) => a.v / a.minutes - b.v / b.minutes)[0];
  const c = conclude(t, W, [worst]);
  const html = renderConclusion(c, breakdown(t, c.mine.route), breakdown(t, c.best.route));
  // warna: oranye, ungu, hijau (seharusnya diambil), merah (sebaiknya dilewati)
  assert.match(html, /border-color:#d9431a/);
  assert.match(html, /border-color:#6b2fd6/);
  assert.match(html, /Hasilmu: /);
  assert.match(html, /Terbaik \(DP\): /);
  assert.match(html, /Selisih/);
  if (c.shouldTake.length) assert.match(html, /border-color:#2e8b57[^>]*><b class="t" style="color:#2e8b57">Seharusnya diambil/);
  if (c.shouldSkip.length) assert.match(html, /border-color:#c0262d[^>]*><b class="t" style="color:#c0262d">Sebaiknya dilewati/);
  assert.match(html, /Hitungan rutemu/);
  assert.match(html, /Hitungan rute terbaik/);
  assert.match(html, /class="calc-table"/);
  assert.match(html, /id="dual"/);
  assert.match(html, /Resto \u2192/);
  assert.match(html, / = <b>Rp/);
});

test('kesimpulan: gap 0 -> judul hebat, tanpa blok saran hijau/merah', () => {
  const orders = makeOrders(8);
  const t = buildTable(orders);
  const W = 45;
  const best = route(t, solveDP(t, W));
  const c = conclude(t, W, best);
  const html = renderConclusion(c, breakdown(t, c.mine.route), breakdown(t, c.best.route));
  assert.match(html, /Hebat, sudah paling untung!/);
  assert.doesNotMatch(html, /Seharusnya diambil/);
  assert.doesNotMatch(html, /Sebaiknya dilewati/);
  assert.match(html, /Pendapatanmu sudah maksimal/);
});

test('kesimpulan: gap 0 tapi himpunan beda tetap tidak menampilkan saran', () => {
  // seed 2 W 30: mask 579 (terbaik) vs 582 (nilai sama, himpunan beda)
  const orders = makeOrders(2);
  const t = buildTable(orders);
  const c = conclude(t, 30, ordersOfMask(t, 582));
  assert.equal(c.gap, 0);
  assert.ok(c.shouldTake.length + c.shouldSkip.length > 0);
  const html = renderConclusion(c, breakdown(t, c.mine.route), breakdown(t, c.best.route));
  assert.doesNotMatch(html, /Seharusnya diambil/);
  assert.doesNotMatch(html, /Sebaiknya dilewati/);
});

test('kesimpulan: pesan waktu tambahan aman untuk extraMinutes negatif, nol, positif', () => {
  const t = buildTable(makeOrders(1));
  const c = conclude(t, 30, [t.o[0]]);
  assert.ok(c.gap > 0);
  const ex = c.extraProfitForExtraTime;
  const html = renderConclusion(c, breakdown(t, c.mine.route), breakdown(t, c.best.route));
  if (ex.extraMinutes > 0) assert.match(html, /hanya butuh \d+ menit lagi/);
  else if (ex.extraMinutes < 0) assert.match(html, /lebih cepat dan tetap lebih untung/);
  else assert.match(html, /dalam waktu yang sama/);
  assert.doesNotMatch(html, /undefined|NaN/);
});

test('kesimpulan: pemain melewati semua order tetap menampilkan saran & rincian', () => {
  const t = buildTable(makeOrders(9));
  const c = conclude(t, 45, []);
  const html = renderConclusion(c, breakdown(t, c.mine.route), breakdown(t, c.best.route));
  assert.match(html, /Masih bisa lebih untung!/);
  assert.match(html, /Seharusnya diambil/);
  assert.doesNotMatch(html, /undefined|NaN/);
  assert.match(html, /0 = <b>0 menit<\/b>/);
});

test('statika halaman: index.html & css lengkap, tanpa build step', () => {
  const html = readFileSync(root + 'index.html', 'utf8');
  const css = readFileSync(root + 'src/ui/styles.css', 'utf8');
  const app = readFileSync(root + 'src/ui/app.js', 'utf8');
  for (const id of ['time', 'money', 'fill', 'bar', 'map', 'msg', 'W', 'start', 'spd', 'skip', 'snd', 'pop', 'card', 'seedInfo']) {
    assert.match(html, new RegExp(`id="${id}"`), `index.html kurang #${id}`);
  }
  assert.match(html, /<script type="module" src="src\/ui\/app\.js(?:\?v=\d+)?"><\/script>/);
  assert.match(html, /<link rel="stylesheet" href="src\/ui\/styles\.css(?:\?v=\d+)?">/);
  assert.ok(existsSync(root + 'src/ui/app.js'));
  // kelas CSS yang dipakai renderer
  for (const cls of ['.pop.open', '.card', '.grade', '.stat', '.pt', '.calc-table', '.fl', '@keyframes card-up', 'prefers-reduced-motion', '#scene', '#scene.handoff', '.confetti-piece', '.spark', '.smoke']) {
    assert.ok(css.includes(cls), `styles.css kurang ${cls}`);
  }
  // durasi animasi kartu 350ms + easing prototipe
  assert.match(css, /animation:\s*card-up \.35s cubic-bezier\(\.22,\s*1,\s*\.36,\s*1\)/);
  // semua id yang dipakai app.js ada di index.html atau dirender kartu
  for (const m of app.matchAll(/\$\('([a-zA-Z]+)'\)/g)) {
    const id = m[1];
    const inStatic = html.includes(`id="${id}"`);
    const inDynamic =
      readFileSync(root + 'src/ui/offer-view.js', 'utf8').includes(`id="${id}"`) ||
      readFileSync(root + 'src/ui/conclusion-view.js', 'utf8').includes(`id="${id}"`) ||
      readFileSync(root + 'src/ui/dp-view.js', 'utf8').includes(`id="${id}"`);
    assert.ok(inStatic || inDynamic, `id #${id} tidak ada di HTML mana pun`);
  }
});
