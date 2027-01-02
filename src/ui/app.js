// Kontroler UI: state permainan, popup order, HUD waktu, animasi chibi, kesimpulan.
import {
  makeOrders,
  buildTable,
  route,
  maskOf,
  solveDP,
  grade,
  serviceTime,
  sumValue,
  conclude,
  breakdown,
  HUB,
  runExperiment,
  experimentCSV,
  EXPERIMENT_SEEDS,
  runScaling,
  scalingCSV,
  buildDuel,
  DUEL_OPPONENTS,
  DUEL_DEFAULT,
  normalizeOpponent,
} from '../core/index.js?v=5';
import { rupiah } from './format.js?v=5';
import { renderOffer } from './offer-view.js?v=5';
import { renderConclusion, duelRowHtml } from './conclusion-view.js?v=5';
import {
  renderExperimentSummary,
  renderExperimentTable,
  experimentCaption,
} from './experiment-view.js?v=5';
import { renderScalingChart, renderScalingTable } from './scaling-view.js?v=5';
import { dpSteps, renderDpOrders, renderDpControls, renderDpStep, renderDpTable, DP_DEMO_COUNT } from './dp-view.js?v=5';
import { loadHistory, addHistoryEntry, clearHistory, renderHistory, seedLink } from './history.js?v=5';
import { drawMap, moveCourier, placeCourier, spawnFloat, spawnSmoke, spawnSpark, markDelivered, mapPoint } from './map-view.js?v=5';
import { beep, setMuted, isMuted } from './sound.js?v=5';
import { DUR } from '../anim/motion.js?v=5';
import { handoffScene } from '../anim/scene.js?v=5';
import { launchConfetti } from '../anim/confetti.js?v=5';

const $ = (id) => document.getElementById(id);
const els = {
  wrap: document.querySelector('.app'),
  time: $('time'),
  money: $('money'),
  fill: $('fill'),
  bar: $('bar'),
  map: $('map'),
  scene: $('scene'),
  confetti: $('confetti'),
  msg: $('msg'),
  W: $('W'),
  start: $('start'),
  spd: $('spd'),
  skip: $('skip'),
  snd: $('snd'),
  pop: $('pop'),
  card: $('card'),
  cardSlot: $('cardSlot'),
  seedInfo: $('seedInfo'),
  tabSim: $('tabSim'),
  tabExp: $('tabExp'),
  tabDp: $('tabDp'),
  panelSim: $('panelSim'),
  panelExp: $('panelExp'),
  panelDp: $('panelDp'),
  expW: $('expW'),
  expRun: $('expRun'),
  expCsv: $('expCsv'),
  expStatus: $('expStatus'),
  expSummary: $('expSummary'),
  expTable: $('expTable'),
  histClear: $('histClear'),
  history: $('history'),
  scaleRun: $('scaleRun'),
  scaleCsv: $('scaleCsv'),
  scaleStatus: $('scaleStatus'),
  scaleChart: $('scaleChart'),
  scaleTable: $('scaleTable'),
  dpOrders: $('dpOrders'),
  dpControls: $('dpControls'),
  dpStep: $('dpStep'),
  dpTable: $('dpTable'),
};

const fixedParam = (() => {
  const raw = new URLSearchParams(location.search).get('seed');
  if (raw == null || raw === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.abs(Math.floor(n)) : null;
})();

function randomSeed() {
  return 1 + Math.floor(Math.random() * 999998);
}

function prefersReduced() {
  return (
    typeof globalThis.matchMedia === 'function' &&
    globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

// State permainan
let orders = [];
let got = [];
let skipped = new Set();
let table = null;
let idx = 0;
let W = 45;
let speed = 1;
let currentSeed = 0;
let pendingSeed = null; // seed yang ditampilkan; dipakai saat "Mulai" berikutnya
let phase = 'idle'; // idle | offer | deliver | dual | conclusion
let anim = null; // controller animasi aktif
let cleanupConfetti = null;
let historyRecorded = false; // cegah entri ganda saat kesimpulan dibuka ulang setelah adu animasi
let history = []; // riwayat skor dari localStorage
let scaleReport = null;
let scaling = false;
let dpView = null;
let dpIndex = 0;
let dpTimer = null;

/* ---------- HUD ---------- */

function hud(minutes, money) {
  const m = Math.max(0, Math.round(minutes));
  els.time.textContent = `Waktu ${m} / ${W} menit`;
  els.money.textContent = rupiah(money);
  const p = W > 0 ? Math.min(1, m / W) : 0;
  els.fill.style.width = Math.min(100, p * 100) + '%';
  els.fill.style.background = p < 0.6 ? '#2e8b57' : p < 0.85 ? '#e0a100' : '#d9431a';
  els.bar.setAttribute('aria-valuemax', String(W));
  els.bar.setAttribute('aria-valuenow', String(m));
}

/* ---------- Panggung: peta <-> adegan dekat ---------- */

function showMap() {
  els.scene.setAttribute('hidden', '');
  els.scene.setAttribute('class', 'scene');
  els.scene.innerHTML = '';
  els.map.removeAttribute('hidden');
}

function showScene(a) {
  els.map.setAttribute('hidden', '');
  els.scene.removeAttribute('hidden');
  els.scene.setAttribute('class', 'scene');
  els.scene.innerHTML = handoffScene(a);
}

/* ---------- Animasi: kontrol & tween ---------- */

/**
 * Controller animasi. Mendukung 1x/2x (speed global), lewati (auto), batal (ulang).
 */
function createController() {
  const c = {
    cancelled: false,
    auto: false,
    reduce: prefersReduced(),
    rafs: new Set(),
    pending: new Set(),
    onFinish: null,
    /**
     * Selesai normal / "Lewati animasi": hentikan semua tween lalu panggil callback akhir
     * (kesimpulan) tepat sekali. Lewati = langsung ke kesimpulan, tanpa adegan.
     */
    finish() {
      if (c.cancelled) return;
      c.cancelled = true;
      for (const id of c.rafs) cancelAnimationFrame(id);
      c.rafs.clear();
      for (const r of c.pending) r();
      c.pending.clear();
      if (anim === c) anim = null;
      const cb = c.onFinish;
      c.onFinish = null;
      if (typeof cb === 'function') cb();
    },
    skip() {
      c.auto = true;
      c.finish();
    },
    cancel() {
      c.cancelled = true;
      c.onFinish = null;
      for (const id of c.rafs) cancelAnimationFrame(id);
      c.rafs.clear();
      for (const r of c.pending) r();
      c.pending.clear();
    },
  };
  return c;
}

/**
 * Tween berbasis rAF. Durasi melambat/memburu mengikuti kecepatan global (1x/2x).
 * reduceMotion atau auto (lewati) -> langsung nilai akhir.
 */
function tween(c, ms, onFrame) {
  return new Promise((resolve) => {
    if (c.cancelled) return resolve();
    if (c.auto || c.reduce || ms <= 0) {
      if (onFrame) onFrame(1);
      return resolve();
    }
    let acc = 0;
    let last = performance.now();
    let id = 0;
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      c.pending.delete(finish);
      resolve();
    };
    c.pending.add(finish);
    const step = (now) => {
      c.rafs.delete(id);
      if (c.cancelled) return finish();
      if (c.auto) {
        if (onFrame) onFrame(1);
        return finish();
      }
      acc += Math.min(50, now - last) * speed;
      last = now;
      const p = Math.min(1, acc / ms);
      if (onFrame) onFrame(p);
      if (p >= 1) return finish();
      id = requestAnimationFrame(step);
      c.rafs.add(id);
    };
    id = requestAnimationFrame(step);
    c.rafs.add(id);
  });
}

/** Tunggu ms (dipercepat speed). Tetap menunggu saat reduced-motion agar adegan diam terbaca. */
function wait(c, ms) {
  return new Promise((resolve) => {
    if (c.cancelled || c.auto || ms <= 0) return resolve();
    let acc = 0;
    let last = performance.now();
    let id = 0;
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      c.pending.delete(finish);
      resolve();
    };
    c.pending.add(finish);
    const step = (now) => {
      c.rafs.delete(id);
      if (c.cancelled) return finish();
      if (c.auto) return finish();
      acc += Math.min(50, now - last) * speed;
      last = now;
      if (acc >= ms) return finish();
      id = requestAnimationFrame(step);
      c.rafs.add(id);
    };
    id = requestAnimationFrame(step);
    c.rafs.add(id);
  });
}

function stopAnim() {
  if (anim) {
    const a = anim;
    anim = null;
    a.cancel();
  }
  hideDuelLegend();
  if (cleanupConfetti) {
    try {
      cleanupConfetti();
    } catch {
      /* abaikan */
    }
    cleanupConfetti = null;
  }
  if (els.scene) {
    els.scene.setAttribute('hidden', '');
    els.scene.setAttribute('class', 'scene');
    els.scene.innerHTML = '';
  }
  if (els.map) els.map.removeAttribute('hidden');
}

function applySpeed() {
  // --spd dipakai CSS (serah 600ms, uang 1200ms, gelombang, bob) agar ikut 1x/2x.
  document.documentElement.style.setProperty('--spd', String(speed));
  els.spd.textContent = `Kecepatan ${speed}x`;
}

function startConfetti(c) {
  if (c.reduce || c.auto) return;
  if (cleanupConfetti) cleanupConfetti();
  cleanupConfetti = launchConfetti(els.confetti, { reducedMotion: false, speed });
}

/* ---------- Antar satu pemain (mode manual) ---------- */

async function runSingle(c, routeOrders) {
  const color = '#d9431a';
  drawMap(els.map, orders, [{ route: routeOrders, color }]);
  showMap();
  hud(0, 0);

  let prev = null;
  let money = 0; // target total ongkir
  let shownMoney = 0; // nilai yang sedang ditampilkan di HUD (animasi hitung naik berjalan di latar)
  let clock = 0; // menit yang sudah ditempuh
  let dir = 1;

  // Total ongkir dihitung naik di latar (DUR.money) tanpa menahan perjalanan berikutnya.
  const countMoney = (from, to) => {
    if (c.reduce) {
      shownMoney = to;
      hud(clock, shownMoney);
      return;
    }
    tween(c, DUR.money, (p) => {
      shownMoney = from + (to - from) * p;
      hud(clock, shownMoney);
    }).then(() => {
      if (c.cancelled) return;
      shownMoney = to;
      hud(clock, shownMoney);
    });
  };

  for (const a of routeOrders) {
    if (c.cancelled) return;
    const from = prev ? mapPoint(prev) : HUB;
    const to = mapPoint(a);
    const leg = serviceTime(prev, a);
    if (Math.abs(to.x - from.x) > 0.5) dir = to.x > from.x ? 1 : -1;

    // 1) Berangkat: motor memantul kecil + asap 3 bulatan (300 ms)
    els.msg.textContent = 'Mengantar paket...';
    placeCourier(els.map, 0, from.x, from.y, dir);
    if (!c.reduce && !c.auto) spawnSmoke(els.map, from.x, from.y);
    await tween(c, DUR.depart, (p) => {
      placeCourier(els.map, 0, from.x, from.y, dir);
      const motor = els.map.querySelector('#courier0 .motor');
      if (motor) motor.setAttribute('transform', `translate(0 ${(-Math.sin(p * Math.PI) * 2.4).toFixed(2)})`);
    });
    if (c.cancelled) return;
    const motor0 = els.map.querySelector('#courier0 .motor');
    if (motor0) motor0.setAttribute('transform', '');

    // 2) Jalan: ikuti rute dengan rAF, motor menghadap arah jalan
    const legStart = clock;
    await tween(c, leg * 200, (p) => {
      const x = from.x + (to.x - from.x) * p;
      const y = from.y + (to.y - from.y) * p;
      moveCourier(els.map, 0, x, y, dir);
      clock = legStart + leg * p;
      hud(clock, shownMoney);
    });
    if (c.cancelled) return;
    clock = legStart + leg;
    moveCourier(els.map, 0, to.x, to.y, dir);
    hud(clock, shownMoney);

    // 3) Sampai: adegan serah tampil otomatis (600 ms; 2x -> 300 ms; reduced-motion: diam, durasi sama).
    showScene(a);
    els.msg.textContent = `Sampai di rumah #${a.id}. ${a.f} diserahkan!`;
    beep(880);
    els.scene.classList.add('handoff');
    beep(523, 784);
    await wait(c, DUR.handoff);
    if (c.cancelled) return;

    // 4) Uang: +Rp melayang & total ongkir menghitung naik di latar, tidak menahan perjalanan berikutnya.
    const before = money;
    money += a.v;
    beep(660, 880, 1047);
    countMoney(before, money);

    // 5) Kembali ke peta: centang rumah terkirim, +Rp, kilau; langsung lanjut ke order berikutnya.
    showMap();
    markDelivered(els.map, a.id);
    if (!c.reduce && !c.auto) {
      spawnFloat(els.map, a, `+${rupiah(a.v)}`, color);
      spawnSpark(els.map, a, color);
    }
    prev = a;
  }

  if (c.cancelled) return;

  // 6) Selesai: konfeti ringan (1500 ms)
  shownMoney = money;
  hud(clock, money);
  startConfetti(c);
  await tween(c, DUR.confetti, () => {});
  if (c.cancelled) return;
  c.finish();
}

/* ---------- Adu animasi: pemain (oranye) vs DP (ungu) ---------- */

async function runDual(c, runs) {
  drawMap(els.map, orders, runs);
  showMap();
  hud(0, 0);

  const q = runs.map((r) => {
    let prev = null;
    let t = 0;
    let dir = 1;
    const stops = r.route.map((a) => {
      const from = prev ? mapPoint(prev) : HUB;
      const to = mapPoint(a);
      if (Math.abs(to.x - from.x) > 0.5) dir = to.x > from.x ? 1 : -1;
      const d = serviceTime(prev, a);
      const s = { prev, a, from, to, t0: t, d, dir };
      t += d;
      prev = a;
      return s;
    });
    return { ...r, stops, total: t, n: 0, money: 0 };
  });

  const max = Math.max(1, ...q.map((x) => x.total));
  const departing = !c.reduce && !c.auto;
  if (departing) {
    q.forEach((x, i) => {
      spawnSmoke(els.map, HUB.x, HUB.y);
      placeCourier(els.map, i, HUB.x, HUB.y, x.stops[0]?.dir ?? 1);
    });
  }

  await tween(c, max * 200, (p) => {
    const clock = max * p;
    const elapsedMs = max * 200 * p;
    const hop =
      departing && elapsedMs < DUR.depart
        ? Math.sin((elapsedMs / DUR.depart) * Math.PI) * 2.4
        : 0;

    q.forEach((x, i) => {
      while (x.n < x.stops.length && clock >= x.stops[x.n].t0 + x.stops[x.n].d) {
        const s = x.stops[x.n++];
        x.money += s.a.v;
        markDelivered(els.map, s.a.id);
        if (p < 1 && !c.auto && !c.reduce) {
          beep(660, 880, 1047);
          spawnFloat(els.map, s.a, `+${rupiah(s.a.v)}`, x.color);
        }
      }
      const s = x.stops[x.n];
      const lastS = x.stops[x.stops.length - 1];
      let px;
      let py;
      let d = 1;
      if (s) {
        const k = Math.max(0, Math.min(1, (clock - s.t0) / s.d));
        px = s.from.x + (s.to.x - s.from.x) * k;
        py = s.from.y + (s.to.y - s.from.y) * k;
        d = s.dir;
      } else if (lastS) {
        px = lastS.to.x;
        py = lastS.to.y;
        d = lastS.dir;
      } else {
        px = HUB.x;
        py = HUB.y;
      }
      moveCourier(els.map, i, px, py, d);
      const motor = els.map.querySelector(`#courier${i} .motor`);
      if (motor) motor.setAttribute('transform', hop ? `translate(0 ${(-hop).toFixed(2)})` : '');
    });

    // HUD selalu hasil pemain (q[0]); rute DP berjalan sendiri di peta.
    const main = q[0];
    hud(Math.min(main.total, clock), main.money);
  });
  if (c.cancelled) return;

  const main = q[0];
  hud(main.total, main.money);

  // Selesai: konfeti ringan (1500 ms)
  startConfetti(c);
  await tween(c, DUR.confetti, () => {});
  if (c.cancelled) return;
  c.finish();
}

/**
 * Animasi rute di peta. runs: [{ route: [order...], color }].
 * Mode manual (1 run): berhenti di tiap rumah; mode dual (2 run): balapan otomatis.
 */
function animate(runs, end) {
  stopAnim();
  const c = createController();
  c.onFinish = end;
  anim = c;
  if (runs.length === 1) runSingle(c, runs[0].route);
  else runDual(c, runs);
}

/* ---------- Popup order ---------- */

const desktopMQ = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(min-width: 900px)') : null;
const isDesktop = () => !!(desktopMQ && desktopMQ.matches);

function closePop() {
  els.pop.classList.remove('open');
  els.pop.hidden = true;
  els.card.className = 'card';
  if (els.card.parentElement === els.cardSlot) {
    els.card.innerHTML = '';
    els.pop.appendChild(els.card);
    els.cardSlot.hidden = true;
  }
  // lepas kunci latar belakang modal
  if (els.wrap) {
    els.wrap.removeAttribute('inert');
    els.wrap.removeAttribute('aria-hidden');
  }
}

function openPop() {
  // Kartu order di desktop: inline di panel kanan supaya peta tetap terlihat.
  // Kesimpulan & kartu order mobile: dialog overlay (mobile bottom sheet).
  const inlineOffer = phase === 'offer' && isDesktop();
  if (inlineOffer) {
    els.pop.classList.remove('open');
    els.pop.hidden = true;
    if (els.card.parentElement !== els.cardSlot) {
      els.cardSlot.innerHTML = '';
      els.cardSlot.appendChild(els.card);
    }
    els.cardSlot.hidden = false;
    els.card.setAttribute('aria-modal', 'false');
    if (els.wrap) {
      els.wrap.removeAttribute('inert');
      els.wrap.removeAttribute('aria-hidden');
    }
    if (!els.card.hasAttribute('tabindex')) els.card.setAttribute('tabindex', '-1');
    els.card.focus({ preventScroll: true });
    return;
  }
  if (els.card.parentElement !== els.pop) els.pop.appendChild(els.card);
  els.card.setAttribute('aria-modal', 'true');
  els.pop.hidden = false;
  els.pop.classList.add('open');
  // latar di belakang modal tidak bisa difokus/diklik (termasuk tab bar)
  if (els.wrap) {
    els.wrap.setAttribute('inert', '');
    els.wrap.setAttribute('aria-hidden', 'true');
  }
  if (!els.card.hasAttribute('tabindex')) els.card.setAttribute('tabindex', '-1');
  els.card.focus({ preventScroll: true });
}

if (desktopMQ && desktopMQ.addEventListener) {
  desktopMQ.addEventListener('change', () => {
    if (phase === 'offer' && els.card.innerHTML) openPop();
  });
}

// Jebakan fokus Tab di dalam dialog popup
els.pop.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab') return;
  const focusables = [...els.card.querySelectorAll('button:not(:disabled), [href], select:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])')].filter(
    (el) => el.offsetParent !== null || el.getClientRects().length > 0,
  );
  const active = document.activeElement;
  if (!focusables.length) {
    e.preventDefault();
    els.card.focus();
    return;
  }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey) {
    if (active === first || active === els.card || !els.card.contains(active)) {
      e.preventDefault();
      last.focus();
    }
  } else if (active === last || !els.card.contains(active)) {
    e.preventDefault();
    first.focus();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && phase === 'conclusion' && els.pop.classList.contains('open')) {
    $('close')?.click();
  }
});

/* ---------- Persiapan & reset ---------- */

function renderIdleIntro() {
  return (
    `<div class="intro-card">` +
    `<h2 class="intro-title">Cara kerja simulasi ini</h2>` +
    `<p class="intro-lead">Kamu berperan sebagai driver yang harus memilih kombinasi order paling menguntungkan dalam satu shift.</p>` +
    `<ol class="intro-steps">` +
    `<li class="intro-step"><span class="intro-step-num">1</span><span>Pilih lama shift (30 / 45 / 60 menit) lalu tekan Mulai terima order.</span></li>` +
    `<li class="intro-step"><span class="intro-step-num">2</span><span>Dari 10 tawaran, pilih order yang searah — rumah yang dekat hemat waktu tempuh.</span></li>` +
    `<li class="intro-step"><span class="intro-step-num">3</span><span>Setelah diantar, hasilmu diadu dengan algoritma optimal DP Bitmask.</span></li>` +
    `</ol>` +
    `</div>`
  );
}

function prepare(seed, message = null) {
  stopAnim();
  closePop();
  currentSeed = seed;
  W = +els.W.value;
  speed = 1;
  applySpeed();
  orders = makeOrders(seed);
  table = buildTable(orders);
  pendingSeed = seed;
  got = [];
  skipped = new Set();
  idx = 0;
  phase = 'idle';
  els.seedInfo.textContent = `Seed ${seed}`;
  els.msg.textContent = message ?? `Siap mulai shift ${W} menit.`;
  els.start.disabled = false;
  els.start.textContent = 'Mulai terima order';
  historyRecorded = false;
  showMap();
  drawMap(els.map, orders, []);
  els.cardSlot.innerHTML = renderIdleIntro();
  els.cardSlot.hidden = false;
  hud(0, 0);
}

function startRound() {
  // seed dari URL/layar dipakai sekali; "Main lagi" (pendingSeed null) mengacak seed baru
  const seed = pendingSeed ?? randomSeed();
  pendingSeed = null;
  prepare(seed, '');
  pendingSeed = null;
  phase = 'offer';
  els.start.disabled = true;
  beep(523, 784);
  popup();
}

function popup() {
  if (idx >= orders.length) {
    deliver();
    return;
  }
  phase = 'offer';
  const a = orders[idx];
  const i = table.o.indexOf(a);
  const curMask = maskOf(table, got);
  const nextMask = curMask | (1 << i);
  const now = curMask ? table.best[curMask] : 0;
  const next = table.best[nextMask];
  const over = next > W;
  const g = grade(a);
  const curRoute = curMask ? route(table, curMask) : [];
  const candRoute = route(table, nextMask);

  drawMap(els.map, orders, [], {
    activeId: a.id,
    activeOrder: a,
    takenRoute: curRoute,
    skippedIds: skipped,
    previewRoute: candRoute,
    over,
  });

  els.card.className = 'card';
  els.card.innerHTML = renderOffer({
    order: a,
    index: idx,
    total: orders.length,
    grade: g.grade,
    color: g.color,
    nowMinutes: now,
    nextMinutes: next,
    limit: W,
    gotCount: got.length,
  });
  openPop();
  // ulang animasi naik dari bawah tiap kartu baru (350 ms)
  els.card.style.animation = 'none';
  void els.card.offsetWidth;
  els.card.style.animation = '';

  $('yes').onclick = () => {
    got.push(a);
    beep(660, 880);
    hud(next, sumValue(got));
    idx++;
    popup();
  };
  $('no').onclick = () => {
    skipped.add(a.id);
    beep(330);
    idx++;
    popup();
  };
  $('go').onclick = deliver;

  const focusTarget = over || got.length === 0 ? $('no') : $('yes');
  if (focusTarget) focusTarget.focus({ preventScroll: true });
}

// Geser kartu: kanan = Ambil, kiri = Lewati
let swipeX = null;
let swipeMoved = false;
els.card.addEventListener('pointerdown', (e) => {
  if (phase !== 'offer') return;
  if (e.target.closest('button')) return;
  swipeX = e.clientX;
  swipeMoved = false;
  els.card.classList.remove('swipe-reset');
  try {
    els.card.setPointerCapture(e.pointerId);
  } catch {
    /* capture opsional */
  }
});
els.card.addEventListener('pointermove', (e) => {
  if (swipeX == null || phase !== 'offer') return;
  const dx = e.clientX - swipeX;
  if (Math.abs(dx) < 8) return;
  swipeMoved = true;
  els.card.classList.toggle('swipe-right', dx > 60);
  els.card.classList.toggle('swipe-left', dx < -60);
  els.card.style.transform = `translateX(${Math.max(-90, Math.min(90, dx * 0.6))}px)`;
});
function endSwipe(e) {
  if (swipeX == null) return;
  const dx = e.clientX - swipeX;
  swipeX = null;
  els.card.style.transform = '';
  els.card.classList.remove('swipe-right', 'swipe-left');
  if (phase !== 'offer') return;
  if (dx > 60) {
    const b = $('yes');
    if (b && !b.disabled) {
      els.card.classList.add('swipe-reset');
      b.click();
    }
  } else if (dx < -60) {
    const b = $('no');
    if (b) {
      els.card.classList.add('swipe-reset');
      b.click();
    }
  } else if (swipeMoved) {
    els.card.classList.add('swipe-reset');
    setTimeout(() => els.card.classList.remove('swipe-reset'), 200);
  }
}
els.card.addEventListener('pointerup', endSwipe);
els.card.addEventListener('pointercancel', endSwipe);

/* ---------- Antar paket ---------- */

function deliver() {
  closePop();
  els.cardSlot.innerHTML = '';
  els.cardSlot.hidden = true;
  if (!got.length) {
    phase = 'idle';
    els.msg.textContent = 'Semua order dilewati. Coba lagi.';
    els.start.disabled = false;
    drawMap(els.map, orders, []);
    els.cardSlot.innerHTML = renderIdleIntro();
    els.cardSlot.hidden = false;
    beep(300);
    return;
  }
  const mineMask = maskOf(table, got);
  const mineRoute = route(table, mineMask);
  phase = 'deliver';
  els.msg.textContent = 'Mengantar paket...';
  beep(300, 450, 600);
  animate([{ route: mineRoute, color: '#d9431a' }], () => showConclusion());
}

function showConclusion() {
  stopAnim();
  phase = 'conclusion';
  const c = conclude(table, W, got);
  const mineB = breakdown(table, c.mine.route);
  const bestB = breakdown(table, c.best.route);
  if (!historyRecorded) {
    historyRecorded = true;
    history = addHistoryEntry({
      seed: currentSeed,
      shift: W,
      score: c.score,
      mineValue: c.mine.value,
      bestValue: c.best.value,
    });
    els.history.innerHTML = renderHistory(history);
  }
  // Pilihan lawan Adu animasi: Greedy, Greedy Feasible, Knapsack, DP (default DP).
  // Semua memakai tabel (seed, order, shift) yang sama; skor & riwayat tetap dari DP.
  const duelMine = buildDuel(table, W, got, DUEL_DEFAULT).mine;
  const duelOpponents = DUEL_OPPONENTS.map((o) => buildDuel(table, W, got, o.id).opponent);
  let selectedOpponent = DUEL_DEFAULT;
  const duelData = { selected: selectedOpponent, mine: duelMine, opponents: duelOpponents };

  els.card.className = 'card conc';
  els.card.innerHTML = renderConclusion(c, mineB, bestB, duelData);

  const bindDuelPicker = () => {
    const rowsEl = $('duelCouriers');
    const opts = [...els.card.querySelectorAll('.duel-opt')];
    for (const btn of opts) {
      btn.onclick = () => {
        selectedOpponent = normalizeOpponent(btn.dataset.opp);
        const chosen = duelOpponents.find((o) => o.id === selectedOpponent) || duelOpponents[duelOpponents.length - 1];
        for (const b of opts) {
          const on = b.dataset.opp === selectedOpponent;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', String(on));
        }
        if (rowsEl) rowsEl.innerHTML = duelRowHtml(duelMine, W) + duelRowHtml(chosen, W);
      };
    }
  };
  bindDuelPicker();
  // Jika pemain sedang di tab Eksperimen, jangan munculkan popup di atas tab; tampilkan saat kembali ke Simulasi.
  // Desktop: pastikan kartu berada di dalam #pop (dialog lebar dua kolom), bukan slot inline.
  if (!els.panelSim.hidden) {
    if (els.card.parentElement !== els.pop) els.pop.appendChild(els.card);
    if (!els.pop.classList.contains('open')) openPop();
  }
  els.start.disabled = false;
  els.start.textContent = 'Main lagi';
  els.msg.textContent =
    c.gap > 0 ? 'Masih ada rute yang lebih untung. Lihat rinciannya.' : 'Pilihanmu sudah optimal!';
  $('dual').onclick = () => startDual(c, selectedOpponent);
  $('retrySame').onclick = () => {
    closePop();
    pendingSeed = currentSeed;
    startRound();
  };
  $('copySeed').onclick = () => copySeedLink();
  $('close').onclick = () => {
    closePop();
    phase = 'idle';
    els.msg.textContent = 'Tekan "Main lagi" untuk mencoba seed baru.';
    els.cardSlot.innerHTML = renderIdleIntro();
    els.cardSlot.hidden = false;
  };
}

/** Salin link ?seed=N; fallback ke textarea + execCommand bila Clipboard API tidak tersedia. */
async function copySeedLink() {
  const link = seedLink(currentSeed, location);
  let ok = false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(link);
      ok = true;
    }
  } catch {
    /* izin clipboard ditolak: coba fallback */
  }
  if (!ok) {
    try {
      const ta = document.createElement('textarea');
      ta.value = link;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ok = document.execCommand('copy');
      ta.remove();
    } catch {
      ok = false;
    }
  }
  const note = $('copyNote');
  if (note) note.textContent = ok ? `Link disalin: ${link}` : `Salin manual: ${link}`;
  els.msg.textContent = ok ? `Link seed ${currentSeed} disalin.` : `Link seed: ${link}`;
}

/** Hapus legenda kurir di atas peta (saat dual selesai / batal). */
function hideDuelLegend() {
  const el = document.getElementById('duelLegend');
  if (el) el.remove();
}

/** Legenda selama Adu animasi: nama, warna, ongkir, waktu tiap kurir; tandai lewat batas. */
function showDuelLegend(duel) {
  hideDuelLegend();
  const stage = els.map.parentElement || els.map.closest('.stage');
  if (!stage) return;
  const div = document.createElement('div');
  div.id = 'duelLegend';
  div.className = 'duel-legend';
  div.setAttribute('role', 'status');
  div.innerHTML = duelRowHtml(duel.mine, W) + duelRowHtml(duel.opponent, W);
  stage.appendChild(div);
}

function startDual(c, opponentId = DUEL_DEFAULT) {
  closePop();
  els.cardSlot.innerHTML = '';
  els.cardSlot.hidden = true;
  phase = 'dual';
  els.start.disabled = true;
  // Lawan dipilih dari solver yang sudah ada pada tabel (seed, order, shift) yang sama.
  const duel = buildDuel(table, W, got, opponentId);
  els.msg.textContent = `Oranye: kamu. ${duel.opponent.label}: lawanmu.`;
  beep(300, 450, 600);
  animate(
    [
      { route: duel.mine.route, color: duel.mine.color },
      { route: duel.opponent.route, color: duel.opponent.color },
    ],
    () => showConclusion(),
  );
  showDuelLegend(duel);
}

/* ---------- Tombol global ---------- */

els.start.onclick = startRound;

els.W.onchange = () => {
  prepare(currentSeed, `Siap mulai shift ${+els.W.value} menit.`);
};

els.spd.onclick = () => {
  speed = speed === 1 ? 2 : 1;
  applySpeed();
};

els.skip.onclick = () => {
  if (anim) anim.skip();
};

els.snd.onclick = () => {
  setMuted(!isMuted());
  els.snd.textContent = 'Suara: ' + (isMuted() ? 'tidak' : 'ya');
};

// Klik latar popup: saat kesimpulan = tutup; saat order = kembalikan fokus ke dialog (modal tetap terkunci)
els.pop.addEventListener('click', (e) => {
  if (e.target !== els.pop) return;
  if (phase === 'conclusion') {
    $('close')?.click();
    return;
  }
  if (phase === 'offer') {
    const target = els.card.querySelector('#yes:not(:disabled), #no, #go:not(:disabled)');
    if (target) target.focus({ preventScroll: true });
    else els.card.focus({ preventScroll: true });
  }
});

/* ---------- Tab: Simulasi / Eksperimen / DP ---------- */

let expReport = null;

function switchTab(name) {
  const target = name === 'exp' ? 'exp' : name === 'dp' ? 'dp' : 'sim';
  const showSim = target === 'sim';
  const showExp = target === 'exp';
  const showDp = target === 'dp';
  if (!showSim) {
    // Popup order yang terbuka adalah modal: tab bar terkunci sampai popup ditutup.
    if (els.pop.classList.contains('open')) {
      if (phase === 'conclusion') $('close')?.click();
      else return;
    }
  }
  if (!showSim && anim) anim.skip(); // animasi selesai di latar; kesimpulan ditunda sampai kembali ke Simulasi
  stopDpPlay();
  els.tabSim.setAttribute('aria-selected', String(showSim));
  els.tabExp.setAttribute('aria-selected', String(showExp));
  els.tabDp.setAttribute('aria-selected', String(showDp));
  els.tabSim.classList.toggle('active', showSim);
  els.tabExp.classList.toggle('active', showExp);
  els.tabDp.classList.toggle('active', showDp);
  els.tabSim.tabIndex = showSim ? 0 : -1;
  els.tabExp.tabIndex = showExp ? 0 : -1;
  els.tabDp.tabIndex = showDp ? 0 : -1;
  els.panelSim.hidden = !showSim;
  els.panelExp.hidden = !showExp;
  els.panelDp.hidden = !showDp;
  // buka kesimpulan yang tertunda (mis. animasi selesai saat di tab Eksperimen)
  if (showSim && phase === 'conclusion' && !els.pop.classList.contains('open')) {
    if (els.card.parentElement !== els.pop) els.pop.appendChild(els.card);
    openPop();
  }
  if (showExp && !expReport) runExp();
  if (showDp) renderDp();
}

function runExp() {
  if (els.expRun.disabled) return;
  els.expRun.disabled = true;
  els.expStatus.textContent = `Menghitung ${EXPERIMENT_SEEDS} seed...`;
  // beri browser satu frame untuk melukis status sebelum pengukuran waktu nyata
  requestAnimationFrame(() => {
    const t0 = performance.now();
    const report = runExperiment({ seedStart: 1, seedCount: EXPERIMENT_SEEDS, shift: +els.expW.value });
    const totalMs = performance.now() - t0;
    expReport = report;
    els.expSummary.innerHTML = renderExperimentSummary(report) + experimentCaption();
    els.expTable.innerHTML = renderExperimentTable(report);
    els.expCsv.disabled = false;
    els.expStatus.textContent = `Selesai: ${report.seedCount} seed, shift ${report.shift} menit, total ${totalMs.toFixed(1)} ms.`;
    els.expRun.disabled = false;
  });
}

function downloadExpCSV() {
  if (!expReport) return;
  const csv = experimentCSV(expReport);
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `eksperimen-${expReport.seedCount}seed-${expReport.shift}menit.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  els.expStatus.textContent = `CSV diekspor: ${expReport.seedCount} baris data + header.`;
}

/* ---------- Uji skalabilitas (dengan jeda antar ukuran) ---------- */

const SCALE_SIZES = [6, 8, 10, 12, 14, 16];
const SCALE_SEEDS = 3;
const SCALE_REPEATS = 3;

function runScalingUI() {
  if (scaling) return;
  scaling = true;
  scaleReport = null;
  els.scaleRun.disabled = true;
  els.scaleCsv.disabled = true;
  els.scaleChart.innerHTML = '';
  els.scaleTable.innerHTML = '';
  const shift = +els.expW.value;
  const rows = [];
  let seedIds = [];
  let repeats = SCALE_REPEATS;

  (async () => {
    for (let i = 0; i < SCALE_SIZES.length; i++) {
      const n = SCALE_SIZES[i];
      els.scaleStatus.textContent = `Menghitung n=${n} (${i + 1}/${SCALE_SIZES.length})...`;
      // beri browser jeda untuk melukis indikator progres sebelum blok sinkron
      await new Promise((r) => setTimeout(r, 20));
      const part = runScaling({ sizes: [n], seeds: SCALE_SEEDS, shift, repeats: SCALE_REPEATS });
      seedIds = part.seedIds;
      repeats = part.repeats;
      rows.push(part.rows[0]);
      scaleReport = { seedIds, shift, repeats, sizes: rows.map((r) => r.n), rows: rows.slice() };
      els.scaleChart.innerHTML = renderScalingChart(scaleReport);
      els.scaleTable.innerHTML = renderScalingTable(scaleReport);
      await new Promise((r) => setTimeout(r, 0));
    }
    els.scaleCsv.disabled = false;
    els.scaleRun.disabled = false;
    scaling = false;
    els.scaleStatus.textContent = `Selesai: ${rows.length} ukuran n, ${seedIds.length} seed, shift ${shift} menit.`;
  })().catch((err) => {
    scaling = false;
    els.scaleRun.disabled = false;
    els.scaleStatus.textContent = 'Gagal: ' + (err && err.message ? err.message : String(err));
  });
}

function downloadScaleCSV() {
  if (!scaleReport) return;
  const csv = scalingCSV(scaleReport);
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `skalabilitas-${scaleReport.seedIds.length}seed-shift${scaleReport.shift}menit.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  els.scaleStatus.textContent = `CSV skalabilitas diekspor: ${scaleReport.rows.length} baris data + header.`;
}

/* ---------- Visualisasi DP (4 order contoh) ---------- */

function ensureDpView() {
  if (dpView) return dpView;
  const orders = makeOrders(7, DP_DEMO_COUNT);
  dpView = dpSteps(orders, 15);
  els.dpOrders.innerHTML = renderDpOrders(dpView);
  dpIndex = 0;
  return dpView;
}

function stopDpPlay() {
  if (dpTimer != null) {
    clearInterval(dpTimer);
    dpTimer = null;
  }
}

function renderDp() {
  const view = ensureDpView();
  const total = view.steps.length;
  if (dpIndex >= total) dpIndex = total - 1;
  els.dpControls.innerHTML = renderDpControls(dpIndex, total, dpTimer != null);
  els.dpStep.innerHTML = renderDpStep(view, dpIndex);
  els.dpTable.innerHTML = renderDpTable(view, dpIndex);
  $('dpPrev').onclick = () => {
    stopDpPlay();
    dpIndex = Math.max(0, dpIndex - 1);
    renderDp();
  };
  $('dpNext').onclick = () => {
    stopDpPlay();
    dpIndex = Math.min(total - 1, dpIndex + 1);
    renderDp();
  };
  $('dpPlay').onclick = () => {
    if (dpTimer != null) {
      stopDpPlay();
      renderDp();
      return;
    }
    if (dpIndex >= total - 1) dpIndex = 0;
    dpTimer = setInterval(() => {
      if (dpIndex >= total - 1) {
        stopDpPlay();
        renderDp();
        return;
      }
      dpIndex++;
      renderDp();
    }, 450);
    renderDp();
  };
}

/* ---------- Riwayat skor ---------- */

function refreshHistory() {
  els.history.innerHTML = renderHistory(history);
}

els.histClear.onclick = () => {
  history = clearHistory();
  refreshHistory();
};

els.tabSim.onclick = () => switchTab('sim');
els.tabExp.onclick = () => switchTab('exp');
els.tabDp.onclick = () => switchTab('dp');

const TAB_ORDER = [
  { id: 'sim', el: () => els.tabSim },
  { id: 'exp', el: () => els.tabExp },
  { id: 'dp', el: () => els.tabDp },
];
TAB_ORDER.forEach((t, i) => {
  t.el().addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const next = (i + (e.key === 'ArrowRight' ? 1 : TAB_ORDER.length - 1)) % TAB_ORDER.length;
    switchTab(TAB_ORDER[next].id);
    TAB_ORDER[next].el().focus();
  });
});

els.expRun.onclick = runExp;
els.expCsv.onclick = downloadExpCSV;
els.expW.onchange = () => {
  if (!els.panelExp.hidden) runExp();
};
els.scaleRun.onclick = runScalingUI;
els.scaleCsv.onclick = downloadScaleCSV;

/* ---------- Mulai ---------- */

history = loadHistory();
refreshHistory();
prepare(fixedParam ?? randomSeed());
