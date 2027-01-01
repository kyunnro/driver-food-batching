// Render uji skalabilitas: grafik SVG sumbu x = n, sumbu y = median ms (skala log) + tabel.
import { escapeHtml } from './format.js?v=2';

const SERIES = [
  { key: 'dp', label: 'DP Bitmask', color: '#6b2fd6', dash: '' },
  { key: 'greedyFeasible', label: 'Greedy Feasible', color: '#0f766e', dash: '' },
  { key: 'bruteForce', label: 'Brute Force (n \u2264 9)', color: '#b45309', dash: '5 4' },
];

function fmtMs(ms, digits = 3) {
  if (!Number.isFinite(ms)) return '\u2013';
  return ms.toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits }) + ' ms';
}

function logTicks(lo, hi) {
  const ticks = [];
  const e0 = Math.ceil(Math.log10(lo));
  const e1 = Math.floor(Math.log10(hi));
  for (let e = e0; e <= e1; e++) ticks.push(10 ** e);
  if (ticks.length < 3) {
    const a = Math.log10(lo);
    const b = Math.log10(hi);
    for (let i = 0; i <= 4; i++) ticks.push(10 ** (a + ((b - a) * i) / 4));
  }
  return [...new Set(ticks.map((v) => Number(v.toPrecision(4))))];
}

/** Grafik SVG: sumbu x = n, sumbu y = median ms skala log10. */
export function renderScalingChart(report) {
  const rows = report.rows || [];
  if (!rows.length) return '<p class="fine">Belum ada hasil skalabilitas.</p>';

  const W = 560;
  const H = 300;
  const padL = 62;
  const padR = 16;
  const padT = 18;
  const padB = 46;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const all = [];
  for (const r of rows) {
    all.push(r.dp.medianMs, r.greedyFeasible.medianMs);
    if (r.bruteForce) all.push(r.bruteForce.medianMs);
  }
  const positives = all.filter((v) => Number.isFinite(v) && v > 0);
  const minV = positives.length ? Math.min(...positives) : 0.001;
  const maxV = positives.length ? Math.max(...positives) : 1;
  const lo = Math.max(1e-4, minV / 2);
  const hi = Math.max(lo * 10, maxV * 2);
  const logLo = Math.log10(lo);
  const logHi = Math.log10(hi);

  const x = (i) => (rows.length === 1 ? padL + plotW / 2 : padL + (i / (rows.length - 1)) * plotW);
  const y = (v) => {
    const c = Math.min(hi, Math.max(lo, Number.isFinite(v) && v > 0 ? v : lo));
    return padT + (1 - (Math.log10(c) - logLo) / (logHi - logLo)) * plotH;
  };

  const ticks = logTicks(lo, hi);
  const grid = ticks
    .map(
      (t) =>
        `<line x1="${padL}" x2="${W - padR}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}" stroke="#e3cfc4" stroke-width="1"/>` +
        `<text x="${padL - 6}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="#7a6a60">${escapeHtml(
          t >= 1 ? String(t) : String(t),
        )}</text>`,
    )
    .join('');

  const xTicks = rows
    .map(
      (r, i) =>
        `<line x1="${x(i).toFixed(1)}" x2="${x(i).toFixed(1)}" y1="${padT + plotH}" y2="${padT + plotH + 4}" stroke="#7a6a60"/>` +
        `<text x="${x(i).toFixed(1)}" y="${padT + plotH + 18}" text-anchor="middle" font-size="11" font-weight="700" fill="#2a2320">${r.n}</text>`,
    )
    .join('');

  const series = SERIES.map((s) => {
    const pts = [];
    rows.forEach((r, i) => {
      const entry = r[s.key];
      if (!entry) return;
      pts.push({ x: x(i), y: y(entry.medianMs), n: r.n, ms: entry.medianMs });
    });
    if (!pts.length) return '';
    const d = pts.map((p, k) => `${k ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const dots = pts
      .map(
        (p) =>
          `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="#fff" stroke="${s.color}" stroke-width="2.5">` +
          `<title>n=${p.n}: ${fmtMs(p.ms)}</title></circle>`,
      )
      .join('');
    return (
      `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.5"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/>` +
      dots
    );
  }).join('');

  const legend = SERIES.map(
    (s) =>
      `<span class="scale-leg"><i style="background:${s.color}"></i>${escapeHtml(s.label)}</span>`,
  ).join('');

  const svg =
    `<svg class="scale-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik median waktu eksekusi (ms, skala log) terhadap jumlah order n">` +
    `<text x="${padL}" y="12" font-size="10.5" fill="#7a6a60">median ms (skala log10)</text>` +
    grid +
    `<line x1="${padL}" x2="${W - padR}" y1="${padT + plotH}" y2="${padT + plotH}" stroke="#2a2320" stroke-width="1.5"/>` +
    xTicks +
    `<text x="${padL + plotW / 2}" y="${H - 8}" text-anchor="middle" font-size="11" font-weight="700" fill="#2a2320">jumlah order n</text>` +
    series +
    `</svg>`;

  return (
    `<figure class="scale-chart">` +
    `<figcaption class="scale-cap"><b>Uji skalabilitas</b> &middot; ${report.seedIds.length} seed &middot; median ${report.repeats} putaran per seed &middot; shift ${report.shift} menit</figcaption>` +
    `<div class="scale-legend">${legend}</div>` +
    svg +
    `<p class="fine">Sumbu y memakai skala log10 agar pertumbuhan eksponensial DP ($2^n$) terlihat lurus. ` +
    `Brute Force hanya dihitung sampai n = 9 agar browser tidak macet.</p>` +
    `</figure>`
  );
}

/** Tabel angka skalabilitas. */
export function renderScalingTable(report) {
  const rows = report.rows || [];
  const body = rows
    .map((r) => {
      const match = r.bfMatchesDp == null ? '\u2013' : r.bfMatchesDp ? 'ya' : 'TIDAK';
      return (
        `<tr data-n="${r.n}"><th scope="row">${r.n}</th>` +
        `<td>${fmtMs(r.dp.medianMs)}</td>` +
        `<td>${fmtMs(r.greedyFeasible.medianMs)}</td>` +
        `<td>${r.bruteForce ? fmtMs(r.bruteForce.medianMs) : '<span class="muted">tidak dihitung (n &gt; 9)</span>'}</td>` +
        `<td>${match}</td></tr>`
      );
    })
    .join('');
  return (
    `<div class="exp-wrap"><table class="exp-table scale-table" aria-label="Tabel uji skalabilitas">` +
    `<thead><tr><th scope="col">n</th><th scope="col">DP Bitmask</th><th scope="col">Greedy Feasible</th>` +
    `<th scope="col">Brute Force</th><th scope="col">DP = BF?</th></tr></thead>` +
    `<tbody>${body}</tbody></table></div>`
  );
}

export { fmtMs };
