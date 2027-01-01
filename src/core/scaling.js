// Uji skalabilitas: median waktu DP Bitmask, Greedy Feasible, dan Brute Force terhadap jumlah order n.
// Brute Force dibatasi n <= 9 agar browser tidak macet; DP tetap dihitung sampai n = 20.
import { makeOrders } from './orders.js?v=2';
import { serviceTime } from './model.js?v=2';
import { buildTable, solveDP, evaluateMask } from './dp.js?v=2';
import { greedyFeasible } from './compare.js?v=2';

export const SCALING_SIZES = Object.freeze([6, 8, 10, 12, 14, 16]);
export const BRUTE_FORCE_MAX = 9;
export const SCALING_SEEDS = 3;
export const SCALING_REPEATS = 3;

const defaultNow = () =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

/** Median dari array angka; array kosong -> 0. */
export function scaleMedian(values) {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/**
 * Brute Force murni: coba semua urutan kunjungan yang muat <= W (tanpa tabel DP).
 * Hanya untuk n kecil (disarankan n <= 9). Mengembalikan solusi terbaik
 * { value, minutes, count, mask }; seri nilai pilih waktu terkecil.
 */
export function bruteForce(orders, W) {
  const n = orders.length;
  const used = new Uint8Array(n);
  let best = { value: 0, minutes: 0, count: 0, mask: 0 };

  function dfs(prev, time, value, mask, count) {
    if (
      value > best.value ||
      (value === best.value && count > 0 && time < best.minutes) ||
      (value === best.value && best.count === 0 && time < best.minutes)
    ) {
      best = { value, minutes: time, count, mask };
    }
    for (let j = 0; j < n; j++) {
      if (used[j]) continue;
      const nt = time + serviceTime(prev, orders[j]);
      if (nt > W) continue;
      used[j] = 1;
      dfs(orders[j], nt, value + orders[j].v, mask | (1 << j), count + 1);
      used[j] = 0;
    }
  }

  dfs(null, 0, 0, 0, 0);
  return best;
}

function seedList(seeds) {
  if (Array.isArray(seeds)) {
    return seeds.map((s) => Math.max(0, Math.floor(Number(s) || 0)));
  }
  const count = Math.max(0, Math.floor(Number(seeds) || 0));
  return Array.from({ length: count }, (_, i) => i + 1);
}

/**
 * Jalankan uji skalabilitas untuk daftar ukuran n.
 * Untuk tiap n dan tiap seed: 1 pemanasan tidak dicatat + `repeats` pengukuran.
 * Waktu dilaporkan = median dari seluruh sampel (seed x repeats) per algoritma.
 * `bruteForce` = null bila n > BRUTE_FORCE_MAX.
 */
export function runScaling({
  sizes = SCALING_SIZES,
  seeds = SCALING_SEEDS,
  shift = 45,
  repeats = SCALING_REPEATS,
  now = defaultNow,
} = {}) {
  const W = Number(shift);
  const reps = Math.max(1, Math.floor(repeats) || 1);
  const seedIds = seedList(seeds);
  const ns = [...new Set((sizes || []).map((n) => Math.max(1, Math.min(20, Math.floor(n)))))].sort((a, b) => a - b);
  const rows = [];

  for (const n of ns) {
    const dpSamples = [];
    const gfSamples = [];
    const bfSamples = [];
    const dpValues = [];
    const bfValues = [];
    let bfMatchesDp = n <= BRUTE_FORCE_MAX ? true : null;

    for (const seed of seedIds) {
      const orders = makeOrders(seed, n);

      // Pemanasan (tidak dicatat) + nilai deterministik.
      const warm = buildTable(orders);
      const dpMask = solveDP(warm, W);
      const dpEval = evaluateMask(warm, dpMask);
      greedyFeasible(warm, W); // tabel penuh hanya untuk rute akhir; cek kelayakan pakai tabel subset kecil
      const bf = n <= BRUTE_FORCE_MAX ? bruteForce(orders, W) : null;
      dpValues.push(dpEval.value);
      if (bf) {
        bfValues.push(bf.value);
        if (bf.value !== dpEval.value || bf.minutes !== dpEval.minutes) bfMatchesDp = false;
      }

      for (let r = 0; r < reps; r++) {
        let t0 = now();
        const tDp = buildTable(orders);
        const m = solveDP(tDp, W);
        evaluateMask(tDp, m);
        dpSamples.push(Math.max(0, now() - t0));

        // Greedy Feasible: hanya membangun tabel kecil untuk order terpilih + kandidat.
        t0 = now();
        greedyFeasible(warm, W);
        gfSamples.push(Math.max(0, now() - t0));

        if (n <= BRUTE_FORCE_MAX) {
          t0 = now();
          bruteForce(orders, W);
          bfSamples.push(Math.max(0, now() - t0));
        }
      }
    }

    rows.push({
      n,
      seedCount: seedIds.length,
      dp: { medianMs: scaleMedian(dpSamples) },
      greedyFeasible: { medianMs: scaleMedian(gfSamples) },
      bruteForce:
        n <= BRUTE_FORCE_MAX
          ? { medianMs: scaleMedian(bfSamples), maxN: BRUTE_FORCE_MAX }
          : null,
      bruteForceMax: BRUTE_FORCE_MAX,
      bfMatchesDp,
      dpValueTotal: dpValues.reduce((s, v) => s + v, 0),
      bfValueTotal: bfValues.length ? bfValues.reduce((s, v) => s + v, 0) : null,
    });
  }

  return { seedIds, shift: W, repeats: reps, sizes: rows.map((r) => r.n), rows };
}

/* ---------- CSV ---------- */

export const SCALING_CSV_COLUMNS = Object.freeze([
  'ukuran_n',
  'jumlah_seed',
  'shift_menit',
  'median_putaran',
  'dp_median_ms',
  'greedy_feasible_median_ms',
  'brute_force_median_ms',
  'batas_brute_force_n',
  'cocok_dp_brute_force',
]);

function msCell(ms) {
  return (Math.round(ms * 1000) / 1000).toFixed(3);
}

/** CSV skalabilitas (CRLF, tanpa BOM). brute_force_median_ms kosong bila n > 9. */
export function scalingCSV(report) {
  const lines = [SCALING_CSV_COLUMNS.join(',')];
  for (const r of report.rows) {
    lines.push(
      [
        r.n,
        r.seedCount,
        report.shift,
        report.repeats,
        msCell(r.dp.medianMs),
        msCell(r.greedyFeasible.medianMs),
        r.bruteForce ? msCell(r.bruteForce.medianMs) : '',
        BRUTE_FORCE_MAX,
        r.bfMatchesDp == null ? '' : r.bfMatchesDp ? 'ya' : 'tidak',
      ].join(','),
    );
  }
  return lines.join('\r\n') + '\r\n';
}
