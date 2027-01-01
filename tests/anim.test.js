// Uji aset chibi dan animasi (src/anim) — murni, tanpa DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  DUR,
  PACKAGE_BOB_MS,
} from '../src/anim/motion.js';
import {
  PALETTE,
  RECIPIENTS,
  defs,
  figure,
  motorGroup,
  houseGroup,
  restoGroup,
  pkgGroup,
  assetDriver,
  assetRecipient,
  assetMotor,
  assetHouse,
  assetResto,
  assetPackage,
} from '../src/anim/chibi.js';
import { handoffScene, recipientVariant } from '../src/anim/scene.js';
import { confettiPieces, CONFETTI_COLORS } from '../src/anim/confetti.js';
import { makeOrders } from '../src/core/index.js';

const root = fileURLToPath(new URL('..', import.meta.url));

function balancedSvg(svg, label) {
  const open = (svg.match(/<svg\b/g) || []).length;
  const close = (svg.match(/<\/svg>/g) || []).length;
  assert.equal(open, 1, `${label}: harus 1 <svg>`);
  assert.equal(close, 1, `${label}: harus 1 </svg>`);
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="[-\d. ]+"[^>]*>/, `${label}: svg wajib xmlns + viewBox`);
  // tag dibuka = ditutup untuk grup umum
  for (const tag of ['g', 'defs']) {
    const o = (svg.match(new RegExp(`<${tag}\\b`, 'g')) || []).length;
    const c = (svg.match(new RegExp(`</${tag}>`, 'g')) || []).length;
    assert.equal(o, c, `${label}: <${tag}> tidak seimbang (${o} vs ${c})`);
  }
  assert.doesNotMatch(svg, /undefined|NaN/, `${label}: ada undefined/NaN`);
}

test('durasi animasi sesuai tabel skill animasi-chibi', () => {
  assert.equal(DUR.popup, 350);
  assert.equal(DUR.depart, 300);
  assert.equal(DUR.handoff, 600);
  assert.equal(DUR.money, 1200);
  assert.equal(DUR.confetti, 1500);
  assert.equal(PACKAGE_BOB_MS, 900);
});

test('CSS: popup 350ms cubic-bezier(.22,1,.36,1), konfeti 1500ms, hormati reduced-motion', () => {
  const css = readFileSync(root + 'src/ui/styles.css', 'utf8');
  assert.match(css, /animation:\s*card-up \.35s cubic-bezier\(\.22,\s*1,\s*\.36,\s*1\)/);
  assert.match(css, /animation:\s*pkg-bob calc\(\.9s \/ var\(--spd\)\) ease-in-out infinite alternate/);
  assert.match(css, /@keyframes hand-deliver/);
  assert.match(css, /#scene\.handoff \.pkg \{ animation: hand-deliver calc\(\.6s \/ var\(--spd\)\)/);
  assert.match(css, /#scene\.handoff \.money-float \{\s*animation: money-up calc\(1\.2s \/ var\(--spd\)\) cubic-bezier\(\.22, 1, \.36, 1\) calc\(\.6s \/ var\(--spd\)\) both/);
  assert.match(css, /--spd: 1;/);
  assert.match(css, /@keyframes confetti-fall/);
  assert.match(css, /prefers-reduced-motion:\s*reduce[\s\S]*?animation:\s*none\s*!important/);
});

test('defs: gradien clay 3D untuk semua palet, prefix unik mencegah tabrakan id', () => {
  const a = defs('x');
  const b = defs('y');
  for (const key of Object.keys(PALETTE)) {
    assert.ok(a.includes(`id="x-${key}"`), `gradien ${key}`);
  }
  assert.equal((a.match(/radialGradient/g) || []).length, Object.keys(PALETTE).length * 2);
  assert.ok(b.includes('id="y-or"'));
  assert.ok(!a.includes('id="y-'));
});

test('figure: chibi kepala besar, pipi merona, bayangan oval, dua ekspresi', () => {
  const f = figure({ shirt: 'or', helmet: true }, 'p');
  assert.match(f, /<ellipse cy="13" rx="9" ry="2\.5" fill="#0002"/);
  assert.match(f, /<circle cy="-6" r="9" fill="url\(#p-skin\)"/);
  assert.match(f, /face-calm/);
  assert.match(f, /face-happy/);
  assert.match(f, /fill="#f77" opacity="\.55"/);
  // rambut/helm di atas kepala
  assert.match(f, /M-10\.2 -5\.4Q-10\.2 -19\.4 0 -19\.4/);
  // tanpa bayangan untuk di dalam motor/adegan
  assert.doesNotMatch(figure({}, 'p', { shadow: false }), /rx="9" ry="2\.5"/);
});

test('figure: 2 variasi penerima (sanggul & pendek), rambut dan baju beda', () => {
  assert.equal(RECIPIENTS.length, 2);
  assert.notEqual(RECIPIENTS[0].hair, RECIPIENTS[1].hair);
  assert.notEqual(RECIPIENTS[0].shirt, RECIPIENTS[1].shirt);
  const r0 = figure({ recipientPreset: 0, waveArm: true }, 'p');
  const r1 = figure({ recipientPreset: 1, waveArm: true }, 'p');
  assert.match(r0, new RegExp(RECIPIENTS[0].hair));
  assert.match(r1, new RegExp(RECIPIENTS[1].hair));
  assert.match(r0, /fill="url\(#p-te\)"/);
  assert.match(r1, /fill="url\(#p-pu\)"/);
  // penerima melambai
  assert.match(r0, /wave-arm/);
  // gelap/terang bergantian untuk order berurutan
  const os = makeOrders(42);
  assert.notEqual(recipientVariant(os[0]), recipientVariant(os[1]));
});

test('motor: driver berhelm, boks, dua roda, menghadap kanan', () => {
  const m = motorGroup('m', { shirt: 'pu' });
  assert.match(m, /class="motor"/);
  assert.match(m, /<circle cx="-6" cy="2\.4" r="3\.1"/);
  assert.match(m, /<circle cx="6" cy="2\.4" r="3\.1"/);
  assert.match(m, /M-10\.2 -5\.4Q-10\.2 -19\.4/, 'driver berhelm ada');
  assert.match(m, /x="-12\.4" y="-8\.6" width="8\.8" height="7\.8" rx="2"/, 'boks');
  assert.match(m, /url\(#m-wall\)/);
  assert.match(m, /url\(#m-pu\)/);
});

test('aset transportasi & bangunan: rumah, resto, paket', () => {
  const h = houseGroup('m');
  assert.match(h, /url\(#m-wall\)/);
  assert.match(h, /url\(#m-te\)/);
  const r = restoGroup('m');
  assert.match(r, /Resto/);
  assert.match(r, /url\(#m-or\)/);
  const k = pkgGroup('s');
  assert.match(k, /url\(#s-box\)/);
  assert.match(k, /rx="2"/);
});

test('enum aset (fungsi yang mengembalikan SVG): driver, 2 penerima, motor, rumah, resto, paket', () => {
  balancedSvg(assetDriver(), 'driver');
  balancedSvg(assetRecipient(0), 'penerima 0');
  balancedSvg(assetRecipient(1), 'penerima 1');
  balancedSvg(assetMotor(), 'motor');
  balancedSvg(assetHouse(), 'rumah');
  balancedSvg(assetResto(), 'resto');
  balancedSvg(assetPackage(), 'paket');
  assert.match(assetDriver(), /aria-label="Driver berhelm"/);
  assert.match(assetRecipient(1), /aria-label="Penerima 2"/);
  assert.match(assetMotor(), /aria-label="Motor dengan boks dan driver"/);
  assert.match(assetHouse(), /aria-label="Rumah penerima"/);
  assert.match(assetResto(), /aria-label="Resto"/);
  assert.match(assetPackage(), /aria-label="Paket makanan"/);
  // tidak pakai id gradien tanpa prefix yang sama
  assert.ok(!assetDriver().includes('id="skin"'));
  // semua elemen diawali prefix masing-masing
  assert.match(assetHouse(), /id="ah-wall"/);
  assert.match(assetPackage(), /id="ap-box"/);
});

test('adegan serah paket: driver kiri, penerima kanan melambai, paket di tengah, uang +Rp', () => {
  const o = { id: 3, f: 'Bakso urat', v: 14500, x: 5, y: 8 };
  const s = handoffScene(o);
  assert.match(s, /<svg|<defs>/);
  assert.match(s, /class="driver-chibi"/);
  assert.match(s, /class="recipient"/);
  assert.match(s, /wave-arm/);
  assert.match(s, /class="pkg"/);
  assert.match(s, /class="money-float"/);
  assert.match(s, /\+Rp14\.500/);
  assert.doesNotMatch(s, /undefined|NaN/);
  // penerima berbeda untuk id ganjil/genap
  assert.notEqual(handoffScene({ ...o, id: 1 }), handoffScene({ ...o, id: 2 }));
  // viewBox diatur dari HTML
  const html = readFileSync(root + 'index.html', 'utf8');
  assert.match(html, /<svg id="scene" viewBox="0 0 120 56"/);
});

test('fon tidak bermasalah: dua paket gradien di scene dan peta terpisah prefix', () => {
  const s = handoffScene({ id: 1, f: 'X', v: 1000, x: 5, y: 8 });
  assert.ok(s.includes('id="s-skin"'));
  assert.ok(!s.includes('id="m-skin"'));
  const map = readFileSync(root + 'src/ui/map-view.js', 'utf8');
  assert.match(map, /const PREFIX = 'm'/);
});

test('konfeti: jumlah, warna, deterministik dengan rng, durasi total ~1500ms', () => {
  let seed = 1;
  const rng = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const a = confettiPieces(26, rng);
  const b = confettiPieces(26, rng);
  assert.equal(a.length, 26);
  assert.notDeepEqual(a, b);
  for (const p of a) {
    assert.ok(CONFETTI_COLORS.includes(p.color));
    assert.ok(p.left >= 0 && p.left <= 100);
    assert.ok(p.delay >= 0 && p.delay <= 350);
    assert.ok(p.duration >= DUR.confetti * 0.7 && p.duration <= DUR.confetti);
    assert.ok(p.width >= 6 && p.width <= 10);
    assert.ok(p.height >= 9 && p.height <= 14);
  }
});

test('peta memakai aset chibi: rumah, resto, motor; fungsi gerak ada', () => {
  const map = readFileSync(root + 'src/ui/map-view.js', 'utf8');
  for (const fn of ['drawMap', 'moveCourier', 'placeCourier', 'spawnSmoke', 'spawnFloat', 'spawnSpark']) {
    assert.match(map, new RegExp(`export function ${fn}`), `map-view kurang ${fn}`);
  }
  assert.match(map, /motorGroup\(PREFIX/);
  assert.match(map, /houseGroup\(PREFIX\)/);
  assert.match(map, /restoGroup\(PREFIX\)/);
  // motor menghadap arah jalan
  assert.match(map, /const flip = dir === -1 \? -1 : 1/);
  assert.match(map, /scale\(\$\{flip\} 1\)/);
});

test('app.js: urutan skill dipakai — berangkat 300, serah 600, uang 1200, konfeti 1500, potong adegan', () => {
  const app = readFileSync(root + 'src/ui/app.js', 'utf8');
  assert.match(app, /DUR\.depart/);
  assert.match(app, /DUR\.handoff/);
  assert.match(app, /DUR\.money/);
  assert.match(app, /DUR\.confetti/);
  assert.match(app, /showScene\(a\)/);
  assert.match(app, /showMap\(\)/);
  assert.match(app, /els\.scene\.classList\.add\('handoff'\)/);
  assert.match(app, /spawnSmoke\(/);
  assert.match(app, /spawnFloat\(/);
  assert.match(app, /launchConfetti\(/);
  assert.match(app, /function runDual/);
  assert.match(app, /prefersReduced\(\)/);
  assert.match(app, /els\.spd\.onclick/);
  assert.match(app, /els\.skip\.onclick/);
  assert.match(app, /els\.snd\.onclick/);
  assert.match(app, /--spd/);
  assert.match(app, /launchConfetti\(els\.confetti, \{ reducedMotion: false, speed \}\)/);
});

test('antar otomatis: tanpa tombol Serahkan paket, adegan 600 ms otomatis, skip tanpa adegan', () => {
  const html = readFileSync(root + 'index.html', 'utf8');
  const app = readFileSync(root + 'src/ui/app.js', 'utf8');
  const map = readFileSync(root + 'src/ui/map-view.js', 'utf8');
  // tombol & jeda klik sudah dihapus
  assert.doesNotMatch(html, /id="hand"/);
  assert.doesNotMatch(html, /Serahkan paket/);
  assert.doesNotMatch(app, /waitHand|clickHand|els\.hand/);
  // adegan serah otomatis menunggu DUR.handoff (wait menghormati speed & reduced-motion)
  assert.match(app, /await wait\(c, DUR\.handoff\)/);
  assert.match(app, /function wait\(c, ms\)/);
  // tidak ada tween uang yang ditunggu (uang berjalan di latar)
  assert.doesNotMatch(app, /await tween\(c, DUR\.money/);
  assert.match(app, /countMoney\(before, money\)/);
  // skip = selesai langsung -> callback kesimpulan, tanpa memanggil showScene
  assert.match(app, /skip\(\) \{\s*c\.auto = true;\s*c\.finish\(\);/);
  // rumah terkirim diberi centang
  assert.match(app, /markDelivered\(els\.map, a\.id\)/);
  assert.match(map, /export function markDelivered/);
  assert.match(map, /class="check"|setAttribute\('class', 'check'\)/);
  // reduced-motion: wait tetap berjalan (tidak langsung resolve) -> adegan diam durasi sama
  const waitFn = app.slice(app.indexOf('function wait(c, ms)'), app.indexOf('function stopAnim()'));
  assert.doesNotMatch(waitFn, /c\.reduce/);
  // adu animasi memakai finish yg sama
  assert.doesNotMatch(app, /onDone\(\)/);
});

test('durasi CSS ikut kecepatan 1x/2x lewat variabel --spd', () => {
  const css = readFileSync(root + 'src/ui/styles.css', 'utf8');
  // semua animasi adegan & efek memakai calc(... / var(--spd))
  const uses = css.match(/calc\([^)]*\/ var\(--spd\)\)/g) || [];
  assert.ok(uses.length >= 5, `hanya ${uses.length} durasi memakai --spd`);
  assert.doesNotMatch(css, /#scene\.handoff \.pkg \{[^}]*transition/);
});
