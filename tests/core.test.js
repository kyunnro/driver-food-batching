// Uji inti (src/core) untuk tiap fase. Jalankan: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mulberry32,
  travel,
  serviceTime,
  grade,
  routeMinutes,
  sumValue,
  makeOrders,
  buildTable,
  route,
  maskOf,
  ordersOfMask,
  valueOfMask,
  solveDP,
  evaluateMask,
  actualMinutes,
  knapsack01,
  greedyRatio,
  compareAll,
  conclude,
  breakdown,
  sameSet,
  HUB,
} from '../src/core/index.js';

function* permutations(arr) {
  if (arr.length <= 1) {
    yield arr;
    return;
  }
  for (let i = 0; i < arr.length; i++) {
    const rest = arr.slice(0, i).concat(arr.slice(i + 1));
    for (const p of permutations(rest)) yield [arr[i], ...p];
  }
}

/** Brute force: coba semua subset lalu semua permutasi rute. */
function bruteForce(table, W) {
  const n = table.n;
  let bestMask = 0;
  let bestValue = 0;
  let bestTime = 0;
  for (let mask = 1; mask < 1 << n; mask++) {
    const orders = ordersOfMask(table, mask);
    let minTime = Infinity;
    for (const perm of permutations(orders)) {
      const t = routeMinutes(perm);
      if (t < minTime) minTime = t;
    }
    if (minTime > W) continue;
    const v = sumValue(orders);
    if (v > bestValue || (v === bestValue && minTime < bestTime)) {
      bestMask = mask;
      bestValue = v;
      bestTime = minTime;
    }
  }
  return { mask: bestMask, value: bestValue, minutes: bestTime };
}

test('rng berseed deterministik', () => {
  const a = mulberry32(12345);
  const b = mulberry32(12345);
  for (let i = 0; i < 50; i++) assert.equal(a(), b());
  const c = mulberry32(12346);
  assert.notEqual(c(), mulberry32(12345)());
});

test('travel = ceil(jarak * 0.15), serah terima 2 menit', () => {
  assert.equal(travel({ x: 5, y: 8 }, { x: 5, y: 8 }), 0);
  // dx=45, dy=0 -> 6.75 -> 7
  assert.equal(travel({ x: 50, y: 50 }, { x: 95, y: 50 }), 7);
  // 3-4-5 -> jarak 50 -> 7.5 -> 8
  assert.equal(travel({ x: 20, y: 20 }, { x: 50, y: 60 }), 8);
  assert.equal(serviceTime(null, { x: 50, y: 50 }), 2);
  assert.equal(serviceTime({ x: 5, y: 8 }, { x: 95, y: 94 }), Math.ceil(Math.hypot(90, 86) * 0.15) + 2);
});

test('grade dari ongkir per menit: S>=2000, A>=1500, B>=1100, sisanya C', () => {
  // w = 2 -> k = v/2
  assert.equal(grade({ x: 50, y: 50, v: 4000 }).grade, 'S');
  assert.equal(grade({ x: 50, y: 50, v: 4200 }).grade, 'S');
  assert.equal(grade({ x: 50, y: 50, v: 3000 }).grade, 'A');
  assert.equal(grade({ x: 50, y: 50, v: 2200 }).grade, 'B');
  assert.equal(grade({ x: 50, y: 50, v: 2000 }).grade, 'C');
  // w = 4 (x=75,y=50: jarak 25 -> 3.75 -> 4, +2=6) -> v=12000 -> 2000 -> S
  assert.equal(serviceTime(null, { x: 75, y: 50 }), 6);
  assert.equal(grade({ x: 75, y: 50, v: 12000 }).grade, 'S');
  assert.equal(grade({ x: 75, y: 50, v: 11999 }).grade, 'A');
});

test('makeOrders berseed: 10 order, stabil, id 1..10, dalam batas peta', () => {
  const a = makeOrders(42);
  const b = makeOrders(42);
  assert.equal(a.length, 10);
  assert.deepEqual(a, b);
  assert.deepEqual(a.map((o) => o.id), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const rng = mulberry32(7);
  for (let s = 0; s < 30; s++) {
    const seed = Math.floor(rng() * 1e9);
    const os = makeOrders(seed);
    const ids = new Set(os.map((o) => `${o.x},${o.y}`));
    assert.equal(ids.size, 10, `seed ${seed}: titik duplikat`);
    for (const o of os) {
      assert.ok(o.v >= 7000 && o.v < 20500);
      assert.ok(o.v % 500 === 0);
      assert.ok(o.x >= 0 && o.x <= 100 && o.y >= 0 && o.y <= 100);
      assert.ok(['S', 'A', 'B', 'C'].includes(o.grade));
      assert.equal(o.grade, grade(o).grade);
    }
  }
});

test('setiap subset punya best[] = min end[i] dan rute par konsisten', () => {
  for (const seed of [1, 2, 3, 42, 99]) {
    const t = buildTable(makeOrders(seed));
    assert.equal(t.best[0], 0);
    for (let m = 1; m < 1 << t.n; m++) {
      let mn = Infinity;
      let ei = -1;
      for (let i = 0; i < t.n; i++) {
        if (!(m & (1 << i))) continue;
        const v = t.T[m * t.n + i];
        if (v < mn) {
          mn = v;
          ei = i;
        }
      }
      assert.equal(t.best[m], mn);
      assert.equal(t.end[m], ei);
      const r = route(t, m);
      assert.equal(r.length, ordersOfMask(t, m).length);
      assert.equal(sumValue(r), valueOfMask(t, m));
      assert.equal(routeMinutes(r), mn, `seed ${seed} mask ${m}: rute tidak cocok`);
      for (const a of r) assert.ok(m & (1 << t.o.indexOf(a)));
    }
  }
});

test('DP Bitmask == brute force pada 200 seed (n <= 8), tanpa rute lewat W', () => {
  const rng = mulberry32(20261226);
  let checked = 0;
  for (let s = 0; s < 200; s++) {
    const seed = s + 1;
    const n = 2 + Math.floor(rng() * 7); // 2..8
    const orders = makeOrders(seed, n);
    const t = buildTable(orders);
    for (const W of [30, 45, 60]) {
      const dpMask = solveDP(t, W);
      const bf = bruteForce(t, W);
      assert.equal(valueOfMask(t, dpMask), bf.value, `seed ${seed} W ${W}: nilai beda`);
      assert.equal(t.best[dpMask], bf.minutes, `seed ${seed} W ${W}: waktu beda`);
      assert.equal(t.best[dpMask], routeMinutes(route(t, dpMask)));
      // Penuh n=10 juga diuji di tes lain; di sini W acak kecil.
    }
    // W acak untuk menembak batas
    const Wrest = Math.floor(rng() * 80);
    const dm = solveDP(t, Wrest);
    const bf = bruteForce(t, Wrest);
    assert.equal(valueOfMask(t, dm), bf.value, `seed ${seed} W ${Wrest}`);
    assert.ok(t.best[dm] <= Wrest);
    checked++;
  }
  assert.equal(checked, 200);
});

test('DP pada 10 order: 200 seed tidak pernah melewati W', () => {
  for (let s = 0; s < 200; s++) {
    const t = buildTable(makeOrders(s + 1));
    for (const W of [30, 45, 60]) {
      const m = solveDP(t, W);
      assert.ok(t.best[m] <= W || m === 0, `seed ${s + 1} W ${W}`);
      assert.equal(t.best[m], routeMinutes(route(t, m)));
    }
  }
});

test('W terlalu kecil: DP mengembalikan mask 0', () => {
  const t = buildTable(makeOrders(5));
  // waktu minimum satu rumah = 2 (titik HUB) atau lebih; W=0 tak muat apa-apa
  assert.equal(solveDP(t, 0), 0);
  assert.equal(evaluateMask(t, 0).value, 0);
  assert.equal(evaluateMask(t, 0).minutes, 0);
});

test('Knapsack: bobot dari resto <= W; jika rute aktual muat, nilainya <= DP', () => {
  let sawOverflow = false;
  for (let s = 0; s < 60; s++) {
    const t = buildTable(makeOrders(s + 7));
    for (const W of [30, 45, 60]) {
      const k = knapsack01(t, W);
      const dp = evaluateMask(t, solveDP(t, W));
      assert.ok(k.weight <= W);
      assert.equal(k.value, sumValue(k.ordersById));
      assert.equal(k.weight, k.ordersById.reduce((sum, a) => sum + serviceTime(null, a), 0));
      assert.equal(k.actualMinutes, k.mask ? t.best[k.mask] : 0);
      if (k.actualMinutes <= W) {
        assert.ok(k.value <= dp.value, `seed ${s + 7} W ${W}: knapsack > DP`);
      } else {
        sawOverflow = true; // knapsack bisa melewati W karena hanya lihat bobot dari resto
      }
    }
  }
  assert.ok(sawOverflow, 'harus ada kasus knapsack melewati W (alasan DP dipakai)');
});

test('Greedy rasio: pilih urut rasio menurun, bobot <= W, nilai <= DP bila rute muat', () => {
  let sawOverflow = false;
  for (let s = 0; s < 60; s++) {
    const t = buildTable(makeOrders(s + 11));
    for (const W of [30, 45, 60]) {
      const g = greedyRatio(t, W);
      const dp = evaluateMask(t, solveDP(t, W));
      // hitung ulang greedy secara independen
      const sorted = [...t.o].sort(
        (a, b) => b.v / serviceTime(null, b) - a.v / serviceTime(null, a) || serviceTime(null, a) - serviceTime(null, b) || a.id - b.id,
      );
      let used = 0;
      let expected = 0;
      for (const a of sorted) {
        const w = serviceTime(null, a);
        if (used + w <= W) {
          used += w;
          expected += a.v;
        }
      }
      assert.equal(g.value, expected, `seed ${s + 11} W ${W}`);
      assert.equal(g.weight, used);
      assert.ok(g.weight <= W);
      assert.equal(g.actualMinutes, g.mask ? t.best[g.mask] : 0);
      if (g.actualMinutes <= W) {
        assert.ok(g.value <= dp.value, `seed ${s + 11} W ${W}: greedy > DP`);
      } else {
        sawOverflow = true;
      }
    }
  }
  assert.ok(sawOverflow, 'harus ada kasus greedy melewati W (alasan DP dipakai)');
});

test('waktu rute sebenarnya dilaporkan untuk ketiga algoritma', () => {
  const t = buildTable(makeOrders(3));
  const c = compareAll(t, 45);
  for (const r of [c.greedy, c.knapsack, c.dp]) {
    assert.equal(r.actualMinutes, r.mask ? t.best[r.mask] : 0);
    assert.equal(r.withinLimit, r.actualMinutes <= 45);
  }
  assert.equal(c.dp.withinLimit, true);
});

test('conclude: pemain vs DP, selisih, himpunan seharusnya diambil/dilewati', () => {
  const t = buildTable(makeOrders(42));
  // pemain mengambil satu order terburuk yang muat
  const worst = [...t.o].sort((a, b) => a.v / serviceTime(null, a) - b.v / serviceTime(null, a))[0];
  const c = conclude(t, 45, [worst]);
  assert.equal(c.mine.value, worst.v);
  assert.equal(c.mine.minutes, t.best[1 << t.o.indexOf(worst)]);
  assert.ok(c.gap >= 0);
  assert.equal(c.best.value, valueOfMask(t, solveDP(t, 45)));
  assert.equal(c.equalValue, c.gap === 0);
  // gabungan himpunan = best + mine
  assert.equal(c.best.value - c.mine.value, c.gap);
  // rincian penjumlahan cocok
  const b = breakdown(t, c.best.route);
  assert.equal(b.valueTotal, c.best.value);
  assert.equal(b.timeTotal, c.best.minutes);
  assert.equal(b.valueAddends.reduce((s, x) => s + x, 0), b.valueTotal);
  assert.equal(b.timeAddends.reduce((s, x) => s + x, 0), b.timeTotal);
  assert.ok(b.routeText.startsWith('Resto \u2192'));
});

test('conclude: pilihan optimal -> gap 0, tidak ada saran buang/ambil', () => {
  const t = buildTable(makeOrders(8));
  const W = 45;
  const best = route(t, solveDP(t, W));
  const c = conclude(t, W, best);
  assert.equal(c.gap, 0);
  assert.equal(c.equalValue, true);
  assert.equal(c.shouldTake.length, 0);
  assert.equal(c.shouldSkip.length, 0);
});

test('conclude: pemain melewati semua order', () => {
  const t = buildTable(makeOrders(9));
  const c = conclude(t, 45, []);
  assert.equal(c.mine.value, 0);
  assert.equal(c.mine.minutes, 0);
  assert.equal(c.gap, c.best.value);
  assert.deepEqual(
    c.shouldTake.map((a) => a.id).sort((x, y) => x - y),
    c.best.orders.map((a) => a.id).sort((x, y) => x - y),
  );
  assert.equal(c.shouldSkip.length, 0);
});

test('conclude: rute pemain tidak pernah lewat W jika order diambil sesuai aturan', () => {
  for (let s = 0; s < 100; s++) {
    const t = buildTable(makeOrders(s + 100));
    for (const W of [30, 45, 60]) {
      const mask = solveDP(t, W);
      const c = conclude(t, W, ordersOfMask(t, mask));
      assert.equal(c.gap, 0);
      assert.ok(c.mine.minutes <= W);
    }
  }
});

test('actualMinutes menghitung ulang rute optimal dan sama dengan tabel', () => {
  const t = buildTable(makeOrders(4));
  const mask = solveDP(t, 45);
  assert.equal(actualMinutes(t, mask), t.best[mask]);
  assert.equal(actualMinutes(t, mask), routeMinutes(route(t, mask)));
  assert.equal(actualMinutes(t, 0), 0);
});

test('penjaga tepi: travel(0, order) = travel(null, order); maskOf cocok lewat id', () => {
  const t = buildTable(makeOrders(6));
  for (const a of t.o) assert.equal(travel(0, a), travel(null, a));
  assert.equal(travel(0, 0), 0);
  const clone = { ...t.o[2] };
  assert.equal(maskOf(t, [clone]), 1 << 2);
  assert.equal(maskOf(t, [t.o[0], t.o[1]]), 3);
});

test('evaluateMask di luar jangkauan dianggap kosong', () => {
  const t = buildTable(makeOrders(4)); // n=10, mask valid < 1024
  for (const bad of [1024, 4096, 99999, -1, 1.5]) {
    assert.deepEqual(evaluateMask(t, bad), { mask: 0, orders: [], value: 0, minutes: 0 });
  }
});

test('conclude: gap 0 bisa beda himpunan; sameSet membedakannya', () => {
  let found = false;
  for (let s = 1; s <= 50 && !found; s++) {
    const tt = buildTable(makeOrders(s));
    const bestMask = solveDP(tt, 30);
    const best = ordersOfMask(tt, bestMask);
    const bestValue = valueOfMask(tt, bestMask);
    for (let m = 1; m < 1 << tt.n; m++) {
      if (m === bestMask || tt.best[m] > 30 || valueOfMask(tt, m) !== bestValue) continue;
      const cc = conclude(tt, 30, ordersOfMask(tt, m));
      if (cc.gap === 0 && !sameSet(cc.mine.orders, cc.best.orders)) {
        assert.equal(cc.equalValue, true);
        assert.ok(cc.shouldTake.length + cc.shouldSkip.length > 0);
        found = true;
        break;
      }
    }
  }
  assert.ok(found, 'harus ada kasus nilai sama dengan himpunan beda');
});

test('extraProfitForExtraTime boleh berisi tambahan waktu negatif', () => {
  const t = buildTable(makeOrders(1));
  const c = conclude(t, 30, [t.o[0]]);
  if (c.gap > 0) assert.ok(Number.isFinite(c.extraProfitForExtraTime.extraMinutes));
});
