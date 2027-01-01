// Kesimpulan simulasi: rute, waktu, selisih, himpunan seharusnya/dilewati.
import { sumValue, HANDOFF, travel } from './model.js?v=2';
import { solveDP, route, maskOf, valueOfMask, ordersOfMask } from './dp.js?v=2';

/**
 * Bandingkan pilihan pemain (mineOrders) dengan solusi optimal DP.
 * Wajib memakai tabel yang sama dengan sesi permainan.
 */
export function conclude(table, W, mineOrders) {
  const mineMask = maskOf(table, mineOrders);
  const bestMask = solveDP(table, W);
  const mineList = ordersOfMask(table, mineMask);
  const bestList = ordersOfMask(table, bestMask);
  const mineRoute = route(table, mineMask);
  const bestRoute = route(table, bestMask);
  const mineValue = sumValue(mineList);
  const bestValue = sumValue(bestList);
  const mineMinutes = mineMask ? table.best[mineMask] : 0;
  const bestMinutes = bestMask ? table.best[bestMask] : 0;
  const gap = bestValue - mineValue;
  const bestIds = new Set(bestList.map((a) => a.id));
  const mineIds = new Set(mineList.map((a) => a.id));
  const shouldTake = bestList.filter((a) => !mineIds.has(a.id));
  const shouldSkip = mineList.filter((a) => !bestIds.has(a.id));
  const waitMinutes = bestMinutes - mineMinutes; // >0: rute terbaik lebih lama tapi lebih untung
  // Skor 0..100; best.value 0: pemain juga 0 -> 100 (tidak ada yang bisa diambil).
  const score = bestValue === 0 ? (mineValue === 0 ? 100 : 0) : (mineValue / bestValue) * 100;

  // Penjelasan untuk tiap saran: ongkir + total waktu bila order ditambahkan / dilepas.
  const idxOf = (a) => table.o.findIndex((b) => b.id === a.id);
  const shouldTakeInfo = shouldTake.map((a) => {
    const i = idxOf(a);
    const afterMask = mineMask | (1 << i);
    const minutesAfter = table.best[afterMask];
    return {
      order: a,
      id: a.id,
      food: a.f,
      value: a.v,
      minutesBefore: mineMinutes,
      minutesAfter,
      extraMinutes: minutesAfter - mineMinutes,
      exceeds: minutesAfter > W,
      limit: W,
    };
  });
  const shouldSkipInfo = shouldSkip.map((a) => {
    const i = idxOf(a);
    const afterMask = mineMask & ~(1 << i);
    const minutesAfter = afterMask ? table.best[afterMask] : 0;
    return {
      order: a,
      id: a.id,
      food: a.f,
      value: a.v,
      minutesBefore: mineMinutes,
      minutesAfter,
      savedMinutes: mineMinutes - minutesAfter,
    };
  });
  return {
    mine: {
      orders: mineList,
      route: mineRoute,
      value: mineValue,
      minutes: mineMinutes,
      count: mineList.length,
      withinLimit: mineMinutes <= W,
    },
    best: {
      orders: bestList,
      route: bestRoute,
      value: bestValue,
      minutes: bestMinutes,
      count: bestList.length,
      withinLimit: bestMinutes <= W,
    },
    gap,
    shouldTake,
    shouldSkip,
    shouldTakeInfo,
    shouldSkipInfo,
    score,
    equalValue: gap === 0,
    // Bisa negatif: rute terbaik kadang lebih cepat DAN lebih untung.
    extraProfitForExtraTime: gap > 0 ? { gap, extraMinutes: waitMinutes } : null,
    W,
  };
}

/** true bila himpunan order sama persis (bukan hanya nilainya sama). */
export function sameSet(mineOrders, bestOrders) {
  const a = new Set(mineOrders.map((x) => x.id));
  const b = new Set(bestOrders.map((x) => x.id));
  if (a.size !== b.size) return false;
  for (const id of a) if (!b.has(id)) return false;
  return true;
}

/** Rincian penjumlahan + rute untuk ditampilkan. */
export function breakdown(table, orders) {
  const r = orders;
  const ways = ['Resto', ...r.map((a) => `#${a.id}`)].join(' \u2192 ');
  const addends = r.map((a) => a.v);
  const legs = [];
  let prev = null;
  for (const a of r) {
    const leg = travel(prev, a) + HANDOFF;
    legs.push(leg);
    prev = a;
  }
  return {
    routeText: ways,
    valueAddends: addends,
    valueTotal: sumValue(r),
    timeAddends: legs,
    timeTotal: legs.reduce((s, x) => s + x, 0),
  };
}
