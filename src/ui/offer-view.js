// Render popup order sebagai HTML murni.
import { rupiah, escapeHtml } from './format.js?v=4';

const GRADE_KEY =
  '<b>S</b> &ge; Rp2.000/menit &middot; <b>A</b> &ge; Rp1.500 &middot; <b>B</b> &ge; Rp1.100 &middot; <b>C</b> &lt; Rp1.100';

/**
 * info: { order, index, total, grade, color, nowMinutes, nextMinutes, limit, gotCount }
 */
export function renderOffer(info) {
  const { order, index, total, grade, color, nowMinutes, nextMinutes, limit, gotCount } = info;
  const over = nextMinutes > limit;
  const timeLine = gotCount ? `${nowMinutes} \u2192 ${nextMinutes}` : `${nextMinutes}`;
  const rate = order.minutes > 0 ? Math.round(order.v / order.minutes) : 0;
  const delta = gotCount ? nextMinutes - nowMinutes : nextMinutes;
  const saved = gotCount ? order.minutes - delta : 0;
  const deltaNote = gotCount
    ? !over && saved > 0
      ? `<div class="offer-delta saved">Hemat batching: hanya tambah <b>+${delta} menit</b> dari rute sekarang (vs ${order.minutes} menit dari resto).</div>`
      : !over
        ? `<div class="offer-delta">Tambahan waktu rute: <b>+${delta} menit</b> dari rute sekarang.</div>`
        : `<div class="offer-delta over">Tambah <b>+${delta} menit</b> &mdash; melewati batas shift ${limit} menit.</div>`
    : '';
  return (
    `<div class="card-top"><div>` +
    `<small>Orderan masuk ${index + 1} dari ${total}</small>` +
    `<h2 id="cardTitle">${escapeHtml(order.f)}</h2>` +
    `<p class="muted card-sub">Ke rumah #${order.id}</p>` +
    `</div><span class="grade" style="background:${color}" aria-label="Grade ${grade}">${grade}</span></div>` +
    `<div class="stats">` +
    `<div class="stat"><span>Ongkir</span><b>${rupiah(order.v)}</b></div>` +
    `<div class="stat"><span>Waktu dari resto</span><b>${order.minutes} menit</b></div>` +
    `<div class="stat"><span>Grade</span><b style="color:${color}">${grade}</b><small class="stat-sub">${rupiah(rate)}/menit</small></div>` +
    `<div class="stat wide${over ? ' over' : ''}"><span>Total waktu kalau diambil${over ? ' &mdash; tidak cukup' : ''}</span><b>${timeLine} menit / ${limit} menit</b></div>` +
    `</div>` +
    deltaNote +
    `<div class="grade-key">${GRADE_KEY}</div>` +
    (over
      ? `<p class="offer-warn" role="alert">Order ini tidak bisa diambil karena rutenya melewati batas ${limit} menit.</p>`
      : '') +
    `<div class="row"><button id="no" type="button">Lewati</button>` +
    `<button id="yes" type="button" class="primary"${over ? ' disabled' : ''}>Ambil</button></div>` +
    `<div class="row"><button id="go" type="button"${gotCount ? '' : ' disabled'}>Antar sekarang${gotCount ? ` (${gotCount} paket)` : ''}</button></div>` +
    `<p class="swipe-hint">Geser kartu ke kanan untuk Ambil, ke kiri untuk Lewati.</p>`
  );
}
