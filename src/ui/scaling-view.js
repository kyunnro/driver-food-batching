// Render uji skalabilitas: grafik SVG sumbu x = n, sumbu y = median ms (skala log) + tabel.
import { escapeHtml } from './format.js?v=5';

const SERIES = [
  { key: 'dp', label: 'DP Bitmask', color: '#5b34c2', dash: '' },
  { key: 'greedyFeasible', label: 'Greedy Feasible', color: '#0f766e', dash: '' },
  { key: 'bruteForce', label: 'Brute Force (n \u2264 9)', color: '#a85d12', dash: '5 4' },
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

  const fontSans = `'Plus Jakarta Sans', system-ui, sans-serif`;
  const fontMono = `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  const ticks = logTicks(lo, hi);
  const grid = ticks
    .map(
      (t) =>
        `<line x1="${padL}" x2="${W - padR}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}" stroke="#e5dfd5" stroke-width="1" stroke-dasharray="3 4"/>` +
        `<text x="${padL - 8}" y="${(y(t) + 3.5).toFixed(1)}" text-anchor="end" font-size="10" font-family="${fontMono}" fill="#57534e">${escapeHtml(
          String(t),
        )}</text>`,
    )
    .join('');

  const xTicks = rows
    .map(
      (r, i) =>
        `<line x1="${x(i).toFixed(1)}" x2="${x(i).toFixed(1)}" y1="${padT + plotH}" y2="${padT + plotH + 4}" stroke="#cbc3b5" stroke-width="1"/>` +
        `<text x="${x(i).toFixed(1)}" y="${padT + plotH + 18}" text-anchor="middle" font-size="11" font-weight="700" font-family="${fontMono}" fill="#1c1917">${r.n}</text>`,
    )
    .join('');

  const baseY = (padT + plotH).toFixed(1);
  const series = SERIES.map((s) => {
    const pts = [];
    rows.forEach((r, i) => {
      const entry = r[s.key];
      if (!entry) return;
      pts.push({ x: x(i), y: y(entry.medianMs), n: r.n, ms: entry.medianMs });
    });
    if (!pts.length) return '';
    const d = pts.map((p, k) => `${k ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const area =
      s.key === 'dp' && pts.length > 1
        ? `<path d="${d} L${pts[pts.length - 1].x.toFixed(1)},${baseY} L${pts[0].x.toFixed(1)},${baseY} Z" fill="${s.color}" fill-opacity="0.08"/>`
        : '';
    const dots = pts
      .map(
        (p) =>
          `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="#fff" stroke="${s.color}" stroke-width="2.5">` +
          `<title>${escapeHtml(s.label)} n=${p.n}: ${fmtMs(p.ms)}</title></circle>`,
      )
      .join('');
    return (
      area +
      `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/>` +
      dots
    );
  }).join('');

  const legend = SERIES.map(
    (s) =>
      `<span class="scale-leg"><i style="${s.dash ? `background:transparent;border-top:2.5px dashed ${s.color};height:0;border-radius:0` : `background:${s.color}`}"></i>${escapeHtml(s.label)}</span>`,
  ).join('');

  const svg =
    `<svg class="scale-svg" viewBox="0 0 ${W} ${H}" font-family="${fontSans}" role="img" aria-label="Grafik median waktu eksekusi (ms, skala log) terhadap jumlah order n">` +
    `<rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" rx="4" fill="#faf8f4"/>` +
    `<text x="${padL}" y="12" font-size="10.5" font-weight="600" fill="#57534e">median ms (skala log10)</text>` +
    grid +
    `<line x1="${padL}" x2="${padL}" y1="${padT}" y2="${baseY}" stroke="#cbc3b5" stroke-width="1"/>` +
    `<line x1="${padL}" x2="${W - padR}" y1="${baseY}" y2="${baseY}" stroke="#1c1917" stroke-width="1.5"/>` +
    xTicks +
    `<text x="${padL + plotW / 2}" y="${H - 8}" text-anchor="middle" font-size="11" font-weight="700" fill="#1c1917">jumlah order n</text>` +
    series +
    `</svg>`;

  return (
    `<figure class="scale-chart">` +
    `<figcaption class="scale-cap"><b>Uji skalabilitas</b> &middot; ${report.seedIds.length} seed &middot; median ${report.repeats} putaran per seed &middot; shift ${report.shift} menit</figcaption>` +
    `<div class="scale-legend">${legend}</div>` +
    svg +
    `<p class="fine">Sumbu y memakai skala log10 agar pertumbuhan eksponensial DP (2<sup>n</sup>) terlihat lurus. ` +
    `Brute Force hanya dihitung sampai n = 9 agar browser tidak macet.</p>` +
    `</figure>`
  );
}

/** Tabel angka skalabilitas. */
export function renderScalingTable(report) {
  const rows = report.rows || [];
  const body = rows
    .map((r) => {
      const match =
        r.bfMatchesDp == null
          ? '<span class="muted">&ndash;</span>'
          : r.bfMatchesDp
            ? '<span class="badge-ok">ya</span>'
            : '<b class="badge-over">TIDAK</b>';
      return (
        `<tr data-n="${r.n}"><th scope="row">${r.n}</th>` +
        `<td class="num">${fmtMs(r.dp.medianMs)}</td>` +
        `<td class="num">${fmtMs(r.greedyFeasible.medianMs)}</td>` +
        `<td class="num">${r.bruteForce ? fmtMs(r.bruteForce.medianMs) : '<span class="muted">tidak dihitung (n &gt; 9)</span>'}</td>` +
        `<td>${match}</td></tr>`
      );
    })
    .join('');
  return (
    `<div class="exp-wrap"><table class="exp-table scale-table" aria-label="Tabel uji skalabilitas">` +
    `<thead><tr><th scope="col">n</th><th scope="col" class="num">DP Bitmask</th><th scope="col" class="num">Greedy Feasible</th>` +
    `<th scope="col" class="num">Brute Force</th><th scope="col">DP = BF?</th></tr></thead>` +
    `<tbody>${body}</tbody></table></div>`
  );
}

export { fmtMs };
