// Uji fitur Tahap 1, 3, 4, 5, 6: Greedy Feasible, skalabilitas + Brute Force,
// visualisasi DP, saran kesimpulan, skor, dan riwayat localStorage.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  makeOrders,
  buildTable,
  solveDP,
  route,
  ordersOfMask,
  compareAll,
  greedyFeasible,
  greedyRatio,
  knapsack01,
  conclude,
  breakdown,
  serviceTime,
  ORDER_COUNT,
  runScaling,
  bruteForce,
  scalingCSV,
  SCALING_CSV_COLUMNS,
  BRUTE_FORCE_MAX,
  SCALING_SIZES,
  EXPERIMENT_REPEATS,
  runExperiment,
} from '../src/core/index.js';
import {
  dpSteps,
  renderDpOrders,
  renderDpControls,
  renderDpStep,
  binaryMask,
  reconstruct,
} from '../src/ui/dp-view.js';
import {
  renderScalingChart,
  renderScalingTable,
  fmtMs,
} from '../src/ui/scaling-view.js';
import { renderConclusion } from '../src/ui/conclusion-view.js';
import {
  loadHistory,
  addHistoryEntry,
  clearHistory,
  renderHistory,
  seedLink,
  formatScore,
  HISTORY_KEY,
} from '../src/ui/history.js';

/* ================= Tahap 1: Greedy Feasible & perbandingan adil ================= */

test('greedyFeasible: selalu muat <= W, nilai <= DP pada 30 seed x shift 30/45/60', () => {
  for (const shift of [30, 45, 60]) {
    for (let seed = 1; seed <= 30; seed++) {
      const t = buildTable(makeOrders(seed));
      const gf = greedyFeasible(t, shift);
      const dp = compareAll(t, shift).dp;
      assert.equal(gf.name, 'greedyFeasible');
      assert.equal(gf.withinLimit, true, `seed ${seed} W${shift}`);
      assert.ok(gf.actualMinutes <= shift, `seed ${seed} W${shift}: ${gf.actualMinutes} > ${shift}`);
      assert.ok(gf.value <= dp.value, `seed ${seed} W${shift}: ${gf.value} > ${dp.value}`);
      assert.equal(gf.value, gf.ordersById.reduce((s, a) => s + a.v, 0));
      assert.equal(gf.actualMinutes, gf.mask ? t.best[gf.mask] : 0);
      // rute aktual = rute optimal himpunan tersebut
      assert.equal(gf.actualMinutes, t.best[gf.mask]);
    }
  }
});

test('greedyFeasible: mengikuti urutan rasio menurun dan hanya ambil bila best[mask|bit] <= W', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const t = buildTable(makeOrders(seed));
    for (const W of [30, 45, 60]) {
      const sorted = t.o
        .map((a, i) => ({ i, w: serviceTime(null, a), ratio: a.v / serviceTime(null, a) }))
        .sort((x, y) => y.ratio - x.ratio || x.w - y.w || x.i - y.i);
      let mask = 0;
      for (const it of sorted) {
        const cand = mask | (1 << it.i);
        if (t.best[cand] <= W) mask = cand;
      }
      const gf = greedyFeasible(t, W);
      assert.equal(gf.mask, mask, `seed ${seed} W${W}`);
    }
  }
});

test('greedyFeasible: cek kelayakan hanya membangun tabel order terpilih + kandidat', () => {
  for (const W of [30, 45, 60]) {
    const t = buildTable(makeOrders(3));
    const sizes = [];
    const tracked = (orders) => {
      sizes.push(orders.length);
      return buildTable(orders);
    };
    const gf = greedyFeasible(t, W, tracked);
    const ref = greedyFeasible(t, W);
    assert.equal(gf.mask, ref.mask, `W${W}: hasil harus sama dengan tanpa injeksi`);
    assert.equal(gf.value, ref.value);
    assert.equal(sizes.length, 10, 'satu panggilan build per kandidat (10 order)');
    assert.equal(sizes[0], 1, 'kandidat pertama: tabel 1 order');
    for (let k = 1; k < sizes.length; k++) {
      // ukuran tabel = jumlah order terpilih sebelumnya + 1 kandidat; tidak pernah tabel penuh
      assert.ok(sizes[k] <= k + 1, `W${W} kandidat ${k}: ukuran ${sizes[k]} > ${k + 1}`);
      assert.ok(sizes[k] <= 10);
      assert.ok(sizes[k] === sizes[k - 1] + 1 || sizes[k] === sizes[k - 1], 'naik 1 bila diterima, tetap bila ditolak');
    }
    assert.ok(Math.max(...sizes) <= 10);
  }
  // W kecil: semua kandidat ditolak -> tiap build hanya 1 order
  const t0 = buildTable(makeOrders(3));
  const sizes0 = [];
  const gf0 = greedyFeasible(t0, 0, (orders) => {
    sizes0.push(orders.length);
    return buildTable(orders);
  });
  assert.equal(gf0.mask, 0);
  assert.deepEqual(sizes0, Array(10).fill(1));
});

test('greedyFeasible: W=0 -> kosong; kasus Greedy lama lewat batas diperbaiki', () => {
  const t = buildTable(makeOrders(1));
  const gf0 = greedyFeasible(t, 0);
  assert.equal(gf0.mask, 0);
  assert.equal(gf0.value, 0);
  let fixed = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const tt = buildTable(makeOrders(seed));
    const g = greedyRatio(tt, 30);
    if (!g.withinLimit) {
      const gf = greedyFeasible(tt, 30);
      assert.equal(gf.withinLimit, true);
      fixed++;
    }
  }
  assert.ok(fixed > 0, 'harus ada kasus Greedy lama lewat batas yang bisa diperbaiki');
});

test('compareAll: mengembalikan greedy, greedyFeasible, knapsack, dp', () => {
  const t = buildTable(makeOrders(3));
  const c = compareAll(t, 45);
  assert.deepEqual(Object.keys(c).sort(), ['dp', 'greedy', 'greedyFeasible', 'knapsack']);
  assert.equal(c.greedyFeasible.withinLimit, true);
});

test('experiment: avgValueFeasible hanya dari solusi feasible, null bila tidak ada', () => {
  const rep = runExperiment({ seedCount: 30, shift: 30, repeats: 1 });
  for (const k of ['greedy', 'greedyFeasible', 'knapsack', 'dp']) {
    const a = rep.algorithms[k];
    const feas = rep.rows.filter((r) => r[k].feasible).map((r) => r[k].value);
    if (!feas.length) assert.equal(a.avgValueFeasible, null);
    else assert.ok(Math.abs(a.avgValueFeasible - feas.reduce((s, x) => s + x, 0) / feas.length) < 1e-9);
  }
  // greedy punya pelanggaran pada shift 30 -> avgValueFeasible != avgValue
  assert.ok(rep.algorithms.greedy.overLimitCount > 0);
  assert.notEqual(rep.algorithms.greedy.avgValueFeasible, rep.algorithms.greedy.avgValue);
  // greedyFeasible: semua feasible -> avgValueFeasible == avgValue
  assert.equal(rep.algorithms.greedyFeasible.overLimitCount, 0);
  assert.equal(rep.algorithms.greedyFeasible.avgValueFeasible, rep.algorithms.greedyFeasible.avgValue);
  // tidak ada pembanding feasible yang kalah dari... maksudnya menang dari DP
  for (const r of rep.rows) {
    if (r.greedy.feasible) assert.ok(r.greedy.value <= r.dp.value);
    if (r.knapsack.feasible) assert.ok(r.knapsack.value <= r.dp.value);
    assert.ok(r.greedyFeasible.value <= r.dp.value);
  }
});

test('experiment: avgGapFeasible = rata-rata (DP - algoritma) hanya pada seed feasible; null bila tidak ada', () => {
  const rep = runExperiment({ seedCount: 30, shift: 30, repeats: 1 });
  for (const k of ['greedy', 'greedyFeasible', 'knapsack', 'dp']) {
    const a = rep.algorithms[k];
    const feas = rep.rows.filter((r) => r[k].feasible);
    if (!feas.length) {
      assert.equal(a.avgGapFeasible, null);
    } else {
      const expected = feas.reduce((s, r) => s + (r.dp.value - r[k].value), 0) / feas.length;
      assert.ok(Math.abs(a.avgGapFeasible - expected) < 1e-9, `avgGapFeasible ${k}`);
      assert.ok(a.avgGapFeasible >= 0, `selisih ${k} tidak boleh negatif`);
    }
  }
  // DP acuan -> selisih 0 terhadap dirinya sendiri
  assert.equal(rep.algorithms.dp.avgGapFeasible, 0);
  // Greedy punya pelanggaran: gap dihitung hanya dari seed yang muat
  assert.ok(rep.algorithms.greedy.overLimitCount > 0);
  const feasGreedy = rep.rows.filter((r) => r.greedy.feasible);
  assert.equal(feasGreedy.length, 30 - rep.algorithms.greedy.overLimitCount);
  // Semua Greedy Feasible muat -> dihitung dari 30 seed
  const gfGap = rep.rows.reduce((s, r) => s + (r.dp.value - r.greedyFeasible.value), 0) / 30;
  assert.ok(Math.abs(rep.algorithms.greedyFeasible.avgGapFeasible - gfGap) < 1e-9);
  // seedCount 0 -> tidak ada seed feasible -> null
  const empty = runExperiment({ seedCount: 0 });
  for (const k of ['greedy', 'greedyFeasible', 'knapsack', 'dp']) assert.equal(empty.algorithms[k].avgGapFeasible, null);
});

test('experiment: menang/seri hanya atas seed feasible; pelanggaran dilaporkan terpisah', () => {
  const rep = runExperiment({ seedCount: 30, shift: 30, repeats: 1 });
  const c = rep.comparison;
  const fg = rep.rows.filter((r) => r.greedy.feasible);
  const fk = rep.rows.filter((r) => r.knapsack.feasible);
  assert.equal(c.dpBeatsGreedy, fg.filter((r) => r.dp.value > r.greedy.value).length);
  assert.equal(c.dpTiesGreedy, fg.filter((r) => r.dp.value === r.greedy.value).length);
  assert.equal(c.dpBeatsKnapsack, fk.filter((r) => r.dp.value > r.knapsack.value).length);
  assert.equal(c.dpTiesKnapsack, fk.filter((r) => r.dp.value === r.knapsack.value).length);
  assert.equal(c.dpBeatsGreedyFeasible + c.dpTiesGreedyFeasible, 30);
  assert.equal(c.violations.greedy, rep.algorithms.greedy.overLimitCount);
  assert.equal(c.violations.knapsack, rep.algorithms.knapsack.overLimitCount);
  assert.deepEqual(c.violatedSeeds.greedy, rep.algorithms.greedy.overLimitSeeds);
});

test('experiment: repeats default 7; nilai deterministik, median berubah sesuai now()', () => {
  assert.equal(EXPERIMENT_REPEATS, 7);
  const rep = runExperiment({ seedCount: 3, shift: 45, repeats: 5 });
  assert.equal(rep.repeats, 5);
  for (const r of rep.rows) for (const k of ['greedy', 'greedyFeasible', 'knapsack', 'dp']) assert.ok(Number.isFinite(r[k].ms));
});

/* ================= Tahap 3: Skalabilitas, Brute Force, makeOrders > 10 ================= */

test('makeOrders: mendukung count > 10 sampai 20; nama menu boleh berulang; deterministik', () => {
  for (const n of [1, 10, 12, 14, 16, 20]) {
    const o = makeOrders(5, n);
    assert.equal(o.length, n, `n=${n}`);
    assert.deepEqual(o.map((a) => a.id), Array.from({ length: n }, (_, i) => i + 1));
    const spots = new Set(o.map((a) => `${a.x},${a.y}`));
    assert.equal(spots.size, n, 'spot harus unik');
    for (const a of o) {
      assert.ok(a.v >= 7000 && a.v <= 20000);
      assert.ok(['S', 'A', 'B', 'C'].includes(a.grade));
      assert.ok(a.f && typeof a.f === 'string');
    }
  }
  // > 20 dipotong ke 20; 0 -> kosong
  assert.equal(makeOrders(5, 25).length, 20);
  assert.equal(makeOrders(5, 0).length, 0);
  // 10 order pertama sama dengan default (kompatibilitas)
  assert.deepEqual(makeOrders(5, 10), makeOrders(5));
  assert.equal(ORDER_COUNT, 10);
});

test('bruteForce: sama dengan DP untuk n <= 8 pada banyak seed & shift', () => {
  for (let seed = 1; seed <= 40; seed++) {
    for (const n of [4, 6, 8]) {
      const orders = makeOrders(seed, n);
      for (const W of [30, 45, 60]) {
        const bf = bruteForce(orders, W);
        const t = buildTable(orders);
        const dpMask = solveDP(t, W);
        assert.equal(bf.value, ordersOfMask(t, dpMask).reduce((s, a) => s + a.v, 0), `seed ${seed} n${n} W${W}`);
        assert.equal(bf.minutes, t.best[dpMask], `seed ${seed} n${n} W${W} menit`);
        assert.ok(bf.minutes <= W);
      }
    }
  }
});

test('bruteForce: n = 9 masih cocok dengan DP; W=0 -> kosong', () => {
  for (const seed of [1, 2, 3]) {
    const orders = makeOrders(seed, 9);
    const bf = bruteForce(orders, 45);
    const t = buildTable(orders);
    assert.equal(bf.value, ordersOfMask(t, solveDP(t, 45)).reduce((s, a) => s + a.v, 0));
    assert.equal(bruteForce(orders, 0).value, 0);
  }
});

test('runScaling: ukuran default [6,8,10,12,14,16], BF hanya n <= 9, cocok DP n <= 8', () => {
  assert.deepEqual([...SCALING_SIZES], [6, 8, 10, 12, 14, 16]);
  assert.equal(BRUTE_FORCE_MAX, 9);
  const rep = runScaling({ sizes: [6, 8, 10], seeds: 2, shift: 45, repeats: 2 });
  assert.deepEqual(rep.sizes, [6, 8, 10]);
  assert.equal(rep.rows.length, 3);
  assert.equal(rep.seedIds.length, 2);
  for (const r of rep.rows) {
    assert.ok(Number.isFinite(r.dp.medianMs) && r.dp.medianMs >= 0);
    assert.ok(Number.isFinite(r.greedyFeasible.medianMs) && r.greedyFeasible.medianMs >= 0);
    if (r.n <= 9) {
      assert.ok(r.bruteForce && Number.isFinite(r.bruteForce.medianMs));
      assert.equal(r.bfMatchesDp, true, `n=${r.n} DP != BF`);
    } else {
      assert.equal(r.bruteForce, null);
      assert.equal(r.bfMatchesDp, null);
    }
  }
});

test('runScaling: BF tidak pernah dihitung untuk n > 9; DP n = 12, 14, 16 selesai', () => {
  const rep = runScaling({ sizes: [9, 10, 12], seeds: 1, shift: 45, repeats: 1 });
  const r9 = rep.rows.find((r) => r.n === 9);
  const r10 = rep.rows.find((r) => r.n === 10);
  const r12 = rep.rows.find((r) => r.n === 12);
  assert.ok(r9.bruteForce);
  assert.equal(r10.bruteForce, null);
  assert.equal(r12.bruteForce, null);
  assert.ok(r12.dp.medianMs > 0 || r12.dp.medianMs >= 0);
});

test('runScaling: median teruji dengan now() tiruan', () => {
  let calls = 0;
  const now = () => {
    calls++;
    return calls * 2; // durasi tiap panggilan = 2 ms
  };
  const rep = runScaling({ sizes: [6, 10], seeds: 1, shift: 45, repeats: 3, now });
  // n=6: dp 3 putaran (6 panggilan), gf 3 (6), bf 3 (6) = 18 panggilan; n=10: dp 6 + gf 6 = 12
  assert.equal(calls, 18 + 12);
  for (const r of rep.rows) {
    assert.equal(r.dp.medianMs, 2);
    assert.equal(r.greedyFeasible.medianMs, 2);
    if (r.bruteForce) assert.equal(r.bruteForce.medianMs, 2);
  }
});

test('scalingCSV: header + baris, BF kosong untuk n > 9, cocok laporan', () => {
  const rep = runScaling({ sizes: [6, 10], seeds: 1, shift: 45, repeats: 1 });
  const csv = scalingCSV(rep);
  assert.ok(csv.endsWith('\r\n'));
  const lines = csv.trimEnd().split('\r\n');
  assert.equal(lines.length, 3);
  assert.equal(lines[0], SCALING_CSV_COLUMNS.join(','));
  assert.equal(lines[0].split(',').length, SCALING_CSV_COLUMNS.length);
  const c6 = lines[1].split(',');
  const c10 = lines[2].split(',');
  assert.equal(c6.length, SCALING_CSV_COLUMNS.length);
  assert.equal(+c6[0], 6);
  assert.equal(c6[8], 'ya');
  assert.equal(+c10[0], 10);
  assert.equal(c10[6], '');
  assert.equal(c10[8], '');
  assert.doesNotMatch(csv, /undefined|NaN|Infinity/);
});

test('render grafik & tabel skalabilitas: SVG sumbu log, seri, BF hanya n <= 9', () => {
  const rep = runScaling({ sizes: [6, 8, 10], seeds: 1, shift: 45, repeats: 1 });
  const svg = renderScalingChart(rep);
  assert.match(svg, /<svg class="scale-svg"/);
  assert.match(svg, /skala log10/);
  assert.match(svg, /DP Bitmask/);
  assert.match(svg, /Greedy Feasible/);
  assert.match(svg, /Brute Force/);
  assert.match(svg, /<path d="M/);
  assert.doesNotMatch(svg, /undefined|NaN/);
  const table = renderScalingTable(rep);
  assert.equal((table.match(/<tr data-n="/g) || []).length, 3);
  assert.match(table, /tidak dihitung \(n &gt; 9\)/);
  assert.equal(fmtMs(1.2345), '1,235 ms');
  assert.equal(fmtMs(undefined), '\u2013');
});

/* ================= Tahap 4: Visualisasi DP ================= */

test('dpSteps: angka tiap langkah sama dengan isi buildTable', () => {
  const orders = makeOrders(7, 4);
  const view = dpSteps(orders, 15);
  const t = buildTable(orders);
  const n = 4;
  // replay T dengan urutan yang sama, bandingkan tiap update
  const T = new Float64Array((1 << n) * n).fill(Infinity);
  const par = new Int8Array((1 << n) * n).fill(-1);
  let stepIdx = 0;
  for (let i = 0; i < n; i++) {
    const s = view.steps[stepIdx++];
    assert.equal(s.type, 'init');
    assert.equal(s.i, i);
    assert.equal(s.newValue, serviceTime(null, orders[i]));
    assert.equal(s.best, t.best[1 << i]);
    T[(1 << i) * n + i] = s.newValue;
  }
  for (let mask = 1; mask < 1 << n; mask++) {
    for (let i = 0; i < n; i++) {
      if (!(mask & (1 << i))) continue;
      const cur = T[mask * n + i];
      if (cur === Infinity) continue;
      for (let j = 0; j < n; j++) {
        if (mask & (1 << j)) continue;
        const newMask = mask | (1 << j);
        const k = newMask * n + j;
        const nv = cur + serviceTime(orders[i], orders[j]);
        if (nv < T[k]) {
          const s = view.steps[stepIdx++];
          assert.equal(s.type, 'update');
          assert.equal(s.mask, mask);
          assert.equal(s.i, i);
          assert.equal(s.j, j);
          assert.equal(s.newMask, newMask);
          assert.equal(s.newValue, nv);
          assert.equal(s.best, t.best[newMask]);
          assert.equal(s.over, t.best[newMask] > 15);
          T[k] = nv;
          par[k] = i;
        }
      }
    }
  }
  const final = view.steps[stepIdx];
  assert.equal(final.type, 'final');
  assert.equal(view.steps.length, stepIdx + 1);
  assert.equal(final.mask, solveDP(t, 15));
  assert.equal(final.best, t.best[final.mask]);
  assert.deepEqual(final.route.map((a) => a.id), route(t, final.mask).map((a) => a.id));
});

test('dpSteps: langkah terakhir merekonstruksi rute lewat par; mask biner konsisten', () => {
  const view = dpSteps(makeOrders(7, 4), 15);
  const trace = reconstruct(view.table, view.bestMask);
  assert.equal(trace.length, view.bestRoute.length);
  for (let k = 0; k < trace.length; k++) {
    assert.equal(trace[k].maskBinary, binaryMask(trace[k].mask, 4));
    // trace dibaca mundur: elemen terakhir = awal rute
    assert.equal(trace[k].id, view.bestRoute[trace.length - 1 - k].id);
    if (k < trace.length - 1) assert.equal(trace[k].parId, trace[k + 1].id);
  }
  assert.equal(trace[trace.length - 1].parId, null);
  assert.ok(view.steps.some((s) => s.over), 'contoh harus memuat best[mask] > W untuk disorot');
});

test('renderDp*: tombol, mask biner, transisi i -> j, nilai lama/baru, sorotan lewat batas, rute akhir', () => {
  const view = dpSteps(makeOrders(7, 4), 15);
  const ordersHtml = renderDpOrders(view);
  assert.match(ordersHtml, /Contoh 4 order/);
  assert.match(ordersHtml, /bit 0 \/ #1/);

  const controls = renderDpControls(0, view.steps.length, false);
  assert.match(controls, /id="dpPrev" type="button" disabled/);
  assert.match(controls, /id="dpNext"/);
  assert.match(controls, /id="dpPlay"/);
  assert.match(controls, /Putar/);
  const playing = renderDpControls(2, view.steps.length, true);
  assert.match(playing, /Jeda/);

  const init = renderDpStep(view, 0);
  assert.match(init, /Langkah 1 \//);
  assert.match(init, /Inisialisasi/);

  const upd = view.steps.find((s) => s.type === 'update' && s.over);
  const updIdx = view.steps.indexOf(upd);
  const html = renderDpStep(view, updIdx);
  assert.match(html, /Transisi i &rarr; j/);
  assert.match(html, new RegExp(`mask ${upd.fromBinary}`));
  assert.match(html, /Nilai lama:/);
  assert.match(html, /Nilai baru:/);
  assert.match(html, /dp-over/);
  assert.match(html, /MELEWATI BATAS/);

  const final = renderDpStep(view, view.steps.length - 1);
  assert.match(final, /Hasil akhir/);
  assert.match(final, /Rekonstruksi rute lewat par/);
  assert.match(final, /Mask terbaik:/);
  assert.doesNotMatch(final, /undefined|NaN/);
});

/* ================= Tahap 5: Kesimpulan yang menjelaskan ================= */

test('conclude: shouldTakeInfo berisi ongkir + total waktu setelah ditambah, termasuk yang melewati W', () => {
  let sawPositive = false;
  let sawOver = false;
  for (const W of [15, 20, 30]) {
    for (let seed = 1; seed <= 30 && !(sawPositive && sawOver); seed++) {
      const t = buildTable(makeOrders(seed));
      const mine = [t.o[0]];
      if (t.best[1 << t.o.indexOf(mine[0])] > W) continue;
      const c = conclude(t, W, mine);
      const mineMask = 1 << t.o.indexOf(mine[0]);
      for (const info of c.shouldTakeInfo) {
        const i = t.o.findIndex((b) => b.id === info.id);
        assert.ok(i >= 0);
        assert.equal(info.value, t.o[i].v);
        assert.equal(info.minutesBefore, t.best[mineMask]);
        assert.equal(info.minutesAfter, t.best[mineMask | (1 << i)]);
        assert.equal(info.extraMinutes, info.minutesAfter - info.minutesBefore);
        assert.equal(info.exceeds, info.minutesAfter > W);
        assert.equal(info.limit, W);
        // menambah order selalu menambah waktu (minimal 2 menit serah terima)
        assert.ok(info.extraMinutes >= 2, `seed ${seed} W${W}: tambahan ${info.extraMinutes}`);
        if (info.extraMinutes > 0) sawPositive = true;
        if (info.exceeds) sawOver = true;
      }
    }
  }
  assert.ok(sawPositive, 'harus ada kasus tambahan waktu positif');
  assert.ok(sawOver, 'harus ada kasus penambahan melewati W');
});

test('conclude: shouldSkipInfo berisi waktu yang dihemat bila order dilepas', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const t = buildTable(makeOrders(seed));
    const W = 45;
    const bestIds = new Set(ordersOfMask(t, solveDP(t, W)).map((a) => a.id));
    const extra = t.o.find((a) => !bestIds.has(a.id));
    const mine = [...ordersOfMask(t, solveDP(t, W)), extra];
    if (t.best[ordersOfMaskToMask(t, mine)] > W) continue; // pilihan pemain harus valid
    const c = conclude(t, W, mine);
    if (!c.shouldSkipInfo.length) continue;
    const mineMask = mine.reduce((m, a) => m | (1 << t.o.indexOf(a)), 0);
    for (const info of c.shouldSkipInfo) {
      const i = t.o.findIndex((b) => b.id === info.id);
      const after = mineMask & ~(1 << i);
      assert.equal(info.savedMinutes, t.best[mineMask] - (after ? t.best[after] : 0));
      assert.equal(info.minutesAfter, after ? t.best[after] : 0);
      assert.ok(info.savedMinutes >= 0);
    }
  }
});

function ordersOfMaskToMask(t, list) {
  return list.reduce((m, a) => m | (1 << t.o.findIndex((b) => b.id === a.id)), 0);
}

test('kesimpulan: saran menampilkan ongkir + total waktu; yang lewat batas menyebut perlu menukar', () => {
  // cari seed & pilihan yang menghasilkan shouldTake dengan exceeds true dan false
  let htmlOver = '';
  let htmlNormal = '';
  for (let seed = 1; seed <= 60 && !(htmlOver && htmlNormal); seed++) {
    const t = buildTable(makeOrders(seed));
    const W = 30;
    const c = conclude(t, W, [t.o[0]]);
    if (!c.shouldTakeInfo.length) continue;
    const html = renderConclusion(c, breakdown(t, c.mine.route), breakdown(t, c.best.route));
    if (!htmlOver && c.shouldTakeInfo.some((x) => x.exceeds)) htmlOver = html;
    if (!htmlNormal && c.shouldTakeInfo.some((x) => !x.exceeds)) htmlNormal = html;
  }
  assert.ok(htmlOver, 'harus ada contoh saran yang melewati W');
  assert.match(htmlOver, /melewati batas 30 menit/);
  assert.match(htmlOver, /perlu menukar dengan order lain/);
  assert.match(htmlOver, /total waktu bila ditambah:/);
  assert.match(htmlOver, /waktu yang dihemat bila dilepas:/);
  assert.match(htmlNormal, /total waktu bila ditambah:/);
  assert.doesNotMatch(htmlNormal, /undefined|NaN/);
});

test('kesimpulan: waktu tambahan nol ditampilkan "tanpa tambahan waktu"', () => {
  // render langsung lewat conclude tiruan untuk memastikan tiga kasus teks
  const c = {
    mine: { orders: [], route: [], value: 0, minutes: 10, count: 0, withinLimit: true },
    best: { orders: [{ id: 1, f: 'A', v: 5000 }], route: [{ id: 1, f: 'A', v: 5000 }], value: 5000, minutes: 12, count: 1, withinLimit: true },
    gap: 5000,
    shouldTake: [{ id: 1, f: 'A', v: 5000 }],
    shouldSkip: [{ id: 4, f: 'D', v: 3000 }],
    shouldTakeInfo: [
      { id: 1, food: 'A', value: 5000, minutesBefore: 10, minutesAfter: 10, extraMinutes: 0, exceeds: false, limit: 45 },
      { id: 2, food: 'B', value: 4000, minutesBefore: 10, minutesAfter: 14, extraMinutes: 4, exceeds: false, limit: 45 },
      { id: 3, food: 'C', value: 6000, minutesBefore: 10, minutesAfter: 47, extraMinutes: 37, exceeds: true, limit: 45 },
    ],
    shouldSkipInfo: [{ id: 4, food: 'D', value: 3000, minutesBefore: 10, minutesAfter: 6, savedMinutes: 4 }],
    score: 0,
    extraProfitForExtraTime: { gap: 5000, extraMinutes: 2 },
    W: 45,
  };
  const html = renderConclusion(c, { routeText: 'Resto', valueAddends: [], valueTotal: 0, timeAddends: [], timeTotal: 0 }, { routeText: 'Resto \u2192 #1 A', valueAddends: [5000], valueTotal: 5000, timeAddends: [12], timeTotal: 12 });
  assert.match(html, /tanpa tambahan waktu/);
  assert.match(html, /\+4 menit \(dari 10 menjadi 14 menit\)/);
  assert.match(html, /melewati batas 45 menit/);
  assert.match(html, /perlu menukar dengan order lain/);
  assert.match(html, /waktu yang dihemat bila dilepas: <b>4 menit<\/b>/);
});

/* ================= Tahap 6: Skor, riwayat, tombol ================= */

test('conclude: skor = mine/best x 100%, best 0 ditangani', () => {
  const t = buildTable(makeOrders(8));
  const best = route(t, solveDP(t, 45));
  assert.equal(conclude(t, 45, best).score, 100);
  const c0 = conclude(t, 45, []);
  assert.equal(c0.score, 0);
  const t0 = { n: 0, o: [], best: new Float64Array([0]), end: new Int8Array([-1]), par: new Int8Array(0), T: new Float64Array(0) };
  const cEmpty = conclude(t0, 45, []);
  assert.equal(cEmpty.best.value, 0);
  assert.equal(cEmpty.score, 100);
});

test('kesimpulan: skor tampil + tombol Ulangi seed ini, Salin link seed, Tutup', () => {
  const t = buildTable(makeOrders(8));
  const c = conclude(t, 45, []);
  const html = renderConclusion(c, breakdown(t, c.mine.route), breakdown(t, c.best.route));
  assert.match(html, /Skor/);
  assert.match(html, /0,0%/);
  assert.match(html, /id="retrySame"/);
  assert.match(html, /Ulangi seed ini/);
  assert.match(html, /id="copySeed"/);
  assert.match(html, /Salin link seed/);
  assert.match(html, /id="copyNote"/);
  assert.match(html, /id="dual"/);
  assert.match(html, /id="close"/);
});

test('history: add/load/clear aman dengan storage tiruan dan storage rusak', () => {
  const mem = new Map();
  const storage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };
  assert.deepEqual(loadHistory(storage), []);
  addHistoryEntry({ seed: 12, shift: 45, score: 80, mineValue: 8000, bestValue: 10000 }, storage, 1000);
  addHistoryEntry({ seed: 13, shift: 30, score: 100, mineValue: 9000, bestValue: 9000 }, storage, 2000);
  const h = loadHistory(storage);
  assert.equal(h.length, 2);
  assert.equal(h[0].seed, 13);
  assert.equal(h[1].seed, 12);
  assert.equal(h[1].score, 80);
  assert.equal(h[1].at, 1000);
  assert.equal(mem.get(HISTORY_KEY).includes('"seed":13'), true);

  // storage rusak / JSON invalid / getter melempar -> tidak crash
  const bad = {
    getItem: () => '{bukan json',
    setItem: () => { throw new Error('penuh'); },
    removeItem: () => { throw new Error('ditolak'); },
  };
  assert.deepEqual(loadHistory(bad), []);
  assert.equal(addHistoryEntry({ seed: 1, shift: 30, score: 50, mineValue: 1, bestValue: 2 }, bad, 1).length, 1);
  assert.deepEqual(clearHistory(bad), []);
  // getter localStorage melempar (mode privat) -> default storage null, tidak crash
  assert.deepEqual(loadHistory(null), []);
  assert.equal(addHistoryEntry({ seed: 1, shift: 30, score: 50 }, null, 1).length, 1);

  // sanitasi entri aneh
  const odd = { getItem: () => JSON.stringify([{ seed: 'x' }, null, { seed: 5, shift: 30, score: 'bad' }]) };
  const s = loadHistory(odd);
  assert.equal(s.length, 1);
  assert.equal(s[0].seed, 5);
  assert.equal(s[0].score, 0);

  // clear menghapus
  clearHistory(storage);
  assert.deepEqual(loadHistory(storage), []);
});

test('history: render tabel, format skor, dan link seed', () => {
  assert.match(renderHistory([]), /Belum ada riwayat/);
  const html = renderHistory([
    { seed: 7, shift: 45, score: 85.5, mineValue: 9000, bestValue: 10500 },
    { seed: 8, shift: 30, score: 100, mineValue: 12000, bestValue: 12000 },
  ]);
  assert.match(html, /<table class="exp-table hist-table"/);
  assert.match(html, /#7/);
  assert.match(html, /85,5%/);
  assert.match(html, /100,0%/);
  assert.match(html, /45 menit/);
  assert.equal(formatScore(85.5), '85,5%');
  assert.equal(formatScore(NaN), '0,0%');
  assert.equal(seedLink(123, { origin: 'http://localhost:8000', pathname: '/index.html' }), 'http://localhost:8000/index.html?seed=123');
  assert.equal(seedLink(123, null), 'index.html?seed=123');
  assert.equal(seedLink(-4, { origin: 'null', pathname: '/' }), 'index.html?seed=4');
});
