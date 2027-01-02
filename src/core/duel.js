// Adu animasi: pilih lawan (Greedy, Greedy Feasible, Knapsack, DP) memakai solver yang sama.
// Seed, order, dan shift tetap; skor & riwayat tidak terpengaruh.
import { route, maskOf, valueOfMask } from './dp.js?v=2';
import { compareAll } from './compare.js?v=2';

export const PLAYER_COLOR = '#d9431a';
export const DUEL_DEFAULT = 'dp';

/** Label & warna tiap lawan (urutan tampil di layar kesimpulan). */
export const DUEL_OPPONENTS = Object.freeze([
  Object.freeze({ id: 'greedy', label: 'Greedy', color: '#b45309' }),
  Object.freeze({ id: 'greedyFeasible', label: 'Greedy Feasible', color: '#0f766e' }),
  Object.freeze({ id: 'knapsack', label: 'Knapsack', color: '#2563a8' }),
  Object.freeze({ id: 'dp', label: 'DP', color: '#6b2fd6' }),
]);

/** Normalisasi id lawan; id tak dikenal -> DP (default). */
export function normalizeOpponent(id) {
  return DUEL_OPPONENTS.some((o) => o.id === id) ? id : DUEL_DEFAULT;
}

/**
 * Hasil satu lawan untuk tabel & W yang sama dengan permainan.
 * Mengembalikan { id, label, color, value, minutes, withinLimit, overBy, route, count }.
 */
export function solveDuelOpponent(table, W, opponentId = DUEL_DEFAULT) {
  const id = normalizeOpponent(opponentId);
  const meta = DUEL_OPPONENTS.find((o) => o.id === id);
  const r = compareAll(table, W)[id];
  return {
    id,
    label: meta.label,
    color: meta.color,
    value: r.value,
    minutes: r.actualMinutes,
    withinLimit: r.withinLimit,
    overBy: Math.max(0, r.actualMinutes - W),
    route: r.orders,
    count: r.orders.length,
  };
}

/**
 * Data lengkap adu animasi: pemain (Kamu) vs lawan pilihan pada tabel & W yang sama.
 * `mine` dihitung dari himpunan order yang dipilih pemain (sama seperti conclude).
 */
export function buildDuel(table, W, mineOrders, opponentId = DUEL_DEFAULT) {
  const mineMask = maskOf(table, mineOrders);
  const mineRoute = route(table, mineMask);
  const mineValue = valueOfMask(table, mineMask);
  const mineMinutes = mineMask ? table.best[mineMask] : 0;
  const mine = {
    id: 'mine',
    label: 'Kamu',
    color: PLAYER_COLOR,
    value: mineValue,
    minutes: mineMinutes,
    withinLimit: mineMinutes <= W,
    overBy: Math.max(0, mineMinutes - W),
    route: mineRoute,
    count: mineRoute.length,
  };
  const opponent = solveDuelOpponent(table, W, opponentId);
  return { W, mine, opponent };
}
