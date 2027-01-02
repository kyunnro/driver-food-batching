// Uji fitur "pilih lawan Adu animasi" (Greedy / Greedy Feasible / Knapsack / DP).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  makeOrders,
  buildTable,
  compareAll,
  conclude,
  breakdown,
  buildDuel,
  solveDuelOpponent,
  normalizeOpponent,
  DUEL_OPPONENTS,
  DUEL_DEFAULT,
  PLAYER_COLOR,
} from '../src/core/index.js';
import {
  renderConclusion,
  duelOptionButtons,
  duelRowHtml,
} from '../src/ui/conclusion-view.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const app = readFileSync(root + 'src/ui/app.js', 'utf8');
const css = readFileSync(root + 'src/ui/styles.css', 'utf8');
const view = readFileSync(root + 'src/ui/conclusion-view.js', 'utf8');

test('DUEL_OPPONENTS: 4 pilihan berurutan, default DP, label & warna unik', () => {
  assert.deepEqual(DUEL_OPPONENTS.map((o) => o.id), ['greedy', 'greedyFeasible', 'knapsack', 'dp']);
  assert.deepEqual(DUEL_OPPONENTS.map((o) => o.label), ['Greedy', 'Greedy Feasible', 'Knapsack', 'DP']);
  assert.equal(DUEL_DEFAULT, 'dp');
  const colors = new Set(DUEL_OPPONENTS.map((o) => o.color));
  assert.equal(colors.size, 4);
  for (const o of DUEL_OPPONENTS) {
    assert.notEqual(o.color, PLAYER_COLOR, 'warna lawan beda dari kurir pemain');
    assert.match(o.color, /^#[0-9a-f]{6}$/i);
  }
  // default DP = ungu yang sudah dipakai sebelumnya
  assert.equal(DUEL_OPPONENTS.find((o) => o.id === 'dp').color, '#6b2fd6');
  assert.equal(PLAYER_COLOR, '#d9431a');
});

test('normalizeOpponent: id tak dikenal kembali ke DP', () => {
  assert.equal(normalizeOpponent('greedy'), 'greedy');
  assert.equal(normalizeOpponent('knapsack'), 'knapsack');
  assert.equal(normalizeOpponent('greedyFeasible'), 'greedyFeasible');
  assert.equal(normalizeOpponent('dp'), 'dp');
  assert.equal(normalizeOpponent('evil'), 'dp');
  assert.equal(normalizeOpponent(undefined), 'dp');
  assert.equal(normalizeOpponent(null), 'dp');
});

test('solver lawan memakai tabel, seed, order, dan shift yang sama (nilai cocok compareAll)', () => {
  for (const shift of [30, 45, 60]) {
    for (const seed of [1, 2, 7, 8, 42]) {
      const orders = makeOrders(seed);
      const t = buildTable(orders);
      const all = compareAll(t, shift);
      for (const o of DUEL_OPPONENTS) {
        const r = solveDuelOpponent(t, shift, o.id);
        assert.equal(r.id, o.id);
        assert.equal(r.label, o.label);
        assert.equal(r.color, o.color);
        assert.equal(r.value, all[o.id].value, `seed ${seed} W${shift} ${o.id} nilai`);
        assert.equal(r.minutes, all[o.id].actualMinutes, `seed ${seed} W${shift} ${o.id} menit`);
        assert.equal(r.withinLimit, all[o.id].actualMinutes <= shift);
        assert.equal(r.withinLimit, all[o.id].withinLimit);
        assert.equal(r.overBy, Math.max(0, all[o.id].actualMinutes - shift));
        assert.deepEqual(r.route.map((a) => a.id), all[o.id].orders.map((a) => a.id));
        assert.equal(r.count, r.route.length);
      }
      // default = DP
      const dflt = solveDuelOpponent(t, shift);
      assert.equal(dflt.id, 'dp');
      assert.equal(dflt.value, all.dp.value);
      assert.equal(dflt.withinLimit, true);
    }
  }
});

test('buildDuel: pemain (Kamu) sama dengan conclude; skor/riwayat tidak dihitung ulang', () => {
  const orders = makeOrders(8);
  const t = buildTable(orders);
  const W = 30;
  const mine = [orders[2]];
  const c = conclude(t, W, mine);
  for (const o of DUEL_OPPONENTS) {
    const d = buildDuel(t, W, mine, o.id);
    assert.equal(d.W, W);
    assert.equal(d.mine.id, 'mine');
    assert.equal(d.mine.label, 'Kamu');
    assert.equal(d.mine.color, PLAYER_COLOR);
    assert.equal(d.mine.value, c.mine.value);
    assert.equal(d.mine.minutes, c.mine.minutes);
    assert.equal(d.mine.withinLimit, c.mine.withinLimit);
    assert.equal(d.mine.overBy, Math.max(0, c.mine.minutes - W));
    assert.deepEqual(d.mine.route.map((a) => a.id), c.mine.route.map((a) => a.id));
    assert.equal(d.opponent.id, o.id);
    assert.equal(d.opponent.color, o.color);
    assert.equal(d.opponent.label, o.label);
    assert.equal(d.opponent.withinLimit, d.opponent.minutes <= W);
    assert.equal(d.opponent.overBy, Math.max(0, d.opponent.minutes - W));
  }
  // id tak dikenal -> DP
  assert.equal(buildDuel(t, W, mine, 'ngawur').opponent.id, 'dp');
});

test('lawan bisa melewati batas: Greedy/Knapsack kena, DP & Greedy Feasible selalu muat', () => {
  let sawOverK = 0;
  let sawOverG = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const t = buildTable(makeOrders(seed));
    const W = 30;
    for (const id of ['greedy', 'greedyFeasible', 'knapsack', 'dp']) {
      const r = solveDuelOpponent(t, W, id);
      assert.equal(r.withinLimit, r.minutes <= W, `seed ${seed} ${id}`);
      if (id === 'greedyFeasible' || id === 'dp') assert.equal(r.withinLimit, true, `seed ${seed} ${id} harus muat`);
      if (!r.withinLimit) assert.ok(r.overBy > 0, `seed ${seed} ${id} overBy`);
      if (id === 'greedy' && !r.withinLimit) sawOverG++;
      if (id === 'knapsack' && !r.withinLimit) sawOverK++;
    }
  }
  assert.ok(sawOverG > 0, 'harus ada kasus Greedy lewat batas');
  assert.ok(sawOverK > 0, 'harus ada kasus Knapsack lewat batas');
});

test('duelOptionButtons: 4 tombol, tombol terpilih active + aria-pressed, default DP', () => {
  const html = duelOptionButtons();
  assert.equal((html.match(/class="duel-opt/g) || []).length, 4);
  for (const o of DUEL_OPPONENTS) {
    assert.match(html, new RegExp(`data-opp="${o.id}"`));
    assert.ok(html.includes(o.label));
    assert.ok(html.includes(o.color));
  }
  assert.match(html, /class="duel-opt active" data-opp="dp" aria-pressed="true"/);
  assert.equal((html.match(/aria-pressed="true"/g) || []).length, 1);
  assert.equal((html.match(/aria-pressed="false"/g) || []).length, 3);
  const sel = duelOptionButtons('greedy');
  assert.match(sel, /class="duel-opt active" data-opp="greedy" aria-pressed="true"/);
});

test('duelRowHtml: nama, swatch warna, ongkir, waktu; yang lewat batas ditandai teks + kelas', () => {
  const ok = duelRowHtml({ id: 'dp', label: 'DP', color: '#6b2fd6', value: 80000, minutes: 40, withinLimit: true, overBy: 0 }, 45);
  assert.match(ok, /data-courier="dp"/);
  assert.match(ok, /class="duel-swatch" style="background:#6b2fd6"/);
  assert.match(ok, /class="duel-name">DP</);
  assert.match(ok, /class="duel-val">Rp80\.000</);
  assert.match(ok, /class="duel-min">40 mnt</);
  assert.match(ok, /muat &le; 45 mnt/);
  assert.doesNotMatch(ok, /duel-over|lewat batas/);
  assert.doesNotMatch(ok, /class="duel-courier over"/);

  const over = duelRowHtml({ id: 'greedy', label: 'Greedy', color: '#b45309', value: 90000, minutes: 52, withinLimit: false, overBy: 7 }, 45);
  assert.match(over, /class="duel-courier over"/);
  assert.match(over, /class="duel-over">lewat batas \+7 mnt</);
  assert.match(over, /class="duel-val">Rp90\.000</);
  assert.match(over, /class="duel-min">52 mnt</);
  assert.doesNotMatch(over, /muat &le; 45/);
});

test('renderConclusion: menampilkan pilihan lawan (default DP) + baris dua kurir', () => {
  const orders = makeOrders(8);
  const t = buildTable(orders);
  const W = 30;
  const mine = [orders[2]];
  const c = conclude(t, W, mine);
  const opts = DUEL_OPPONENTS.map((o) => buildDuel(t, W, mine, o.id).opponent);
  const mineRacer = buildDuel(t, W, mine, 'dp').mine;
  const html = renderConclusion(c, breakdown(t, c.mine.route), breakdown(t, c.best.route), {
    selected: 'dp',
    mine: mineRacer,
    opponents: opts,
  });
  assert.match(html, /id="duelPick"/);
  assert.match(html, /Lawan adu animasi/);
  assert.equal((html.match(/data-opp="/g) || []).length, 4);
  for (const o of DUEL_OPPONENTS) assert.ok(html.includes(`data-opp="${o.id}"`), o.id);
  // default DP aktif
  assert.match(html, /class="duel-opt active" data-opp="dp" aria-pressed="true"/);
  // dua kurir: Kamu + DP, lengkap dengan ongkir & waktu
  assert.match(html, /data-courier="mine"/);
  assert.match(html, /class="duel-name">Kamu</);
  assert.match(html, /data-courier="dp"/);
  assert.match(html, /class="duel-name">DP</);
  assert.ok(html.includes(c.mine.value.toLocaleString('id-ID')));
  assert.ok(html.includes(`${c.best.minutes} mnt`));
  assert.match(html, /id="dual"/);
  assert.doesNotMatch(html, /undefined|NaN/);
});

test('renderConclusion: lawan terpilih Greedy yang lewat batas ditandai di baris kurir', () => {
  // cari seed yang Greedy-nya melewati batas 30 menit
  let found = null;
  for (let seed = 1; seed <= 30 && !found; seed++) {
    const t = buildTable(makeOrders(seed));
    const g = solveDuelOpponent(t, 30, 'greedy');
    if (!g.withinLimit) found = { t, g, orders: makeOrders(seed) };
  }
  assert.ok(found, 'harus ada seed Greedy lewat batas');
  const { t, orders } = found;
  const W = 30;
  const mine = [orders[0]];
  const c = conclude(t, W, mine);
  const opts = DUEL_OPPONENTS.map((o) => buildDuel(t, W, mine, o.id).opponent);
  const mineRacer = buildDuel(t, W, mine, 'dp').mine;
  const html = renderConclusion(c, breakdown(t, c.mine.route), breakdown(t, c.best.route), {
    selected: 'greedy',
    mine: mineRacer,
    opponents: opts,
  });
  assert.match(html, /class="duel-opt active" data-opp="greedy" aria-pressed="true"/);
  assert.match(html, /data-courier="mine"/);
  assert.match(html, /data-courier="greedy"/);
  assert.match(html, /class="duel-courier over" data-courier="greedy"/);
  assert.match(html, /class="duel-over">lewat batas \+/);
  assert.doesNotMatch(html, /data-courier="dp"/);
  // skor tetap dari DP: blok Terbaik (DP) & Selisih tidak berubah
  assert.match(html, /Terbaik \(DP\): /);
  assert.match(html, /Hitungan rute terbaik/);
});

test('app.js: pemilih lawan memakai buildDuel + solver yang ada, runDual tetap, skor/riwayat tidak berubah', () => {
  // pilihan lawan dari daftar DUEL_OPPONENTS, default DP
  assert.match(app, /DUEL_OPPONENTS\.map\(\(o\) => buildDuel\(table, W, got, o\.id\)\.opponent\)/);
  assert.match(app, /let selectedOpponent = DUEL_DEFAULT/);
  assert.match(app, /normalizeOpponent\(btn\.dataset\.opp\)/);
  assert.match(app, /startDual\(c, selectedOpponent\)/);
  assert.match(app, /function startDual\(c, opponentId = DUEL_DEFAULT\)/);
  assert.match(app, /const duel = buildDuel\(table, W, got, opponentId\)/);
  // runDual yang sudah ada dipakai; dua run: pemain & lawan
  assert.match(app, /function runDual\(c, runs\)/);
  assert.match(app, /route: duel\.mine\.route, color: duel\.mine\.color/);
  assert.match(app, /route: duel\.opponent\.route, color: duel\.opponent\.color/);
  // tidak ada lagi rute DP hardcode di startDual
  const startDualSrc = app.slice(app.indexOf('function startDual('), app.indexOf('/* ---------- Tombol global'));
  assert.doesNotMatch(startDualSrc, /solveDP\(/);
  assert.doesNotMatch(startDualSrc, /#6b2fd6/);
  // legenda nama, warna, ongkir, waktu + tanda lewat batas
  assert.match(app, /function showDuelLegend\(duel\)/);
  assert.match(app, /div\.className = 'duel-legend'/);
  assert.match(app, /duelRowHtml\(duel\.mine, W\) \+ duelRowHtml\(duel\.opponent, W\)/);
  assert.match(app, /hideDuelLegend\(\);/);
  // skor & riwayat: hanya satu addHistoryEntry, isinya tetap score/mineValue/bestValue dari conclude
  assert.equal((app.match(/addHistoryEntry\(/g) || []).length, 1);
  assert.match(app, /score: c\.score,\s*mineValue: c\.mine\.value,\s*bestValue: c\.best\.value/);
  assert.match(app, /const c = conclude\(table, W, got\)/);
  // baris kurir di layar kesimpulan diperbarui saat pilih lawan (tanpa menyentuh skor)
  assert.match(app, /rowsEl\.innerHTML = duelRowHtml\(duelMine, W\) \+ duelRowHtml\(chosen, W\)/);
  assert.match(view, /export function duelOptionButtons/);
  assert.match(view, /export function duelRowHtml/);
});

test('CSS: kelas pemilih lawan & legenda ada; tema dasar tidak diganti', () => {
  for (const cls of ['.duel-pick', '.duel-options', '.duel-opt', '.duel-opt.active', '.duel-courier', '.duel-courier.over', '.duel-over', '.duel-swatch', '.duel-legend']) {
    assert.ok(css.includes(cls), `styles.css kurang ${cls}`);
  }
  // tema paten Faiz (Crisp Dispatch Utility)
  assert.match(css, /--font-sans:\s*"Plus Jakarta Sans"/);
  assert.match(css, /--font-mono:\s*"JetBrains Mono"/);
  assert.match(css, /--ink:\s*#1b1917/);
});
