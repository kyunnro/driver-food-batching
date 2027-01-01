// DP Bitmask: T[mask|j][j] = min(T[mask][i] + travel(i,j) + 2).
import { HANDOFF, serviceTime, routeMinutes, sumValue } from './model.js?v=2';

/**
 * Bangun tabel DP untuk n order.
 * Bit ke-i pada mask = order ke-i pada array (bukan id).
 * T[mask*n + i] = waktu minimum mulai resto, mengunjungi semua di mask, berakhir di i.
 * best[mask] = min_i T[mask*n + i]; end[mask] = i terbaik.
 * par[mask*n + i] = pendahulu i pada mask tersebut.
 */
export function buildTable(orders) {
  const n = orders.length;
  const size = 1 << n;
  const T = new Float64Array(size * n).fill(Infinity);
  const par = new Int8Array(size * n).fill(-1);
  const best = new Float64Array(size).fill(Infinity);
  const end = new Int8Array(size).fill(-1);
  best[0] = 0;

  for (let i = 0; i < n; i++) {
    T[(1 << i) * n + i] = serviceTime(null, orders[i]);
  }

  for (let mask = 1; mask < size; mask++) {
    for (let i = 0; i < n; i++) {
      if (!(mask & (1 << i))) continue;
      const t = T[mask * n + i];
      if (t === Infinity) continue;
      if (t < best[mask]) {
        best[mask] = t;
        end[mask] = i;
      }
      for (let j = 0; j < n; j++) {
        if (mask & (1 << j)) continue;
        const k = (mask | (1 << j)) * n + j;
        const u = t + serviceTime(orders[i], orders[j]);
        if (u < T[k]) {
          T[k] = u;
          par[k] = i;
        }
      }
    }
  }
  return { n, o: orders, T, par, best, end };
}

/** Urutan kunjungan optimal untuk subset mask (mulai resto). */
export function route(table, mask) {
  const r = [];
  let m = mask;
  let i = table.end[m];
  while (m && i >= 0) {
    r.unshift(table.o[i]);
    const p = table.par[m * table.n + i];
    m ^= 1 << i;
    i = p;
  }
  return r;
}

/** mask dari array order: cocokkan referensi dulu, lalu id (untuk order hasil klon). */
export function maskOf(table, orders) {
  let m = 0;
  for (const a of orders) {
    let i = table.o.indexOf(a);
    if (i < 0) i = table.o.findIndex((b) => b.id === a.id);
    if (i >= 0) m |= 1 << i;
  }
  return m;
}

/** Subset order dari mask. */
export function ordersOfMask(table, mask) {
  const out = [];
  for (let i = 0; i < table.n; i++) if (mask & (1 << i)) out.push(table.o[i]);
  return out;
}

export function valueOfMask(table, mask) {
  return sumValue(ordersOfMask(table, mask));
}

/**
 * Pilih mask dengan pendapatan terbesar dan best[mask] <= W.
 * Seri pendapatan: pilih waktu lebih kecil. Tidak ada yang muat: mask 0.
 */
export function solveDP(table, W) {
  let b = 0;
  let bv = 0;
  let bt = 0;
  const size = 1 << table.n;
  for (let m = 1; m < size; m++) {
    const t = table.best[m];
    if (t > W) continue;
    const v = valueOfMask(table, m);
    if (v > bv || (v === bv && t < bt)) {
      b = m;
      bv = v;
      bt = t;
    }
  }
  return b;
}

/** Evaluasi lengkap satu mask (di luar 0..2^n-1 dianggap kosong). */
export function evaluateMask(table, mask) {
  if (!(mask >= 0 && mask < 1 << table.n) || !Number.isInteger(mask)) {
    return { mask: 0, orders: [], value: 0, minutes: 0 };
  }
  return {
    mask,
    orders: route(table, mask),
    value: valueOfMask(table, mask),
    minutes: mask ? table.best[mask] : 0,
  };
}

/** Waktu rute aktual untuk subset order, dihitung ulang dari urutan rute optimal. */
export function actualMinutes(table, mask) {
  return mask ? routeMinutes(route(table, mask)) : 0;
}
