// Pembanding: 0/1 Knapsack (w = waktu dari resto) dan Greedy rasio.
import { serviceTime } from './model.js?v=2';
import { solveDP, route, ordersOfMask, valueOfMask, buildTable } from './dp.js?v=2';

function result(table, name, mask, W) {
  const list = ordersOfMask(table, mask);
  const weight = list.reduce((s, a) => s + serviceTime(null, a), 0);
  const actual = mask === 0 ? 0 : table.best[mask];
  return {
    name,
    mask,
    orders: route(table, mask),
    ordersById: list,
    value: valueOfMask(table, mask),
    weight,
    actualMinutes: actual,
    withinLimit: actual <= W,
  };
}

/**
 * 0/1 Knapsack klasik; bobot = waktu dari resto (travel + 2).
 * Hanya memperhatikan bobot masing-masing, bukan waktu rute gabungan.
 */
export function knapsack01(table, W) {
  const n = table.n;
  const wt = table.o.map((a) => serviceTime(null, a));
  const val = table.o.map((a) => a.v);
  const cap = Math.max(0, Math.floor(W));
  const dp = new Float64Array((n + 1) * (cap + 1));
  const take = new Uint8Array((n + 1) * (cap + 1));
  const idx = (i, w) => i * (cap + 1) + w;
  for (let i = 1; i <= n; i++) {
    for (let w = 0; w <= cap; w++) {
      let best = dp[idx(i - 1, w)];
      let use = 0;
      if (wt[i - 1] <= w) {
        const cand = dp[idx(i - 1, w - wt[i - 1])] + val[i - 1];
        if (cand > best) {
          best = cand;
          use = 1;
        }
      }
      dp[idx(i, w)] = best;
      take[idx(i, w)] = use;
    }
  }
  let mask = 0;
  let w = cap;
  for (let i = n; i >= 1; i--) {
    if (take[idx(i, w)]) {
      mask |= 1 << (i - 1);
      w -= wt[i - 1];
    }
  }
  return result(table, 'knapsack', mask, W);
}

/** Greedy rasio ongkir per menit (waktu dari resto), urut turun. */
export function greedyRatio(table, W) {
  const items = table.o
    .map((a, i) => ({ i, w: serviceTime(null, a), ratio: a.v / serviceTime(null, a) }))
    .sort((x, y) => y.ratio - x.ratio || x.w - y.w || x.i - y.i);
  let used = 0;
  let mask = 0;
  for (const it of items) {
    if (used + it.w <= W) {
      used += it.w;
      mask |= 1 << it.i;
    }
  }
  return result(table, 'greedy', mask, W);
}

/**
 * Greedy rasio yang sadar waktu rute: urut rasio ongkir per menit (dari resto),
 * lalu ambil order hanya bila rute optimal himpunan baru masih muat (<= W).
 * Cek kelayakan TIDAK memakai tabel penuh: tiap kandidat membangun tabel DP kecil
 * hanya untuk order terpilih + kandidat tersebut (ukuran 1..k+1), lalu memeriksa
 * best[full subset] <= W. Tabel `table` penuh hanya dipakai untuk melaporkan rute/nilai akhir.
 * Parameter `build` bisa diinjeksi untuk pengujian.
 */
export function greedyFeasible(table, W, build = buildTable) {
  const items = table.o
    .map((a, i) => ({ i, order: a, w: serviceTime(null, a), ratio: a.v / serviceTime(null, a) }))
    .sort((x, y) => y.ratio - x.ratio || x.w - y.w || x.i - y.i);
  let mask = 0;
  let selected = [];
  for (const it of items) {
    const cand = [...selected, it.order];
    const sub = build(cand);
    const full = cand.length ? (1 << cand.length) - 1 : 0;
    if (sub.best[full] <= W) {
      selected = cand;
      mask |= 1 << it.i;
    }
  }
  return result(table, 'greedyFeasible', mask, W);
}

/** Bandingkan Greedy, Knapsack, DP pada tabel & W yang sama. */
export function compareAll(table, W) {
  const greedy = greedyRatio(table, W);
  const greedyFeasibleResult = greedyFeasible(table, W);
  const knapsack = knapsack01(table, W);
  const dp = result(table, 'dp', solveDP(table, W), W);
  return { greedy, greedyFeasible: greedyFeasibleResult, knapsack, dp };
}
