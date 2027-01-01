// Data order acak berseed. Semua nama menu fiktif.
import { mulberry32, shuffle } from './rng.js?v=2';
import { serviceTime, grade, travel, sumValue, routeMinutes } from './model.js?v=2';

export const FOOD = Object.freeze([
  'Ayam geprek',
  'Nasi goreng',
  'Bakso urat',
  'Es teh & roti bakar',
  'Mie pedas',
  'Sate ayam',
  'Martabak',
  'Soto ayam',
  'Seblak',
  'Nasi padang',
]);

export const SPOTS = Object.freeze(
  [5, 25, 75, 95].flatMap((x) => [8, 30, 52, 74, 94].map((y) => ({ x, y }))),
);

export const ORDER_COUNT = 10;

/**
 * Buat 10 order deterministik dari seed.
 * - 10 dari 20 titik dikocok.
 * - ongkir = (14 + floor(rng*27)) * 500 (sama dengan prototipe).
 * - grade dihitung dari ongkir per menit.
 */
export function makeOrders(seed, count = ORDER_COUNT) {
  const rng = mulberry32(seed);
  // Maksimal 20 karena hanya ada 20 spot; nama menu boleh berulang untuk n > 10.
  const n = Math.max(0, Math.min(Math.floor(count), SPOTS.length));
  const spots = shuffle(SPOTS, rng);
  const out = [];
  for (let i = 0; i < n; i++) {
    const v = (14 + Math.floor(rng() * 27)) * 500;
    const order = { id: i + 1, x: spots[i].x, y: spots[i].y, f: FOOD[i % FOOD.length], v };
    order.minutes = serviceTime(null, order);
    order.grade = grade(order).grade;
    out.push(order);
  }
  return out;
}

/** Ringkasan singkat order untuk ditampilkan (tanpa DOM). */
export function describeOrder(order) {
  return {
    id: order.id,
    food: order.f,
    value: order.v,
    minutesFromResto: travel(null, order) + 2,
    grade: grade(order).grade,
  };
}

export { sumValue, routeMinutes };
