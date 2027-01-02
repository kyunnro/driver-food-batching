// Render tab Eksperimen (string HTML murni, tanpa DOM).
import { rupiah, escapeHtml } from './format.js?v=5';

const ALGOS = [
  {
    key: 'greedy',
    label: 'Greedy Rasio',
    color: '#b45309',
    sub: 'Ambil rasio Rp/menit tertinggi, tanpa cek rute gabungan',
  },
  {
    key: 'greedyFeasible',
    label: 'Greedy Feasible',
    color: '#0f766e',
    sub: 'Urut rasio tertinggi, hanya ambil jika rute muat',
  },
  {
    key: 'knapsack',
    label: 'Knapsack 0/1',
    color: '#2563a8',
    sub: 'Maksimalkan ongkir pakai waktu dari resto saja',
  },
  {
    key: 'dp',
    label: 'DP Bitmask',
    color: '#6b2fd6',
    sub: 'Cari kombinasi & urutan rute paling untung (eksak)',
  },
];

/** Format milidetik untuk tampilan (locale id-ID, 2 desimal). */
export function formatMs(ms) {
  const v = Number.isFinite(ms) ? ms : 0;
  return v.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ms';
}

/** Ringkasan rata-rata & total per algoritma. */
export function renderExperimentSummary(report) {
  const { algorithms, comparison, seedStart, seedCount, shift, repeats } = report;
  const cards = ALGOS.map(({ key, label, color, sub }) => {
    const a = algorithms[key];
    const feasPct = seedCount > 0 ? Math.max(0, Math.min(100, (a.feasibleCount / seedCount) * 100)) : 0;
    return (
      `<div class="exp-card" data-algo="${key}">` +
      `<b class="t" style="color:${color}">${label}</b>` +
      `<span class="exp-algo-sub">${escapeHtml(sub)}</span>` +
      `<span class="big">${rupiah(Math.round(a.avgValue))}</span>` +
      `<span class="muted">rata-rata nilai / seed</span>` +
      (a.overLimitCount
        ? `<span class="muted">muat saja: ${
            a.avgValueFeasible == null ? '&ndash;' : rupiah(Math.round(a.avgValueFeasible))
          }</span>`
        : '') +
      `<span class="exp-ms">${formatMs(a.avgMs)} <span class="muted">rata-rata median waktu</span></span>` +
      `<div class="exp-feas-bar" aria-label="${a.feasibleCount} dari ${seedCount} muat">` +
      `<div class="exp-feas-fill" style="width:${feasPct.toFixed(1)}%;background:${a.overLimitCount ? '#b45309' : color}"></div>` +
      `</div>` +
      `<span class="exp-meta">${a.feasibleCount}/${seedCount} muat &le; ${shift} menit` +
      (a.overLimitCount ? ` &middot; <b class="badge-over">${a.overLimitCount} lewat batas</b>` : '') +
      `</span>` +
      `<span class="exp-meta">selisih rerata vs DP (seed muat): <b>${
        a.avgGapFeasible == null ? '&ndash;' : rupiah(Math.round(a.avgGapFeasible))
      }</b></span>` +
      `</div>`
    );
  }).join('');

  const suffix = repeats ? `, median ${repeats} putaran + 1 pemanasan` : '';
  const cmp =
    `<p class="exp-note">Seed ${seedStart}&ndash;${seedStart + seedCount - 1}, shift ${shift} menit, ` +
    `${seedCount} seed berseed${suffix}. Menang/seri dihitung hanya pada seed yang solusinya muat &le; ${shift} menit. ` +
    `DP Bitmask lebih untung dari Greedy di <b>${comparison.dpBeatsGreedy}/${seedCount}</b> seed ` +
    `(seri ${comparison.dpTiesGreedy}; Greedy lewat batas ${comparison.violations.greedy} seed), ` +
    `dari Greedy Feasible di <b>${comparison.dpBeatsGreedyFeasible}/${seedCount}</b> seed ` +
    `(seri ${comparison.dpTiesGreedyFeasible}), ` +
    `dan dari Knapsack di <b>${comparison.dpBeatsKnapsack}/${seedCount}</b> seed ` +
    `(seri ${comparison.dpTiesKnapsack}; Knapsack lewat batas ${comparison.violations.knapsack} seed).</p>`;

  return `<div class="exp-cards">${cards}</div>${cmp}`;
}

export function cell(algo, shift, isBest = false) {
  const over = !algo.feasible;
  // pembulatan sama dengan CSV (3 desimal) supaya data-ms dan CSV selalu cocok
  const ms3 = (Math.round((Number.isFinite(algo.ms) ? algo.ms : 0) * 1000) / 1000).toFixed(3);
  return (
    `<td class="exp-cell${over ? ' over' : isBest ? ' is-best' : ''}" data-nilai="${algo.value}" data-ms="${ms3}">` +
    `<span class="exp-val">${rupiah(algo.value)}${isBest && !over ? ' <span class="exp-best-dot" title="Terbaik (muat)">&#9733;</span>' : ''}</span>` +
    `<span class="exp-time">${formatMs(algo.ms)}</span>` +
    `<span class="exp-route">${algo.minutes} menit${over ? ` <b class="badge-over">&gt; ${shift} &middot; lewat batas</b>` : ''}` +
    `<span class="muted"> &middot; ${algo.count} order</span></span>` +
    `</td>`
  );
}

/** Tabel per seed: nilai, waktu ms, rute aktual tiap algoritma. */
export function renderExperimentTable(report) {
  const { rows, shift, algorithms } = report;
  const body = rows
    .map((r) => {
      const feasVals = ALGOS.map(({ key }) => r[key])
        .filter((a) => a && a.feasible)
        .map((a) => a.value);
      const bestVal = feasVals.length ? Math.max(...feasVals) : null;
      return (
        `<tr data-seed="${r.seed}">` +
        `<th scope="row">${r.seed}</th>` +
        ALGOS.map(({ key }) => cell(r[key], shift, bestVal !== null && r[key].feasible && r[key].value === bestVal)).join('') +
        `</tr>`
      );
    })
    .join('');

  const foot = ALGOS.map(({ key }) => {
    const a = algorithms[key];
    return `<td><b>${rupiah(Math.round(a.totalValue))}</b><span class="exp-time">${formatMs(a.totalMs)}</span></td>`;
  }).join('');

  return (
    `<table class="exp-table" aria-label="Perbandingan algoritma per seed">` +
    `<thead><tr>` +
    `<th rowspan="2" scope="col">Seed</th>` +
    ALGOS.map(({ key, label, color }) => `<th colspan="1" scope="col" style="color:${color}">${escapeHtml(label)}</th>`).join('') +
    `</tr><tr class="sub">` +
    `<th scope="col" class="muted">nilai &middot; waktu &middot; rute</th>`.repeat(ALGOS.length) +
    `</tr></thead>` +
    `<tbody>${body}</tbody>` +
    `<tfoot><tr><th scope="row">Total</th>${foot}</tr></tfoot>` +
    `</table>`
  );
}


/** Legenda metode pengukuran. */
export function experimentCaption() {
  return (
    `<p class="fine">Nilai = total ongkir yang didapat. Waktu = median waktu eksekusi di browser ini ` +
    `(1 putaran pemanasan tidak dicatat, lalu median beberapa putaran). ` +
    `Greedy: memilih urut rasio (bobot dari resto); Greedy Feasible: urut rasio lalu cek kelayakan dengan membangun tabel DP ` +
    `hanya untuk order terpilih + kandidat (bukan tabel penuh) dan mengambil bila rute optimal subset itu muat &le; W; ` +
    `Knapsack 0/1: bobot waktu dari resto; ` +
    `DP Bitmask: membangun tabel T + memilih mask terbaik. ` +
    `Rute = waktu tempuh sebenarnya; Greedy/Knapsack bisa <b>lewat batas</b> karena hanya melihat bobot dari resto ` +
    `(ditandai merah + teks &ldquo;lewat batas&rdquo;). Data acak berseed, hasil tidak dikarang.</p>`
  );
}