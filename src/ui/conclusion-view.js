// Render kesimpulan berwarna sebagai string HTML (murni, bisa diuji tanpa DOM).
// Warna mengikuti AGENTS.md: hasilmu oranye, terbaik ungu, selisih, saran hijau/merah.
import { rupiah, escapeHtml } from './format.js?v=4';
import { formatScore } from './history.js?v=4';

const C = {
  mine: '#d9431a',
  best: '#6b2fd6',
  green: '#2e8b57',
  red: '#c0262d',
  amber: '#b45309',
  blue: '#2563a8',
  none: '#777777',
};

function pt(color, title, body) {
  return `<div class="pt" style="border-color:${color}"><b class="t" style="color:${color}">${title}</b>${body}</div>`;
}

function orderLines(orders, color) {
  if (!orders.length) return `<span class="muted">Tidak ada</span>`;
  return `<ul>${orders
    .map(
      (a) =>
        `<li><b style="color:${color}">#${a.id} ${escapeHtml(a.f)}</b> <span class="muted">(${rupiah(a.v)})</span></li>`,
    )
    .join('')}</ul>`;
}

function takeInfoLines(infos, color) {
  if (!infos.length) return `<span class="muted">Tidak ada</span>`;
  return `<ul class="saran-list">${infos
    .map((t) => {
      const badgeCls = t.exceeds ? 'delta-badge over' : t.extraMinutes === 0 ? 'delta-badge zero' : 'delta-badge add';
      const badgeTxt = t.exceeds
        ? `lewat batas ${t.limit} mnt`
        : t.extraMinutes > 0
          ? `+${t.extraMinutes} mnt`
          : t.extraMinutes < 0
            ? `${t.extraMinutes} mnt`
            : '0 mnt';
      const dTime =
        t.extraMinutes > 0
          ? `+${t.extraMinutes} menit (dari ${t.minutesBefore} menjadi ${t.minutesAfter} menit)`
          : t.extraMinutes < 0
            ? `${t.extraMinutes} menit (dari ${t.minutesBefore} menjadi ${t.minutesAfter} menit)`
            : `tanpa tambahan waktu (tetap ${t.minutesAfter} menit)`;
      return (
        `<li class="saran-item">` +
        `<div class="saran-head">` +
        `<span class="saran-name"><b style="color:${color}">#${t.id} ${escapeHtml(t.food)}</b> <span class="muted">(${rupiah(t.value)})</span></span>` +
        `<span class="${badgeCls}">${badgeTxt}</span>` +
        `</div>` +
        `<div class="saran-detail">` +
        `total waktu bila ditambah: <b>${t.minutesAfter} menit</b> <span class="muted">${dTime}</span>` +
        (t.exceeds
          ? ` <b class="saran-warn">melewati batas ${t.limit} menit &mdash; perlu menukar dengan order lain</b>`
          : '') +
        `</div>` +
        `</li>`
      );
    })
    .join('')}</ul>`;
}

function skipInfoLines(infos, color) {
  if (!infos.length) return `<span class="muted">Tidak ada</span>`;
  return `<ul class="saran-list">${infos
    .map(
      (t) =>
        `<li class="saran-item">` +
        `<div class="saran-head">` +
        `<span class="saran-name"><b style="color:${color}">#${t.id} ${escapeHtml(t.food)}</b> <span class="muted">(${rupiah(t.value)})</span></span>` +
        `<span class="delta-badge save">hemat ${t.savedMinutes} mnt</span>` +
        `</div>` +
        `<div class="saran-detail">` +
        `waktu yang dihemat bila dilepas: <b>${t.savedMinutes} menit</b> ` +
        `<span class="muted">(dari ${t.minutesBefore} menjadi ${t.minutesAfter} menit)</span>` +
        `</div>` +
        `</li>`,
    )
    .join('')}</ul>`;
}

function calcBlock(name, color, b) {
  const valueText = b.valueAddends.length
    ? `${b.valueAddends.map((v) => rupiah(v)).join(' + ')} = <b>${rupiah(b.valueTotal)}</b>`
    : '0 = <b>Rp0</b>';
  const timeText = b.timeAddends.length
    ? `${b.timeAddends.join(' + ')} = <b>${b.timeTotal} menit</b>`
    : '0 = <b>0 menit</b>';
  const routeText = b.routeText
    .split(' \u2192 ')
    .map((s) => escapeHtml(s))
    .join(' \u2192 ');
  return (
    `<h3 style="color:${color}">${name}</h3>` +
    pt(
      color,
      'Rute',
      `<table class="calc-table"><tr><td>Urutan</td><td>${routeText}</td></tr>` +
        `<tr><td>Uang</td><td>${valueText}</td></tr>` +
        `<tr><td>Waktu</td><td>${timeText}</td></tr></table>`,
    )
  );
}

/**
 * conclusion: hasil conclude(table, W, got)
 * mineBreak / bestBreak: hasil breakdown(table, conclusion.mine.route / .best.route)
 */
export function renderConclusion(conclusion, mineBreak, bestBreak) {
  const { mine, best, gap, shouldTake, shouldSkip, W, extraProfitForExtraTime } = conclusion;
  const score = Number.isFinite(conclusion.score)
    ? conclusion.score
    : best.value > 0
      ? (mine.value / best.value) * 100
      : mine.value === 0
        ? 100
        : 0;
  const takeInfo = conclusion.shouldTakeInfo;
  const skipInfo = conclusion.shouldSkipInfo;
  const time = (o) => `${o.count} order, ${o.minutes} menit`;
  const left = [];
  const right = [];

  left.push(
    pt(
      C.mine,
      `Hasilmu: ${time(mine)}`,
      `<span class="big">${rupiah(mine.value)}</span>`,
    ),
  );

  left.push(
    pt(
      C.blue,
      'Skor',
      `<span class="big" style="color:${C.blue}">${formatScore(score)}</span>` +
        `<span class="desc">${
          best.value > 0
            ? `dari pendapatan terbaik (${rupiah(mine.value)} / ${rupiah(best.value)}).`
            : 'Tidak ada order yang bisa diambil pada shift ini.'
        }</span>`,
    ),
  );

  right.push(
    pt(
      C.best,
      `Terbaik (DP): ${time(best)}`,
      `<span class="big">${rupiah(best.value)}</span>` +
        `<span class="desc">Dalam batas waktu yang sama (${W} menit).</span>`,
    ),
  );

  right.push(
    pt(
      gap > 0 ? C.amber : C.green,
      'Selisih',
      `<span class="big" style="color:${gap > 0 ? C.amber : C.green}">${rupiah(gap)}</span>` +
        (gap > 0
          ? `<span class="desc">${
              extraProfitForExtraTime && extraProfitForExtraTime.extraMinutes > 0
                ? `Rute terbaik hanya butuh ${extraProfitForExtraTime.extraMinutes} menit lagi untuk mendapat ${rupiah(gap)} lebih banyak.`
                : extraProfitForExtraTime && extraProfitForExtraTime.extraMinutes < 0
                  ? `Rute terbaik justru ${Math.abs(extraProfitForExtraTime.extraMinutes)} menit lebih cepat dan tetap lebih untung.`
                  : `Rute terbaik mendapat ${rupiah(gap)} lebih banyak dalam waktu yang sama.`
            }</span>`
          : `<span class="desc">Pendapatanmu sudah maksimal untuk shift ini.</span>`),
    ),
  );

  if (gap > 0) {
    if (shouldTake.length) {
      right.push(
        pt(
          C.green,
          'Seharusnya diambil',
          Array.isArray(takeInfo) ? takeInfoLines(takeInfo, C.green) : orderLines(shouldTake, C.green),
        ),
      );
    }
    if (shouldSkip.length) {
      left.push(
        pt(
          C.red,
          'Sebaiknya dilewati',
          Array.isArray(skipInfo) ? skipInfoLines(skipInfo, C.red) : orderLines(shouldSkip, C.red),
        ),
      );
    }
  }

  left.push(calcBlock('Hitungan rutemu', C.mine, mineBreak));
  right.push(calcBlock('Hitungan rute terbaik', C.best, bestBreak));

  const pct = Math.max(0, Math.min(100, Number.isFinite(score) ? score : 0));
  const gaugeColor = gap === 0 ? C.green : pct >= 75 ? C.blue : C.amber;

  let html =
    `<h2 id="cardTitle" class="conc-title">${
      gap > 0 ? 'Masih bisa lebih untung!' : 'Hebat, sudah paling untung!'
    }</h2>` +
    `<p class="conc-sub">Bandingkan rute pilihanmu dengan rute optimal DP Bitmask pada seed &amp; shift yang sama.</p>`;
  html +=
    `<div class="conc-gauge" role="img" aria-label="Pencapaian ${formatScore(score)} dari hasil optimal DP">` +
    `<div class="conc-gauge-head">` +
    `<span><span class="muted">Hasilmu</span> <b style="color:${C.mine}">${rupiah(mine.value)}</b> <span class="muted">dari optimal DP</span> <b style="color:${C.best}">${rupiah(best.value)}</b></span>` +
    `<b class="conc-gauge-pct" style="color:${gaugeColor}">${formatScore(score)}</b>` +
    `</div>` +
    `<div class="score-bar-track"><div class="score-bar-fill" style="width:${pct.toFixed(1)}%;background:${gaugeColor}"></div></div>` +
    `</div>`;
  html += `<div class="conc-grid"><div class="conc-col conc-mine">${left.join('')}</div>`;
  html += `<div class="conc-col conc-best">${right.join('')}</div></div>`;

  if (gap === 0 && mine.minutes !== best.minutes) {
    html += `<p class="fine">Nilainya sama, tapi rute terbaik ${Math.abs(
      best.minutes - mine.minutes,
    )} menit lebih ${best.minutes < mine.minutes ? 'cepat' : 'lambat'}.</p>`;
  }

  html +=
    `<div class="row card-actions">` +
    `<button id="dual" type="button" class="primary">Adu animasi</button>` +
    `<button id="retrySame" type="button">Ulangi seed ini</button>` +
    `<button id="copySeed" type="button">Salin link seed</button>` +
    `<button id="close" type="button">Tutup</button>` +
    `</div><p id="copyNote" class="fine" aria-live="polite"></p>`;
  return html;
}
