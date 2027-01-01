// Uji tab Eksperimen: runner 30 seed, CSV, dan render murni.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  runExperiment,
  experimentCSV,
  csvCell,
  CSV_COLUMNS,
  EXPERIMENT_SEEDS,
  EXPERIMENT_SHIFT,
  EXPERIMENT_REPEATS,
  median,
  makeOrders,
  buildTable,
  compareAll,
  solveDP,
  route,
} from '../src/core/index.js';
import {
  renderExperimentSummary,
  renderExperimentTable,
  experimentCaption,
  formatMs,
  cell,
} from '../src/ui/experiment-view.js';

const root = fileURLToPath(new URL('..', import.meta.url));

test('konstanta: 30 seed, shift default 45', () => {
  assert.equal(EXPERIMENT_SEEDS, 30);
  assert.equal(EXPERIMENT_SHIFT, 45);
  assert.equal(CSV_COLUMNS.length, 21);
});

test('runExperiment: 30 baris seed 1..30, nilai deterministik antar dua run', () => {
  const a = runExperiment();
  const b = runExperiment();
  assert.equal(a.seedCount, 30);
  assert.equal(a.shift, 45);
  assert.equal(a.rows.length, 30);
  assert.deepEqual(a.rows.map((r) => r.seed), Array.from({ length: 30 }, (_, i) => i + 1));
  for (let i = 0; i < 30; i++) {
    for (const k of ['greedy', 'greedyFeasible', 'knapsack', 'dp']) {
      assert.equal(a.rows[i][k].value, b.rows[i][k].value, `seed ${i + 1} ${k} nilai beda`);
      assert.equal(a.rows[i][k].minutes, b.rows[i][k].minutes, `seed ${i + 1} ${k} menit beda`);
      assert.equal(a.rows[i][k].feasible, b.rows[i][k].feasible);
      assert.equal(a.rows[i][k].count, b.rows[i][k].count);
    }
    assert.equal(a.rows[i].gapGreedy, a.rows[i].dp.value - a.rows[i].greedy.value);
    assert.equal(a.rows[i].gapGreedyFeasible, a.rows[i].dp.value - a.rows[i].greedyFeasible.value);
    assert.equal(a.rows[i].gapKnapsack, a.rows[i].dp.value - a.rows[i].knapsack.value);
  }
});

test('runExperiment: nilai tiap baris cocok dengan compareAll core (tidak dikarang)', () => {
  for (const shift of [30, 45, 60]) {
    const rep = runExperiment({ seedCount: 30, shift });
    for (const r of rep.rows) {
      const orders = makeOrders(r.seed);
      const t = buildTable(orders);
      const ref = compareAll(t, shift);
      assert.equal(r.greedy.value, ref.greedy.value, `seed ${r.seed} W${shift} greedy`);
      assert.equal(r.greedyFeasible.value, ref.greedyFeasible.value, `seed ${r.seed} W${shift} greedyFeasible`);
      assert.equal(r.greedyFeasible.minutes, ref.greedyFeasible.actualMinutes);
      assert.equal(r.greedyFeasible.feasible, true);
      assert.equal(r.knapsack.value, ref.knapsack.value, `seed ${r.seed} W${shift} knapsack`);
      assert.equal(r.dp.value, ref.dp.value, `seed ${r.seed} W${shift} dp`);
      assert.equal(r.greedy.minutes, ref.greedy.actualMinutes);
      assert.equal(r.knapsack.minutes, ref.knapsack.actualMinutes);
      assert.equal(r.dp.minutes, ref.dp.actualMinutes);
      assert.equal(r.greedy.feasible, ref.greedy.withinLimit);
      assert.equal(r.knapsack.feasible, ref.knapsack.withinLimit);
      assert.equal(r.greedy.count, ref.greedy.ordersById.length);
      assert.equal(r.knapsack.count, ref.knapsack.ordersById.length);
      assert.equal(r.dp.count, ref.dp.orders.length);
    }
  }
});

test('runExperiment: DP selalu muat <= W; yang feasible tak pernah kalah dari DP', () => {
  for (const shift of [30, 45, 60]) {
    const rep = runExperiment({ seedCount: 30, shift, repeats: 1 });
    for (const r of rep.rows) {
      assert.equal(r.dp.feasible, true, `seed ${r.seed} W${shift}: DP lewat batas`);
      assert.ok(r.dp.minutes <= shift, `seed ${r.seed} W${shift}: ${r.dp.minutes} > ${shift}`);
      assert.equal(r.greedy.feasible, r.greedy.minutes <= shift);
      assert.equal(r.greedyFeasible.feasible, true);
      assert.ok(r.greedyFeasible.minutes <= shift);
      assert.equal(r.knapsack.feasible, r.knapsack.minutes <= shift);
      if (r.greedy.feasible) assert.ok(r.greedy.value <= r.dp.value, `seed ${r.seed} W${shift}: greedy feasible > DP`);
      if (r.greedyFeasible.feasible) assert.ok(r.greedyFeasible.value <= r.dp.value, `seed ${r.seed} W${shift}: greedy feasible > DP`);
      if (r.knapsack.feasible) assert.ok(r.knapsack.value <= r.dp.value, `seed ${r.seed} W${shift}: knapsack feasible > DP`);
      // DP = solusi optimal core
      const t = buildTable(makeOrders(r.seed));
      const best = route(t, solveDP(t, shift));
      assert.equal(r.dp.count, best.length);
      assert.equal(r.dp.minutes, t.best[solveDP(t, shift)]);
    }
  }
});

test('runExperiment shift 30: Greedy & Knapsack memang bisa melewati batas', () => {
  const rep = runExperiment({ seedCount: 30, shift: 30, repeats: 1 });
  assert.ok(rep.algorithms.greedy.overLimitCount > 0, 'harus ada kasus Greedy lewat batas');
  assert.ok(rep.algorithms.knapsack.overLimitCount > 0, 'harus ada kasus Knapsack lewat batas');
  assert.equal(rep.algorithms.dp.overLimitCount, 0);
  assert.equal(rep.algorithms.greedyFeasible.overLimitCount, 0);
  assert.equal(rep.comparison.violations.greedy, rep.algorithms.greedy.overLimitCount);
  assert.equal(rep.comparison.violations.knapsack, rep.algorithms.knapsack.overLimitCount);
  assert.equal(rep.comparison.violations.greedyFeasible, 0);
  assert.equal(rep.comparison.violations.dp, 0);
  for (const r of rep.rows) {
    if (!r.greedy.feasible) {
      assert.ok(r.greedy.minutes > 30, 'overLimit tapi rute <= W');
      assert.ok(rep.algorithms.greedy.overLimitSeeds.includes(r.seed));
    }
    if (!r.knapsack.feasible) assert.ok(r.knapsack.minutes > 30);
  }
  // total & rata-rata konsisten (4 algoritma)
  for (const k of ['greedy', 'greedyFeasible', 'knapsack', 'dp']) {
    const a = rep.algorithms[k];
    const rows = rep.rows.map((r) => r[k]);
    assert.ok(Math.abs(a.totalValue - rows.reduce((s, x) => s + x.value, 0)) < 1e-9);
    assert.ok(Math.abs(a.avgValue - a.totalValue / 30) < 1e-9);
    assert.ok(Math.abs(a.totalMs - rows.reduce((s, x) => s + x.ms, 0)) < 1e-6);
    assert.equal(a.feasibleCount + a.overLimitCount, 30);
    // avgValueFeasible: null bila tak ada yang feasible; selain itu rata-rata solusi feasible saja
    const feas = rows.filter((x) => x.feasible);
    if (!feas.length) assert.equal(a.avgValueFeasible, null);
    else assert.ok(Math.abs(a.avgValueFeasible - feas.reduce((s, x) => s + x.value, 0) / feas.length) < 1e-9);
  }
  // menang/seri hanya atas solusi feasible, sehingga dibatasi jumlah seed feasible pembanding
  const feasGreedy = rep.rows.filter((r) => r.greedy.feasible).length;
  const feasKnap = rep.rows.filter((r) => r.knapsack.feasible).length;
  assert.equal(rep.comparison.dpBeatsGreedy + rep.comparison.dpTiesGreedy, feasGreedy);
  assert.equal(rep.comparison.dpBeatsKnapsack + rep.comparison.dpTiesKnapsack, feasKnap);
  assert.equal(rep.comparison.dpBeatsGreedyFeasible + rep.comparison.dpTiesGreedyFeasible, 30);
  assert.ok(rep.comparison.dpBeatsGreedy + rep.comparison.dpTiesGreedy <= 30);
  assert.ok(rep.comparison.dpBeatsKnapsack + rep.comparison.dpTiesKnapsack <= 30);
});

test('median: ganjil, genap, dan kosong', () => {
  assert.equal(median([]), 0);
  assert.equal(median([5]), 5);
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 3, 2]), 2.5);
});

test('runExperiment: waktu ms diukur lewat now() yang diinjeksi; median dari repeats, 8 panggilan per putaran', () => {
  let calls = 0;
  const now = () => {
    calls++;
    return calls * 10;
  };
  const rep = runExperiment({ seedCount: 30, shift: 45, now, repeats: 7 });
  // 4 algoritma x 7 putaran x 2 panggilan now() = 56 panggilan per seed (pemanasan tidak memakai now)
  assert.equal(calls, 30 * 56);
  for (const r of rep.rows) {
    assert.equal(r.greedy.ms, 10);
    assert.equal(r.greedyFeasible.ms, 10);
    assert.equal(r.knapsack.ms, 10);
    assert.equal(r.dp.ms, 10);
  }
  assert.equal(rep.algorithms.dp.totalMs, 30 * 10);
  assert.equal(rep.algorithms.dp.avgMs, 10);
  assert.equal(rep.repeats, 7);

  // median: tiap putaran ke-r (r=0..6) memberi durasi berbeda per algoritma -> median = sampel tengah
  let k = 0;
  const nowMedian = () => {
    k++;
    if (k % 2 === 1) return 0;
    const sample = k / 2 - 1;
    const r = Math.floor(sample / 4);
    const a = sample % 4;
    return (r + 1) * (a + 1);
  };
  const one = runExperiment({ seedCount: 1, shift: 45, now: nowMedian, repeats: 7 });
  assert.equal(one.rows[0].greedy.ms, 4); // median 1..7
  assert.equal(one.rows[0].greedyFeasible.ms, 8); // median 2..14
  assert.equal(one.rows[0].knapsack.ms, 12); // median 3..21
  assert.equal(one.rows[0].dp.ms, 16); // median 4..28
});

test('runExperiment: waktu nyata finite, >= 0, DP biasanya lebih lambat dari Greedy', () => {
  const rep = runExperiment({ seedCount: 30, shift: 45 });
  let allFinite = true;
  for (const r of rep.rows) {
    for (const k of ['greedy', 'greedyFeasible', 'knapsack', 'dp']) {
      if (!Number.isFinite(r[k].ms) || r[k].ms < 0) allFinite = false;
    }
  }
  assert.ok(allFinite, 'ada ms tidak finite/negatif');
  assert.ok(rep.algorithms.dp.avgMs > 0);
  // DP n=10 membangun 1024*10 tabel: secara operasi lebih berat dari sort 10 item
  assert.ok(rep.algorithms.dp.totalMs > rep.algorithms.greedy.totalMs, 'total ms DP harus > Greedy');
});

test('runExperiment: seedStart & jumlah seed lain dihormati', () => {
  const rep = runExperiment({ seedStart: 101, seedCount: 5, shift: 60 });
  assert.deepEqual(rep.rows.map((r) => r.seed), [101, 102, 103, 104, 105]);
  assert.equal(rep.shift, 60);
  // seed 101 sama dengan makeOrders(101)
  const t = buildTable(makeOrders(101));
  const ref = compareAll(t, 60);
  assert.equal(rep.rows[0].dp.value, ref.dp.value);
  // seedCount 0 aman
  const empty = runExperiment({ seedCount: 0 });
  assert.equal(empty.rows.length, 0);
  assert.equal(empty.algorithms.dp.avgMs, 0);
});

test('experimentCSV: header + 30 baris, CRLF, 21 kolom, nilai cocok laporan', () => {
  const rep = runExperiment({ seedCount: 30, shift: 45 });
  const csv = experimentCSV(rep);
  assert.ok(csv.endsWith('\r\n'));
  const lines = csv.trimEnd().split('\r\n');
  assert.equal(lines.length, 31);
  assert.equal(lines[0], CSV_COLUMNS.join(','));
  assert.equal(lines[0].split(',').length, 21);
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',');
    assert.equal(cols.length, 21, `baris ${i} kolom`);
    const r = rep.rows[i - 1];
    assert.equal(+cols[0], r.seed);
    assert.equal(+cols[1], 45);
    assert.equal(+cols[2], 10);
    // greedy lama
    assert.equal(+cols[3], r.greedy.value);
    assert.match(cols[4], /^\d+\.\d{3}$/);
    assert.equal(+cols[5], r.greedy.minutes);
    assert.equal(cols[6], r.greedy.feasible ? 'ya' : 'tidak');
    // greedy feasible (kolom baru)
    assert.equal(+cols[7], r.greedyFeasible.value);
    assert.match(cols[8], /^\d+\.\d{3}$/);
    assert.equal(+cols[9], r.greedyFeasible.minutes);
    assert.equal(cols[10], 'ya');
    assert.equal(cols[10], r.greedyFeasible.feasible ? 'ya' : 'tidak');
    // knapsack
    assert.equal(+cols[11], r.knapsack.value);
    assert.match(cols[12], /^\d+\.\d{3}$/);
    assert.equal(+cols[13], r.knapsack.minutes);
    assert.equal(cols[14], r.knapsack.feasible ? 'ya' : 'tidak');
    // dp
    assert.equal(+cols[15], r.dp.value);
    assert.match(cols[16], /^\d+\.\d{3}$/);
    assert.equal(+cols[17], r.dp.minutes);
    assert.equal(cols[18], 'ya');
    assert.equal(+cols[19], r.gapGreedy);
    assert.equal(+cols[20], r.gapKnapsack);
    assert.equal(r.gapGreedyFeasible, r.dp.value - r.greedyFeasible.value);
  }
  assert.doesNotMatch(csv, /undefined|NaN|Infinity/);
  // BOM tidak termasuk isi CSV murni
  assert.notEqual(csv.charCodeAt(0), 0xfeff);
});
test('csvCell: kutip nilai dengan koma, kutip ganda, baris baru', () => {
  assert.equal(csvCell('abc'), 'abc');
  assert.equal(csvCell(123), '123');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('a"b'), '"a""b"');
  assert.equal(csvCell('a\nb'), '"a\nb"');
  assert.equal(csvCell(null), '');
});

test('formatMs & render ringkasan: 4 kartu algoritma, seed 1-30, perbandingan feasible', () => {
  const rep = runExperiment({ seedCount: 30, shift: 45 });
  assert.equal(formatMs(1.234), '1,23 ms');
  assert.equal(formatMs(0), '0,00 ms');
  assert.equal(formatMs(undefined), '0,00 ms');

  const html = renderExperimentSummary(rep);
  assert.equal((html.match(/class="exp-card"/g) || []).length, 4);
  for (const label of ['Greedy Rasio', 'Greedy Feasible', 'Knapsack 0/1', 'DP Bitmask']) assert.ok(html.includes(label), label);
  assert.match(html, /Seed 1&ndash;30, shift 45 menit, 30 seed berseed, median 7 putaran \+ 1 pemanasan/);
  assert.ok(html.includes(`${rep.comparison.dpBeatsGreedy}/30`));
  assert.ok(html.includes(`${rep.comparison.dpBeatsKnapsack}/30`));
  assert.ok(html.includes(`${rep.comparison.dpBeatsGreedyFeasible}/30`));
  assert.match(html, /selisih rerata vs DP \(seed muat\): <b>Rp0<\/b>/);
  assert.equal((html.match(/selisih rerata vs DP \(seed muat\)/g) || []).length, 4);
  assert.doesNotMatch(html, /undefined|NaN/);

  const r30 = renderExperimentSummary(runExperiment({ seedCount: 30, shift: 30 }));
  assert.match(r30, /lewat batas/);
  assert.match(r30, /muat &le; 30 menit/);
  assert.match(r30, /muat saja:/);
});

test('render tabel: 30 baris seed, 4 kolom algoritma, nilai & ms & rute, total footer', () => {
  const rep = runExperiment({ seedCount: 30, shift: 45 });
  const html = renderExperimentTable(rep);
  assert.equal((html.match(/<tr data-seed="/g) || []).length, 30);
  for (const s of [1, 15, 30]) assert.ok(html.includes(`<tr data-seed="${s}">`), `seed ${s}`);
  assert.equal((html.match(/class="exp-cell/g) || []).length, 120);
  assert.match(html, /Greedy Rasio/);
  assert.match(html, /Greedy Feasible/);
  assert.match(html, /Knapsack 0\/1/);
  assert.match(html, /DP Bitmask/);
  assert.match(html, /data-nilai="\d+" data-ms="\d+\.\d{3}"/);
  assert.match(html, /<tfoot>/);
  assert.match(html, /Total/);
  assert.match(html, /menit/);
  assert.match(html, /ms/);
  assert.doesNotMatch(html, /undefined|NaN/);

  const r30 = renderExperimentTable(runExperiment({ seedCount: 30, shift: 30 }));
  assert.match(r30, /badge-over/);
  assert.match(r30, /&gt; 30 &middot; lewat batas<\/b>/);
  // tanda pelanggaran = warna (class over) + teks, bukan warna saja
  assert.match(r30, /class="exp-cell over"/);
  assert.match(r30, /lewat batas/);
  const caption = experimentCaption();
  assert.match(caption, /tidak dikarang/);
  assert.match(caption, /lewat batas/);
  assert.match(caption, /pemanasan/);
  assert.match(caption, /Greedy Feasible/);
});

test('statika halaman: tab Simulasi/Eksperimen, kontrol, panel, dan CSS', () => {
  const html = readFileSync(root + 'index.html', 'utf8');
  const css = readFileSync(root + 'src/ui/styles.css', 'utf8');
  const app = readFileSync(root + 'src/ui/app.js', 'utf8');
  for (const id of ['tabSim', 'tabExp', 'tabDp', 'panelSim', 'panelExp', 'panelDp', 'expW', 'expRun', 'expCsv', 'expStatus', 'expSummary', 'expTable', 'scaleRun', 'scaleCsv', 'scaleStatus', 'scaleChart', 'scaleTable', 'dpOrders', 'dpControls', 'dpStep', 'histClear', 'history']) {
    assert.match(html, new RegExp(`id="${id}"`), `index.html kurang #${id}`);
  }
  assert.match(html, /role="tablist"/);
  assert.match(html, /id="tabSim"[^>]*role="tab"[^>]*aria-selected="true"/);
  assert.match(html, /id="tabExp"[^>]*role="tab"[^>]*aria-selected="false"/);
  assert.match(html, /id="tabDp"[^>]*role="tab"[^>]*aria-selected="false"/);
  assert.match(html, /id="panelExp"[^>]*role="tabpanel"[^>]*hidden/);
  assert.match(html, /id="panelDp"[^>]*role="tabpanel"[^>]*hidden/);
  assert.match(html, /id="expCsv" type="button" disabled/);
  assert.match(html, /id="scaleCsv" type="button" disabled/);
  assert.match(html, /id="expW"[\s\S]*?value="30"[\s\S]*?value="45" selected[\s\S]*?value="60"/);
  assert.match(app, /runExperiment\(\{ seedStart: 1, seedCount: EXPERIMENT_SEEDS/);
  assert.match(app, /experimentCSV\(expReport\)/);
  assert.match(app, /a\.download = `eksperimen-\$\{expReport\.seedCount\}seed-\$\{expReport\.shift\}menit\.csv`/);
  assert.match(app, /scaleReport/);
  assert.match(app, /runScaling\(/);
  assert.match(app, /scalingCSV\(scaleReport\)/);
  assert.match(app, /const SCALE_SIZES = \[6, 8, 10, 12, 14, 16\]/);
  assert.match(app, /function runScalingUI/);
  assert.match(app, /setTimeout\(r, 20\)/);
  assert.match(app, /\\uFEFF/);
  assert.match(app, /function switchTab/);
  assert.match(app, /els\.expCsv\.onclick = downloadExpCSV/);

  // Modal: latar inert + jebakan fokus + tab tidak bisa pindah saat popup order terbuka
  assert.match(html, /id="card"[^>]*role="dialog"[^>]*aria-modal="true"[^>]*tabindex="-1"/);
  assert.match(app, /els\.wrap\.setAttribute\('inert', ''\)/);
  assert.match(app, /els\.wrap\.removeAttribute\('inert'\)/);
  assert.match(app, /els\.wrap\.setAttribute\('aria-hidden', 'true'\)/);
  assert.match(app, /els\.pop\.addEventListener\('keydown'/);
  assert.match(app, /if \(els\.pop\.classList\.contains\('open'\)\) \{\s*if \(phase === 'conclusion'\)/);
  assert.match(app, /e\.key === 'Escape' && phase === 'conclusion'/);
  for (const cls of ['.tabs', '.tab[aria-selected="true"]', '.exp-cards', '.exp-card', '.exp-wrap', '.exp-table', '.exp-cell.over', '.badge-over']) {
    assert.ok(css.includes(cls), `styles.css kurang ${cls}`);
  }
});

test('pembulatan ms konsisten: data-ms memakai 3 desimal seperti CSV', () => {
  // nilai yang dulu membuat data-ms (toFixed) beda dengan CSV (round*1000)
  const algo = { value: 1000, ms: 1.0005, minutes: 5, feasible: true, count: 1 };
  const html = cell(algo, 45);
  assert.match(html, /data-ms="1\.001"/);
  assert.match(html, /1,00 ms/); // tampilan 2 desimal
  const csv = experimentCSV(
    runExperiment({
      seedCount: 1,
      shift: 45,
      repeats: 1,
      now: (() => { let c = 0; return () => (c++ % 2 === 0 ? 0 : 1.0005); })(),
    }),
  );
  // baris data pertama: greedy_waktu_ms memakai now yang sama; nilai 1.0005 -> 1.001
  assert.ok(csv.includes('1.001'));
});

