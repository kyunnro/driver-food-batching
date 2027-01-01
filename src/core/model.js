// Model waktu, jarak, dan grade. Tanpa DOM.

export const HUB = Object.freeze({ x: 50, y: 50 });
export const SPEED = 0.15; // menit per satuan jarak
export const HANDOFF = 2; // menit serah terima per rumah

/** Titik order; null/undefined/0 berarti resto (HUB). */
export function pointOf(o) {
  return o == null || o === 0 ? HUB : o;
}

/** travel(a,b) = ceil(jarak x 0,15) menit. */
export function travel(a, b) {
  const p = pointOf(a);
  const q = pointOf(b);
  return Math.ceil(Math.hypot(p.x - q.x, p.y - q.y) * SPEED);
}

/** Waktu layanan satu rumah: travel + 2 menit serah terima. */
export function serviceTime(from, to) {
  return travel(from, to) + HANDOFF;
}

/** Waktu rute = total T.best[mask] (tanpa kembali ke resto). */
export function routeMinutes(route) {
  let t = 0;
  let prev = null;
  for (const a of route) {
    t += serviceTime(prev, a);
    prev = a;
  }
  return t;
}

/** Grade dari ongkir per menit (waktu dari resto + serah terima). */
export function grade(order) {
  const k = order.v / serviceTime(null, order);
  if (k >= 2000) return { grade: 'S', color: '#c93a14', ratio: k };
  if (k >= 1500) return { grade: 'A', color: '#2e8b57', ratio: k };
  if (k >= 1100) return { grade: 'B', color: '#2563a8', ratio: k };
  return { grade: 'C', color: '#777777', ratio: k };
}

export function sumValue(orders) {
  return orders.reduce((s, a) => s + a.v, 0);
}
