// Visualisasi langkah DP Bitmask untuk contoh kecil (3-4 order).
// Fungsi pembuat langkah mereplay loop buildTable dengan urutan yang sama,
// sehingga angka lama/baru dijamin sama dengan isi tabel T.
import { serviceTime } from '../core/model.js?v=5';
import { buildTable, solveDP, route } from '../core/dp.js?v=5';
import { rupiah, escapeHtml } from './format.js?v=5';

export const DP_DEMO_COUNT = 4;

/** String biner n bit, bit kiri = order berindeks terbesar. */
export function binaryMask(mask, n) {
  return (mask >>> 0).toString(2).padStart(n, '0');
}

/** Daftar label order dalam mask: ["#1 Nasi goreng", ...]. */
export function maskOrders(orders, mask) {
  const out = [];
  for (let i = 0; i < orders.length; i++) {
    if (mask & (1 << i)) out.push({ i, id: orders[i].id, food: orders[i].f, value: orders[i].v });
  }
  return out;
}

/**
 * Rekonstruksi rute lewat par, dibaca mundur dari end[mask].
 * Mengembalikan array langkah { mask, maskBinary, i, par, parOrder } dari akhir ke awal.
 */
export function reconstruct(table, mask) {
  const trace = [];
  let m = mask;
  let i = m ? table.end[m] : -1;
  while (m && i >= 0) {
    const p = table.par[m * table.n + i];
    trace.push({
      mask: m,
      maskBinary: binaryMask(m, table.n),
      i,
      id: table.o[i].id,
      par: p,
      parId: p >= 0 ? table.o[p].id : null,
    });
    m ^= 1 << i;
    i = p;
  }
  return trace;
}

/**
 * Buat model visualisasi: { orders, W, table, steps, summary }.
 * steps[0..] = inisialisasi T[{i},i], lalu tiap update T[newMask,j] yang lebih kecil,
 * diakhiri satu langkah 'final' berisi mask terbaik + rekonstruksi rute.
 */
export function dpSteps(orders, W) {
  const table = buildTable(orders);
  const n = orders.length;
  const size = 1 << n;
  const T = new Float64Array(size * n).fill(Infinity);
  const par = new Int8Array(size * n).fill(-1);
  const steps = [];

  const bestOf = (mask) => table.best[mask];
  const overOf = (mask) => {
    const b = bestOf(mask);
    return Number.isFinite(b) && b > W;
  };
  const maskInfo = (mask) => ({
    mask,
    binary: binaryMask(mask, n),
    orders: maskOrders(orders, mask),
    best: bestOf(mask),
    bestFinite: Number.isFinite(bestOf(mask)),
    over: overOf(mask),
  });

  for (let i = 0; i < n; i++) {
    const mask = 1 << i;
    const value = serviceTime(null, orders[i]);
    T[mask * n + i] = value;
    steps.push({
      type: 'init',
      mask,
      i,
      j: null,
      newMask: mask,
      oldValue: null,
      newValue: value,
      over: overOf(mask),
      best: bestOf(mask),
      ...maskInfo(mask),
      text: `Inisialisasi T[${binaryMask(mask, n)}, ${i}] = waktu dari resto ke order #${orders[i].id} = ${value} menit`,
    });
  }

  for (let mask = 1; mask < size; mask++) {
    for (let i = 0; i < n; i++) {
      if (!(mask & (1 << i))) continue;
      const t = T[mask * n + i];
      if (t === Infinity) continue;
      for (let j = 0; j < n; j++) {
        if (mask & (1 << j)) continue;
        const newMask = mask | (1 << j);
        const k = newMask * n + j;
        const oldValue = T[k];
        const newValue = t + serviceTime(orders[i], orders[j]);
        if (newValue < T[k]) {
          T[k] = newValue;
          par[k] = i;
          steps.push({
            ...maskInfo(newMask),
            type: 'update',
            mask,
            i,
            j,
            newMask,
            newMaskBinary: binaryMask(newMask, n),
            oldValue: oldValue === Infinity ? null : oldValue,
            newValue,
            fromValue: t,
            fromMask: mask,
            fromBinary: binaryMask(mask, n),
            fromI: i,
            toJ: j,
            iId: orders[i].id,
            jId: orders[j].id,
            fromFood: orders[i].f,
            toFood: orders[j].f,
            over: overOf(newMask),
            best: bestOf(newMask),
            text:
              `T[${binaryMask(newMask, n)}, ${j}] = min(lama, T[${binaryMask(mask, n)}, ${i}] + waktu #${orders[i].id} \u2192 #${orders[j].id}) ` +
              `= min(${oldValue === Infinity ? '\u221e' : oldValue}, ${t} + ${newValue - t}) = ${newValue}`,
          });
        }
      }
    }
  }

  const bestMask = solveDP(table, W);
  const bestRoute = route(table, bestMask);
  const trace = reconstruct(table, bestMask);
  const finalStep = {
    type: 'final',
    mask: bestMask,
    newMask: bestMask,
    binary: binaryMask(bestMask, n),
    orders: maskOrders(orders, bestMask),
    best: table.best[bestMask],
    bestFinite: true,
    over: table.best[bestMask] > W,
    value: bestMask ? maskOrders(orders, bestMask).reduce((s, a) => s + a.value, 0) : 0,
    route: bestRoute,
    routeText: ['Resto', ...bestRoute.map((a) => `#${a.id} ${a.f}`)].join(' \u2192 '),
    trace,
    W,
    text: `Mask terbaik ${binaryMask(bestMask, n)}: ${bestRoute.length} order, ${table.best[bestMask]} menit \u2264 ${W} menit.`,
  };
  steps.push(finalStep);

  return {
    orders,
    W,
    n,
    table,
    steps,
    bestMask,
    bestRoute,
    summary: {
      bestMask,
      bestBinary: binaryMask(bestMask, n),
      bestValue: finalStep.value,
      bestMinutes: table.best[bestMask],
      routeText: finalStep.routeText,
      trace,
    },
  };
}

/** HTML daftar order contoh. */
export function renderDpOrders(view) {
  const items = view.orders
    .map(
      (a, i) =>
        `<li><b>bit ${i} / #${a.id}</b> ${escapeHtml(a.f)} &middot; ${rupiah(a.v)} &middot; dari resto ${serviceTime(null, a)} menit</li>`,
    )
    .join('');
  return (
    `<p class="fine">Contoh ${view.n} order, batas shift W = ${view.W} menit. ` +
    `T[mask, i] = waktu minimum mulai resto, mengunjungi semua order di mask, berakhir di i.</p>` +
    `<p class="dp-guide">Cara baca bitmask: tiap bit mewakili 1 order dari kanan ke kiri (bit 0 = order #1, bit 1 = order #2, dst.); <b>1</b> = masuk rute, <b>0</b> = belum.</p>` +
    `<ul class="dp-orders">${items}</ul>`
  );
}

/** Tombol kontrol visualisasi. */
export function renderDpControls(index, total, playing) {
  const atStart = index <= 0;
  const atEnd = index >= total - 1;
  return (
    `<button id="dpPrev" type="button"${atStart ? ' disabled' : ''}>&larr; Sebelumnya</button>` +
    `<button id="dpNext" type="button"${atEnd ? ' disabled' : ''}>Berikutnya &rarr;</button>` +
    `<button id="dpPlay" type="button" class="${playing ? 'primary' : ''}">${playing ? 'Jeda' : 'Putar'}</button>`
  );
}

function renderBitPills(binary) {
  const n = binary.length;
  return `<span class="dp-bits" aria-label="mask ${binary}">${[...binary]
    .map((ch, idx) => {
      const bit = n - 1 - idx;
      const on = ch === '1';
      return `<span class="dp-bit ${on ? 'on' : 'off'}" title="bit ${bit}">${ch}</span>`;
    })
    .join('')}</span>`;
}

function orderList(infos) {
  if (!infos.length) return '<span class="muted">Tidak ada</span>';
  return infos.map((o) => `<span class="dp-chip">bit ${o.i} &middot; #${o.id} ${escapeHtml(o.food)}</span>`).join(' ');
}

/**
 * HTML satu langkah. index 0..steps.length-1.
 * Menampilkan mask biner, himpunan order, transisi i -> j, nilai lama & baru,
 * sorotan best[mask] > W, dan di akhir rekonstruksi rute lewat par.
 */
export function renderDpStep(view, index) {
  const total = view.steps.length;
  const idx = Math.max(0, Math.min(total - 1, index));
  const s = view.steps[idx];
  const banner =
    `<div class="dp-head"><span class="chip">Langkah ${idx + 1} / ${total}</span>` +
    `<span class="chip">${s.type === 'init' ? 'Inisialisasi' : s.type === 'update' ? 'Transisi' : 'Hasil akhir'}</span></div>`;

  if (s.type === 'final') {
    const traceRows = s.trace
      .map(
        (t) =>
          `<tr><td>mask ${t.maskBinary} (${t.mask})</td><td>i = ${t.i} (#${t.id})</td>` +
          `<td>par = ${t.parId == null ? '\u2013 (awal)' : `${t.par} (#${t.parId})`}</td></tr>`,
      )
      .join('');
    return (
      banner +
      `<div class="dp-step">` +
      `<p><b>Mask terbaik:</b> ${renderBitPills(s.binary)} <code>${s.binary}</code> (${s.mask}) &middot; ${s.orders.length} order &middot; ` +
      `<b>${s.best} menit</b> &le; W ${s.W} menit &middot; total ongkir <b>Rp${s.value.toLocaleString('id-ID')}</b></p>` +
      `<p><b>Himpunan order:</b> ${s.orders.length ? s.orders.map((o) => `#${o.id} ${o.food}`).join(', ') : 'kosong'}</p>` +
      `<p><b>Rekonstruksi rute lewat par (dibaca mundur):</b></p>` +
      `<table class="dp-table"><thead><tr><th>mask</th><th>akhir i</th><th>pendahulu</th></tr></thead>` +
      `<tbody>${traceRows || '<tr><td colspan="3">mask kosong</td></tr>'}</tbody></table>` +
      `<p><b>Rute:</b> ${s.routeText}</p>` +
      `</div>`
    );
  }

  const isInit = s.type === 'init';
  const oldText = isInit ? '\u2013' : s.oldValue == null ? '\u221e (belum terisi)' : `${s.oldValue} menit`;
  const overflow = s.over
    ? `<p class="dp-over"><b>best[${s.binary}] = ${s.best} menit &gt; W ${view.W} menit &rarr; MELEWATI BATAS, tidak boleh dipilih.</b></p>`
    : `<p class="dp-ok">best[${s.binary}] = ${Number.isFinite(s.best) ? s.best + ' menit' : '\u221e'} &le; W ${view.W} menit</p>`;

  return (
    banner +
    `<div class="dp-step">` +
    (isInit
      ? `<p><b>Inisialisasi:</b> order #${s.iId ?? view.orders[s.i].id} (${
          view.orders[s.i].f
        }) &rarr; <code>T[${s.binary}, ${s.i}] = ${s.newValue} menit</code></p>`
      : `<p><b>Transisi i &rarr; j:</b> dari <code>mask ${s.fromBinary}</code> berakhir di ` +
        `<b>i = ${s.i} (#${s.iId} ${s.fromFood})</b> menuju <b>j = ${s.j} (#${s.jId} ${s.toFood})</b></p>` +
        `<p><code>T[${s.newMaskBinary}, ${s.j}] = min(lama, T[${s.fromBinary}, ${s.i}] + waktu #${s.iId} &rarr; #${s.jId}) = ` +
        `min(${s.oldValue == null ? '\u221e' : s.oldValue}, ${s.fromValue} + ${s.newValue - s.fromValue}) = ` +
        `<b>${s.newValue} menit</b></code></p>`) +
    `<p><b>Mask target:</b> ${renderBitPills(s.binary)} <code>${s.binary}</code> (biner) = desimal ${s.mask}</p>` +
    `<p><b>Himpunan order:</b> ${orderList(s.orders)}</p>` +
    `<p><b>Nilai lama:</b> ${oldText} &nbsp; <b>Nilai baru:</b> ${s.newValue} menit</p>` +
    overflow +
    `</div>`
  );
}

/** Tabel DP lengkap + penjelasan untuk panel kanan visualisasi (langkah di kiri). */
export function renderDpTable(view, index) {
  const n = view.n;
  const size = 1 << n;
  const T = view.table.T;
  const best = view.table.best;
  const end = view.table.end;
  const step = view.steps[Math.max(0, Math.min(view.steps.length - 1, index))];
  const curMask = step ? step.newMask : -1;
  const curJ = step && step.type === 'update' ? step.j : step && step.type === 'init' ? step.i : -1;
  const rows = [];
  for (let mask = 1; mask < size; mask++) {
    const b = best[mask];
    const over = Number.isFinite(b) && b > view.W;
    const isCur = mask === curMask;
    const cells = [];
    for (let j = 0; j < n; j++) {
      const v = T[mask * n + j];
      const isCell = isCur && j === curJ;
      cells.push(
        `<td class="num${isCell ? ' dp-cell-cur' : ''}">${Number.isFinite(v) ? v : '\u2013'}</td>`,
      );
    }
    const bin = binaryMask(mask, n);
    rows.push(
      `<tr class="${isCur ? 'dp-row-cur ' : ''}${over ? 'dp-row-over' : ''}">` +
        `<td>${renderBitPills(bin)} <span class="muted">(${mask})</span></td>` +
        cells.join('') +
        `<td class="num">${Number.isFinite(b) ? b : '\u2013'}</td>` +
        `<td>${end[mask] >= 0 ? end[mask] : '\u2013'}</td>` +
        `<td>${over ? '<b class="badge-over">lewat batas</b>' : '\u2013'}</td>` +
        `</tr>`,
    );
  }
  const head = Array.from({ length: n }, (_, j) => `<th class="num">T[.,${j}]</th>`).join('');
  return (
    `<div class="dp-panel">` +
    `<h3>Tabel DP T[mask, i] (menit) &amp; best[mask]</h3>` +
    `<p class="dp-expl"><b>Penjelasan:</b> T[mask, i] = waktu minimum mulai resto, mengunjungi semua order di mask, ` +
    `berakhir di i. Baris ungu = mask yang sedang dibahas langkah ini; baris merah = best[mask] &gt; W ${view.W} menit ` +
    `(tidak boleh dipilih). best[mask] = min_i T[mask, i], end[mask] = i terbaik. ` +
    `Mask terbaik ${view.summary.bestBinary} (${view.summary.bestMask}) &rarr; ${view.summary.bestMinutes} menit, ` +
    `rute: ${view.summary.routeText}.</p>` +
    `<div class="exp-wrap"><table class="exp-table dp-table" aria-label="Tabel DP lengkap">` +
    `<thead><tr><th>mask</th>${head}<th class="num">best</th><th>end</th><th>status</th></tr></thead>` +
    `<tbody>${rows.join('')}</tbody></table></div>` +
    `</div>`
  );
}