// Uji statika tata letak desktop/mobile (TODO_UI tahap 2-4) + struktur dialog & DP.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { makeOrders, buildTable, conclude, breakdown } from '../src/core/index.js';
import { dpSteps, renderDpTable, renderDpOrders, renderDpControls, renderDpStep } from '../src/ui/dp-view.js';
import { renderConclusion } from '../src/ui/conclusion-view.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const html = readFileSync(root + 'index.html', 'utf8');
const css = readFileSync(root + 'src/ui/styles.css', 'utf8');
const app = readFileSync(root + 'src/ui/app.js', 'utf8');

test('layout desktop: kontainer 1200px, grid peta + panel kanan 360px, breakpoint 900px', () => {
  assert.match(css, /\.app\s*\{[^}]*max-width:\s*1200px/);
  assert.match(css, /\.panel-sim\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)\s*360px/);
  assert.match(css, /@media\s*\(min-width:\s*900px\)/);
  assert.match(css, /@media\s*\(max-width:\s*899px\)/);
  // peta mengikuti tinggi layar
  assert.match(css, /height:\s*calc\(100vh\s*-\s*104px\)/);
  assert.match(css, /svg#map,\s*svg#scene\s*\{\s*width:\s*100%;\s*height:\s*100%/);
});

test('struktur HTML: peta & panel kanan, slot kartu order, DP kiri-kanan, tanpa tombol hand', () => {
  assert.match(html, /<div class="stage">[\s\S]*?<svg id="map"[\s\S]*?<svg id="scene"[\s\S]*?<\/div>\s*<aside class="side">/);
  assert.match(html, /<aside class="side">[\s\S]*?<div class="hud">[\s\S]*?<div id="cardSlot" class="card-slot"><\/div>/);
  assert.match(html, /<div class="dp-grid">[\s\S]*?<div class="dp-left">[\s\S]*?<div id="dpStep"[\s\S]*?<div class="dp-right">[\s\S]*?<div id="dpTable"><\/div>/);
  assert.doesNotMatch(html, /id="hand"/);
  assert.match(app, /matchMedia\('\(min-width: 900px\)'\)/);
  assert.match(app, /const inlineOffer = phase === 'offer' && isDesktop\(\)/);
  assert.match(app, /cardSlot\.appendChild\(els\.card\)/);
});

test('simetri: dropdown & tombol mulai 48px, tiga tombol kontrol sama lebar, radius konsisten', () => {
  assert.match(css, /\.field select\s*\{[^}]*height:\s*48px/);
  assert.match(css, /\.start-row > button\s*\{[^}]*height:\s*48px/);
  assert.match(css, /\.row\.controls\s*\{\s*display:\s*grid;\s*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /\.head\s*\{[^}]*grid-template-columns:\s*1fr auto 1fr/);
  assert.match(css, /--r:\s*12px/);
  assert.match(css, /--gap:\s*16px/);
  assert.match(css, /--gap-s:\s*8px/);
});

test('tab Eksperimen & DP: 4 kartu sejajar, tabel/grafik lebar penuh, DP dua kolom', () => {
  assert.match(css, /\.exp-cards\s*\{\s*display:\s*grid;\s*grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(css, /\.exp-table\s*\{[^}]*width:\s*100%/);
  assert.match(css, /\.scale-svg\s*\{[^}]*width:\s*100%/);
  assert.match(css, /\.dp-grid\s*\{\s*display:\s*grid;\s*grid-template-columns:\s*minmax\(0,\s*1fr\)\s*minmax\(0,\s*1fr\)/);
  assert.match(html, /id="dpTable"/);
  assert.match(app, /els\.dpTable\.innerHTML = renderDpTable\(view, dpIndex\)/);
  const view = dpSteps(makeOrders(7, 4), 15);
  const table = renderDpTable(view, 0);
  assert.equal((table.match(/<tbody>[\s\S]*?<\/tbody>/)[0].match(/<tr/g) || []).length, 15);
  assert.match(table, /Tabel DP T\[mask, i\]/);
  assert.match(table, /Penjelasan:/);
  assert.match(table, /dp-row-cur/);
  assert.match(table, /lewat batas/);
  assert.doesNotMatch(table, /undefined|NaN/);
  // urutan blok DP: langkah kiri lalu tabel kanan
  assert.ok(renderDpOrders(view).indexOf('Contoh 4 order') >= 0);
  assert.match(renderDpControls(0, view.steps.length, false), /id="dpPrev"/);
  assert.ok(renderDpStep(view, 0).includes('Inisialisasi'));
});

test('kesimpulan dua kolom: hasilmu (kiri) dan solusi DP (kanan)', () => {
  const t = buildTable(makeOrders(8));
  const c = conclude(t, 45, []);
  const out = renderConclusion(c, breakdown(t, c.mine.route), breakdown(t, c.best.route));
  assert.match(out, /<div class="conc-grid"><div class="conc-col conc-mine">/);
  const iMine = out.indexOf('conc-mine');
  const iBest = out.indexOf('conc-best');
  assert.ok(iMine >= 0 && iBest > iMine);
  const left = out.slice(iMine, iBest);
  const right = out.slice(iBest);
  assert.match(left, /Hasilmu: /);
  assert.match(left, /Hitungan rutemu/);
  assert.match(right, /Terbaik \(DP\): /);
  assert.match(right, /Hitungan rute terbaik/);
  assert.match(css, /\.conc-grid\s*\{\s*display:\s*grid;\s*grid-template-columns:\s*minmax\(0,\s*1fr\)\s*minmax\(0,\s*1fr\)/);
  assert.ok(css.indexOf('@media (min-width: 900px)') < css.indexOf('.conc-grid'));
});
