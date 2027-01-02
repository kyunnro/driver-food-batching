// Riwayat skor per seed & shift di localStorage, dibungkus try/catch agar aman
// saat penyimpanan diblokir / penuh / mode privat.
import { escapeHtml } from './format.js?v=5';

export const HISTORY_KEY = 'driverFood.history.v1';
export const HISTORY_LIMIT = 50;

function defaultStorage() {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    /* akses localStorage bisa melempar */
  }
  return null;
}

function sanitize(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((e) => e && typeof e === 'object' && Number.isFinite(e.seed) && Number.isFinite(e.shift))
    .map((e) => ({
      seed: Math.floor(e.seed),
      shift: Math.floor(e.shift),
      score: Number.isFinite(e.score) ? e.score : 0,
      mineValue: Number.isFinite(e.mineValue) ? e.mineValue : 0,
      bestValue: Number.isFinite(e.bestValue) ? e.bestValue : 0,
      at: Number.isFinite(e.at) ? e.at : 0,
    }));
}

/** Baca riwayat (array terbaru dulu). Tidak pernah melempar. */
export function loadHistory(storage = defaultStorage()) {
  if (!storage) return [];
  try {
    const raw = storage.getItem(HISTORY_KEY);
    if (!raw) return [];
    return sanitize(JSON.parse(raw)).slice(0, HISTORY_LIMIT);
  } catch {
    return [];
  }
}

/** Simpan satu entri di depan; kembalikan daftar terbaru. Tidak pernah melempar. */
export function addHistoryEntry(entry, storage = defaultStorage(), nowMs = Date.now()) {
  const list = loadHistory(storage);
  const item = {
    seed: Math.floor(Number(entry.seed) || 0),
    shift: Math.floor(Number(entry.shift) || 0),
    score: Number.isFinite(entry.score) ? entry.score : 0,
    mineValue: Number.isFinite(entry.mineValue) ? entry.mineValue : 0,
    bestValue: Number.isFinite(entry.bestValue) ? entry.bestValue : 0,
    at: Number.isFinite(entry.at) ? entry.at : nowMs,
  };
  const next = [item, ...list].slice(0, HISTORY_LIMIT);
  if (storage) {
    try {
      storage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      /* penyimpanan gagal: tetap kembalikan daftar untuk sesi ini */
    }
  }
  return next;
}

/** Hapus riwayat. Tidak pernah melempar. */
export function clearHistory(storage = defaultStorage()) {
  if (!storage) return [];
  try {
    storage.removeItem(HISTORY_KEY);
  } catch {
    /* abaikan */
  }
  return [];
}

/** Link dengan ?seed=N berdasarkan origin+pathname saat ini. */
export function seedLink(seed, loc) {
  const base = loc && loc.origin && loc.origin !== 'null' ? `${loc.origin}${loc.pathname}` : 'index.html';
  return `${base}?seed=${Math.abs(Math.floor(Number(seed) || 0))}`;
}

/** Tampilan HTML riwayat skor. */
export function renderHistory(history) {
  if (!history || !history.length) {
    return '<p class="fine hist-empty">Belum ada riwayat. Selesaikan satu shift untuk melihat skormu di sini.</p>';
  }
  const rows = history
    .map((e) => {
      const s = Number.isFinite(e.score) ? e.score : 0;
      const tier = s >= 95 ? 'hist-high' : s >= 75 ? 'hist-mid' : 'hist-low';
      return (
        `<tr><th scope="row">#${e.seed}</th><td class="num">${e.shift} menit</td>` +
        `<td class="num"><span class="hist-score ${tier}">${formatScore(s)}</span></td>` +
        `<td class="num">${e.mineValue.toLocaleString('id-ID')} <span class="muted">/</span> ${e.bestValue.toLocaleString('id-ID')}</td></tr>`
      );
    })
    .join('');
  return (
    `<div class="exp-wrap"><table class="exp-table hist-table" aria-label="Riwayat skor">` +
    `<thead><tr><th scope="col">Seed</th><th scope="col" class="num">Shift</th><th scope="col" class="num">Skor</th><th scope="col" class="num">Ongkir / terbaik</th></tr></thead>` +
    `<tbody>${rows}</tbody></table></div>`
  );
}

/** Format skor persen: 1 desimal, locale id-ID. */
export function formatScore(score) {
  const v = Number.isFinite(score) ? score : 0;
  return v.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
}

export { escapeHtml };
