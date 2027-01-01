// Eksperimen 30 seed: bandingkan Greedy, Greedy Feasible, Knapsack 0/1, dan DP Bitmask.
// Nilai deterministik (data berseed); waktu ms = median dari `repeats` pengukuran nyata.
import { makeOrders, ORDER_COUNT } from './orders.js?v=2';
import { buildTable, solveDP, evaluateMask } from './dp.js?v=2';
import { knapsack01, greedyRatio, greedyFeasible } from './compare.js?v=2';

export const EXPERIMENT_SEEDS = 30;
export const EXPERIMENT_SHIFT = 45;
export const EXPERIMENT_REPEATS = 7;

const defaultNow = () =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

/** Median dari array angka; array kosong -> 0. */
export function median(values) {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/**
 * Jalankan eksperimen untuk seed [seedStart .. seedStart+seedCount-1].
 *
 * Metode pengukuran waktu (ms), diambil median dari `repeats` putaran:
 * - Satu putaran pemanasan dijalankan per seed dan tidak dicatat.
 * - Greedy rasio : waktu memilih order (urut rasio, ambil yang muat bobot dari resto).
 * - Greedy Feasible: waktu memilih order; tiap kandidat membangun tabel DP kecil
 *   untuk order terpilih + kandidat saja (bukan tabel penuh).
 * - Knapsack 0/1 : waktu DP knapsack (bobot = waktu dari resto, kapasitas = shift).
 * - DP Bitmask   : waktu membangun tabel T + memilih mask terbaik (best[mask] <= shift).
 * Tabel T acuan untuk rute aktual ketiga pembanding dibangun di luar hitungan waktu
 * (hanya untuk melaporkan menit rute); Greedy Feasible tidak memakai tabel penuh untuk cek.
 */
export function runExperiment({
  seedStart = 1,
  seedCount = EXPERIMENT_SEEDS,
  shift = EXPERIMENT_SHIFT,
  orderCount = ORDER_COUNT,
  now = defaultNow,
  repeats = EXPERIMENT_REPEATS,
} = {}) {
  const rows = [];
  const from = Math.max(0, Math.floor(seedStart));
  const count = Math.max(0, Math.floor(seedCount));
  const W = Number(shift);
  const nOrders = Math.min(orderCount, ORDER_COUNT);
  const reps = Math.max(1, Math.floor(repeats) || 1);

  for (let k = 0; k < count; k++) {
    const seed = from + k;
    const orders = makeOrders(seed, nOrders);
    // Tabel acuan untuk rute aktual pembanding (tidak dihitung ke waktu Greedy/Knapsack).
    const refTable = buildTable(orders);

    // --- Pemanasan (tidak dicatat) + hasil deterministik ---
    greedyRatio(refTable, W);
    knapsack01(refTable, W);
    greedyFeasible(refTable, W);
    const warmDs = solveDP(refTable, W);
    evaluateMask(refTable, warmDs);

    const greedy = greedyRatio(refTable, W);
    const greedyFeas = greedyFeasible(refTable, W);
    const knapsack = knapsack01(refTable, W);
    const dpTable = buildTable(orders);
    const dpMask = solveDP(dpTable, W);
    const dp = evaluateMask(dpTable, dpMask);

    // --- Pengukuran berulang: median waktu ---
    const gMs = [];
    const gfMs = [];
    const kMs = [];
    const dMs = [];
    for (let r = 0; r < reps; r++) {
      let t0 = now();
      greedyRatio(refTable, W);
      gMs.push(now() - t0);

      t0 = now();
      greedyFeasible(refTable, W);
      gfMs.push(now() - t0);

      t0 = now();
      knapsack01(refTable, W);
      kMs.push(now() - t0);

      t0 = now();
      const tDp = buildTable(orders);
      const m = solveDP(tDp, W);
      evaluateMask(tDp, m);
      dMs.push(now() - t0);
    }

    rows.push({
      seed,
      shift: W,
      orderCount: nOrders,
      greedy: {
        value: greedy.value,
        ms: Math.max(0, median(gMs)),
        minutes: greedy.actualMinutes,
        feasible: greedy.withinLimit,
        count: greedy.ordersById.length,
      },
      greedyFeasible: {
        value: greedyFeas.value,
        ms: Math.max(0, median(gfMs)),
        minutes: greedyFeas.actualMinutes,
        feasible: greedyFeas.withinLimit,
        count: greedyFeas.ordersById.length,
      },
      knapsack: {
        value: knapsack.value,
        ms: Math.max(0, median(kMs)),
        minutes: knapsack.actualMinutes,
        feasible: knapsack.withinLimit,
        count: knapsack.ordersById.length,
      },
      dp: {
        value: dp.value,
        ms: Math.max(0, median(dMs)),
        minutes: dp.minutes,
        feasible: dp.minutes <= W,
        count: dp.orders.length,
      },
      gapGreedy: dp.value - greedy.value,
      gapGreedyFeasible: dp.value - greedyFeas.value,
      gapKnapsack: dp.value - knapsack.value,
    });
  }

  return summarize(rows, { seedStart: from, seedCount: count, shift: W, orderCount: nOrders, repeats: reps });
}

function stat(rows, key) {
  const items = rows.map((r) => r[key]);
  const n = items.length || 1;
  const sum = (fn) => items.reduce((s, x) => s + fn(x), 0);
  const feasibleItems = items.filter((x) => x.feasible);
  // Rata-rata selisih DP terhadap algoritma ini, hanya pada seed yang solusinya feasible.
  const feasibleRows = rows.filter((r) => r[key].feasible);
  return {
    avgValue: sum((x) => x.value) / n,
    avgValueFeasible: feasibleItems.length
      ? feasibleItems.reduce((s, x) => s + x.value, 0) / feasibleItems.length
      : null,
    avgGapFeasible: feasibleRows.length
      ? feasibleRows.reduce((s, r) => s + (r.dp.value - r[key].value), 0) / feasibleRows.length
      : null,
    totalValue: sum((x) => x.value),
    avgMs: sum((x) => x.ms) / n,
    totalMs: sum((x) => x.ms),
    avgMinutes: sum((x) => x.minutes) / n,
    feasibleCount: feasibleItems.length,
    overLimitCount: items.filter((x) => !x.feasible).length,
    overLimitSeeds: rows.filter((r) => !r[key].feasible).map((r) => r.seed),
  };
}

function summarize(rows, meta) {
  const greedy = stat(rows, 'greedy');
  const greedyFeasibleStat = stat(rows, 'greedyFeasible');
  const knapsack = stat(rows, 'knapsack');
  const dp = stat(rows, 'dp');
  const feasibleRows = (key) => rows.filter((r) => r[key].feasible);
  const beats = (key) => feasibleRows(key).filter((r) => r.dp.value > r[key].value).length;
  const ties = (key) => feasibleRows(key).filter((r) => r.dp.value === r[key].value).length;
  return {
    ...meta,
    rows,
    algorithms: { greedy, greedyFeasible: greedyFeasibleStat, knapsack, dp },
    comparison: {
      // Menang/seri hanya dihitung pada seed di mana pembanding feasible (muat <= W).
      dpBeatsGreedy: beats('greedy'),
      dpTiesGreedy: ties('greedy'),
      dpBeatsKnapsack: beats('knapsack'),
      dpTiesKnapsack: ties('knapsack'),
      dpBeatsGreedyFeasible: beats('greedyFeasible'),
      dpTiesGreedyFeasible: ties('greedyFeasible'),
      // Pelanggaran batas dilaporkan terpisah.
      violations: {
        greedy: greedy.overLimitCount,
        greedyFeasible: greedyFeasibleStat.overLimitCount,
        knapsack: knapsack.overLimitCount,
        dp: dp.overLimitCount,
      },
      violatedSeeds: {
        greedy: greedy.overLimitSeeds,
        greedyFeasible: greedyFeasibleStat.overLimitSeeds,
        knapsack: knapsack.overLimitSeeds,
        dp: dp.overLimitSeeds,
      },
    },
  };
}

/* ---------- CSV ---------- */

export const CSV_COLUMNS = Object.freeze([
  'seed',
  'shift_menit',
  'jumlah_order',
  'greedy_nilai',
  'greedy_waktu_ms',
  'greedy_rute_menit',
  'greedy_muatan',
  'greedy_feasible_nilai',
  'greedy_feasible_waktu_ms',
  'greedy_feasible_rute_menit',
  'greedy_feasible_muatan',
  'knapsack_nilai',
  'knapsack_waktu_ms',
  'knapsack_rute_menit',
  'knapsack_muatan',
  'dp_nilai',
  'dp_waktu_ms',
  'dp_rute_menit',
  'dp_muatan',
  'selisih_dp_minus_greedy',
  'selisih_dp_minus_knapsack',
]);

/** Escape satu sel CSV (kutip ganda bila perlu). */
export function csvCell(value) {
  const s = value == null ? '' : String(value);
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

function msCell(ms) {
  return (Math.round(ms * 1000) / 1000).toFixed(3);
}

function boolCell(b) {
  return b ? 'ya' : 'tidak';
}

/** Buat isi CSV (tanpa BOM; CRLF) dari laporan eksperimen. */
export function experimentCSV(report) {
  const lines = [CSV_COLUMNS.join(',')];
  for (const r of report.rows) {
    const gf = r.greedyFeasible;
    lines.push(
      [
        r.seed,
        r.shift,
        r.orderCount,
        r.greedy.value,
        msCell(r.greedy.ms),
        r.greedy.minutes,
        boolCell(r.greedy.feasible),
        gf.value,
        msCell(gf.ms),
        gf.minutes,
        boolCell(gf.feasible),
        r.knapsack.value,
        msCell(r.knapsack.ms),
        r.knapsack.minutes,
        boolCell(r.knapsack.feasible),
        r.dp.value,
        msCell(r.dp.ms),
        r.dp.minutes,
        boolCell(r.dp.feasible),
        r.gapGreedy,
        r.gapKnapsack,
      ]
        .map(csvCell)
        .join(','),
    );
  }
  return lines.join('\r\n') + '\r\n';
}
