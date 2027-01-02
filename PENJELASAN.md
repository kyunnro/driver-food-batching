# Driver Food: Batching Orderan — Penjelasan Lengkap Project

Dokumen ini menjelaskan seluruh isi project: tujuan, cara menjalankan, arsitektur, model matematika, algoritma, alur UI, tata letak desktop/mobile, sistem animasi, eksperimen, uji skalabilitas, visualisasi DP, fitur game, dan pengujian. Acuan perilaku awal adalah `referensi/prototipe.html` (tidak diubah). Catatan hasil enhancement ada di `TEMUAN.md`; daftar perbaikan tampilan ada di `TODO_UI.md`.

---

## 1. Ringkasan

Simulasi game untuk tugas **Strategi Algoritma**. Pemain berperan sebagai driver pesan antar yang menerima 10 tawaran order satu per satu dalam satu shift (30/45/60 menit). Pemain memilih order mana yang diambil agar pendapatan (total ongkir) maksimal tanpa melewati batas waktu shift. Setelah itu sistem membandingkan pilihan pemain dengan solusi optimal **DP Bitmask**, menampilkan skor, rute terbaik, saran order yang seharusnya diambil/dilewati beserta dampak waktunya, lalu bisa mengadu animasi rute pemain vs rute DP. Riwayat skor per seed dan shift disimpan di `localStorage`.

Tab **Eksperimen** menjalankan 30 seed data acak dan membandingkan **Greedy Rasio**, **Greedy Feasible**, **Knapsack 0/1**, dan **DP Bitmask** — nilai ongkir, rata-rata nilai feasible, rata-rata selisih DP pada seed feasible, median waktu eksekusi (ms), penandaan solusi yang lewat batas, dan ekspor CSV. Tab **Eksperimen** juga memuat **Uji Skalabilitas** n = 6..16 dengan grafik SVG skala log dan ekspor CSV. Tab **DP** menampilkan visualisasi langkah algoritma DP Bitmask untuk 4 order contoh (langkah di kiri, tabel + penjelasan di kanan).

Teknologi: HTML + CSS + ES Modules murni, **tanpa build step**, tanpa dependensi runtime. Nama makanan, resto, dan orang fiktif.

---

## 2. Cara Menjalankan

```bash
python -m http.server
# buka http://localhost:8000
```

Test:

```bash
node --test
```

- `?seed=123` di URL mengunci seed permainan (dibaca sekali saat mulai); tombol "Salin link seed" di kesimpulan menyalin link bentuk ini.
- `package.json` hanya berisi `"type": "module"`, skrip `test` dan `serve`.

---

## 3. Struktur Folder

```
index.html                 Halaman tunggal: header (judul, tab, seed), panel Simulasi/Eksperimen/DP, dialog #pop
package.json               type: module, skrip test & serve
AGENTS.md                  Aturan project untuk agen
PROMPTS.md                 Catatan alur pengerjaan 4 fase
PENJELASAN.md              Dokumen ini
TEMUAN.md                  Temuan sebelum vs sesudah enhancement (untuk laporan)
TODO.md / TODO_UI.md       Daftar enhancement & perbaikan tampilan (semua tercentang)
driver-food-agent.zip      Arsip (tidak dipakai runtime)

referensi/prototipe.html   Prototipe acuan perilaku (jangan diubah)

baseline/                  CSV "sebelum" (17 kolom) & "sesudah" (21 kolom) shift 30/45/60 + skalabilitas
  eksperimen-sebelum-shift{30,45,60}.csv
  eksperimen-sesudah-shift{30,45,60}.csv
  skalabilitas-sesudah.csv

screenshots/               Screenshot verifikasi UI 1366x768, 1920x1080, dan 360px
  desktop-offer-1366x768.png, desktop-handoff-1366x768.png, desktop-conclusion-1366x768.png
  desktop-eksperimen-1366x768.png, desktop-dp-1366x768.png, desktop-offer-1920x1080.png
  mobile-simulasi-360.png, mobile-offer-360.png, mobile-conclusion-360.png
  mobile-dp-360.png, mobile-eksperimen-360.png

src/core/                  Logika murni tanpa DOM (bisa dites di Node)
  rng.js                   mulberry32 + shuffle Fisher-Yates
  model.js                 HUB, SPEED, HANDOFF, travel(), serviceTime(), grade(), sumValue()
  orders.js                Generator order deterministik per seed (default 10, maksimal 20)
  dp.js                    buildTable(), solveDP(), route(), maskOf(), evaluateMask(), dll.
  compare.js               knapsack01(), greedyRatio(), greedyFeasible(), compareAll()
  conclude.js              conclude(), sameSet(), breakdown() + info saran & skor
  experiment.js            runExperiment() (median + repeats), experimentCSV(), CSV_COLUMNS
  scaling.js               runScaling(), bruteForce(), scalingCSV(), SCALING_CSV_COLUMNS
  index.js                 Re-export semua modul core

src/ui/                    Tampilan & kontroler (DOM)
  app.js                   Kontroler utama: state, kartu order inline/modal, animasi otomatis, kesimpulan, tab, riwayat
  offer-view.js            HTML kartu tawaran order
  conclusion-view.js       HTML kesimpulan berwarna dua kolom + saran berwaktu + skor + tombol seed
  experiment-view.js       Ringkasan + tabel eksperimen (4 algoritma), formatMs, caption
  scaling-view.js          Grafik SVG log10 + tabel skalabilitas
  dp-view.js               Visualisasi langkah DP Bitmask + tabel DP + rekonstruksi rute
  history.js               Riwayat skor di localStorage (try/catch), render, link seed
  map-view.js              Peta SVG, gerak kurir, asap, +Rp, kilau, markDelivered() centang
  format.js                rupiah(), escapeHtml()
  sound.js                 beep() Web Audio, mute
  styles.css               Semua gaya: layout desktop/mobile, animasi CSS, reduced-motion

src/anim/                  Aset & animasi
  chibi.js                 Aset SVG chibi (driver, 2 penerima, motor, rumah, resto, paket)
  scene.js                 handoffScene() adegan serah paket
  motion.js                DUR (durasi animasi), PACKAGE_BOB_MS
  confetti.js              Konfeti deterministik

tests/                     node --test (109 tes, semua lulus)
  core.test.js             Model, DP vs brute force 200 seed, Knapsack, Greedy, kesimpulan
  anim.test.js             Durasi, aset, adegan, konfeti, CSS, antar otomatis & skip
  experiment.test.js       Runner eksperimen, median, CSV 21 kolom, render
  ui.test.js               Statika halaman, render offer/kesimpulan, format, escape HTML
  ui-layout.test.js        Statika layout desktop/mobile, kartu order inline, kesimpulan 2 kolom, tabel DP
  map-layout.test.js       Rumah + label + centang muat di dalam kotak blok peta (skala per tinggi blok)
  duel.test.js             Pilihan lawan adu animasi (Greedy/Greedy Feasible/Knapsack/DP), buildDuel, legenda & tanda lewat batas
  features.test.js         Greedy Feasible, avgGapFeasible, skalabilitas, DP view, saran, skor, riwayat

.opencode/                 Konfigurasi agen & skill animasi-chibi
```

---

## 4. Model Matematika (`src/core/model.js`)

- Resto (HUB) di `(50, 50)`. Titik order diambil dari 20 spot kisi `x ∈ {5,25,75,95}`, `y ∈ {8,30,52,74,94}`.
- `travel(a, b) = ceil(hypot(ax-bx, ay-by) × 0.15)` menit. `null`/`0` berarti resto.
- `serviceTime(from, to) = travel(from, to) + 2` menit (2 menit serah terima per rumah).
- `routeMinutes(route)` = total `serviceTime` sepanjang urutan rute mulai dari resto; tidak kembali ke resto.
- **Grade** dihitung dari ongkir per menit `v / serviceTime(null, order)`:

| Grade | Syarat rasio | Warna |
|---|---|---|
| S | ≥ 2000 | `#c93a14` |
| A | ≥ 1500 | `#2e8b57` |
| B | ≥ 1100 | `#2563a8` |
| C | selain itu | `#777777` |

- `sumValue(orders)` = total ongkir.

## 5. Data Order (`src/core/orders.js`, `rng.js`)

- PRNG **mulberry32** (deterministik per seed) + shuffle Fisher-Yates.
- `makeOrders(seed, count=10)`: kocok 20 spot, ambil `count` teratas; ongkir `v = (14 + floor(rng()×27)) × 500` (Rp7.000–Rp20.000); nama dari 10 menu fiktif (`FOOD`).
- `count` didukung sampai **20** (dipotong ke 20); nama menu berulang `FOOD[i % 10]`. Untuk `count ≤ 10` hasilnya identik dengan 10 order default. Permainan utama tetap memakai `ORDER_COUNT = 10`.
- Tiap order: `{ id: 1..n, x, y, f, v, minutes, grade }`. `id` = urutan tawaran, bukan bitmask.

---

## 6. Algoritma

### 6.1 DP Bitmask (`src/core/dp.js`)

Tujuan: pendapatan maksimum dengan waktu rute minimum ≤ W, karena waktu rute gabungan bergantung urutan kunjungan.

- Bit ke-i pada `mask` = order ke-i di array `table.o`.
- `T[mask*n + i]` = waktu minimum mulai resto, mengunjungi semua order di `mask`, berakhir di `i`.
- Inisialisasi: `T[1<<i][i] = serviceTime(null, orders[i])`, `best[0] = 0`.
- Transisi: untuk `i ∈ mask`, `j ∉ mask`:
  `T[mask|j][j] = min(T[mask|j][j], T[mask][i] + serviceTime(orders[i], orders[j]))`
  dan simpan pendahulu `par[mask|j][j] = i`.
- `best[mask] = min_i T[mask*n+i]`, `end[mask] = argmin i`.
- `solveDP(table, W)`: cari mask dengan `valueOfMask(mask)` terbesar dan `best[mask] ≤ W`; seri nilai → pilih waktu lebih kecil; tidak ada yang muat → mask 0.
- `route(table, mask)`: rekonstruksi urutan lewat `par` dari `end[mask]` mundur ke awal, lalu dibalik.
- `maskOf(table, orders)`: cocokkan referensi dulu, lalu id (aman untuk order klon).
- `actualMinutes(table, mask)`: hitung ulang waktu rute aktual dari urutan optimal.
- `evaluateMask`: mask di luar `0..2^n-1` atau non-integer dianggap kosong.

Kompleksitas: buildTable `O(2^n · n^2)` waktu, `O(2^n · n)` memori; solveDP `O(2^n · n)`.

### 6.2 Pembanding (`src/core/compare.js`)

- **0/1 Knapsack** (`knapsack01`): bobot item = `serviceTime(null, order)` (waktu dari resto), kapasitas `floor(W)`, nilai = ongkir. `O(n·W)`. Hanya menjumlahkan waktu dari resto, jadi rute aktualnya bisa melebihi W → `withinLimit: false`; `minutes`/`actualMinutes` tetap melaporkan waktu rute sebenarnya.
- **Greedy Rasio** (`greedyRatio`): urutkan turun berdasarkan `v / serviceTime(null, order)` (tie-break bobot kecil, lalu indeks), ambil selama total bobot ≤ W. `O(n log n)`. Rute aktual bisa lewat batas.
- **Greedy Feasible** (`greedyFeasible`): urutan rasio yang sama, sebuah order diambil hanya bila rute optimal himpunan baru masih muat (≤ W). Cek kelayakan **tidak memakai tabel penuh**: tiap kandidat membangun tabel DP kecil `build(selected + kandidat)` (ukuran 1..k+1) lalu memeriksa `best[full subset] <= W`. Tabel `table` penuh hanya dipakai untuk melaporkan rute/menit/nilai akhir. Parameter ketiga `build` bisa diinjeksi untuk tes. Dijamin `withinLimit: true`; nilainya tidak pernah melebihi DP dan hasilnya identik dengan pengecekan tabel penuh.
- `compareAll(table, W)` mengembalikan `{ greedy, greedyFeasible, knapsack, dp }`, masing-masing `{ name, mask, orders (rute optimal), ordersById, value, weight, actualMinutes, withinLimit }`.

### 6.3 Kesimpulan (`src/core/conclude.js`)

`conclude(table, W, mineOrders)` membandingkan pilihan pemain dengan solusi DP pada tabel yang sama:
- `mine`, `best`: `{ orders, route, value, minutes, count, withinLimit }`.
- `gap = best.value - mine.value`; `equalValue = gap === 0`.
- `shouldTake`: order di solusi terbaik yang tidak diambil pemain; `shouldSkip`: order pemain yang tidak ada di solusi terbaik.
- `shouldTakeInfo`: per order `shouldTake` berisi `{ order, id, food, value, minutesBefore, minutesAfter, extraMinutes, exceeds, limit }` — `minutesAfter = table.best[mineMask | bit]`, `exceeds = minutesAfter > W`. Menambah order selalu menambah waktu minimal 2 menit.
- `shouldSkipInfo`: per order `shouldSkip` berisi `{ order, id, food, value, minutesBefore, minutesAfter, savedMinutes }` — `minutesAfter = best[mineMask & ~bit]` (0 bila kosong), `savedMinutes = mineMinutes - minutesAfter`.
- `score`: `mine.value / best.value × 100`; bila `best.value === 0` → 100 bila pemain juga 0, selain itu 0.
- `extraProfitForExtraTime`: `{ gap, extraMinutes: bestMinutes - mineMinutes }` bila gap > 0; `extraMinutes` boleh negatif.
- `sameSet`, `breakdown`: `routeText`, `valueAddends`, `valueTotal`, `timeAddends`, `timeTotal`.

---

## 7. Alur UI Simulasi (`src/ui/app.js`)

State global: `orders`, `got`, `table`, `idx`, `W`, `speed`, `currentSeed`, `pendingSeed`, `phase`, `history`, `historyRecorded`, `scaleReport`, `dpView`, `dpIndex`, `dpTimer`.

1. **Halaman dimuat**: seed dari URL (bila valid) atau acak; `prepare(seed)` membangun `orders` + `table`, menggambar peta; riwayat skor dimuat dari `localStorage`.
2. **Pilih lama shift** (30/45/60) → `prepare` ulang dengan seed sama.
3. **Mulai terima order** → `phase='offer'`, `popup()`:
   - `curMask = maskOf(got)`, `nextMask = curMask | bit`, `now = best[curMask]`, `next = best[nextMask]`. Bila `next > W`, tombol Ambil disabled.
   - Kartu dirender `renderOffer` lalu `openPop()`: **desktop** → kartu inline di panel kanan (`#cardSlot`), peta tetap terlihat, latar tidak di-inert; **mobile** → bottom sheet overlay `#pop` dengan latar `inert` dan fokus terkunci.
   - Tombol: **Ambil**, **Lewati**, **Antar sekarang** (aktif bila ≥ 1 order). Geser kartu: kanan = Ambil, kiri = Lewati (threshold 60px).
4. **Antar** (`deliver`): `got` kosong → pesan "Semua order dilewati"; selain itu rute optimal himpunan pilihan + animasi `runSingle` **otomatis tanpa klik**:
   - Berangkat (300 ms, asap) → jalan mengikuti rute (rAF) → sampai: adegan serah `handoffScene` otomatis tampil 600 ms (`DUR.handoff`; 2x → 300 ms; `prefers-reduced-motion` → diam, durasi sama) → kembali ke peta, rumah diberi centang (`markDelivered`), `+Rp` melayang, total HUD menghitung naik di latar (`DUR.money`, tidak ditunggu) → langsung lanjut ke rumah berikutnya → konfeti 1500 ms.
   - **Lewati animasi** (`c.skip()` → `c.finish()`): langsung memanggil callback kesimpulan tanpa menampilkan adegan.
5. **Kesimpulan** (`showConclusion`): `conclude` + `breakdown`, catat skor ke riwayat sekali per sesi (`historyRecorded`), render `renderConclusion` (grid `.conc-grid`: kiri = hasilmu, skor, saran "Sebaiknya dilewati", hitungan rutemu; kanan = terbaik DP, selisih, saran "Seharusnya diambil", hitungan rute terbaik). Desktop = dialog lebar 960px dua kolom; mobile = bottom sheet satu kolom:
   - saran "Seharusnya diambil" menampilkan ongkir + total waktu bila ditambah; bila melewati W muncul peringatan "perlu menukar dengan order lain"; catatan "tanpa tambahan waktu" untuk `extraMinutes = 0`;
   - saran "Sebaiknya dilewati" menampilkan waktu yang dihemat bila order dilepas;
   - tombol **Adu animasi** (`startDual`), **Ulangi seed ini** (`retrySame`), **Salin link seed** (`copySeed`: Clipboard API + fallback textarea/execCommand, hasil di `#copyNote`), **Tutup**.
   - Popup kesimpulan ditunda bila pemain sedang di tab Eksperimen/DP. Tombol mulai berubah jadi "Main lagi" (seed baru diacak).
6. **Adu animasi** (`runDual`): dua kurir — oranye (pemain, `#d9431a`) vs lawan pilihan — bergerak serentak mengikuti timeline rute masing-masing; rumah yang dilewati diberi centang; selesai → kesimpulan lagi. Di layar kesimpulan ada pilihan lawan: **Greedy** (`#b45309`), **Greedy Feasible** (`#0f766e`), **Knapsack** (`#2563a8`), dan **DP** (`#6b2fd6`, default). Semua memakai solver yang sudah ada (`compareAll`/`buildDuel`) pada seed, order, dan shift yang sama. Nama, warna, ongkir, dan waktu tiap kurir ditampilkan di panel pemilih dan legenda `#duelLegend` di atas peta; yang melewati batas ditandai merah + teks "lewat batas". Skor dan riwayat tetap dihitung dari DP (tidak berubah oleh pilihan lawan).
7. **Kontrol global**: kecepatan 1x/2x (`--spd`), Lewati animasi, Suara ya/tidak.
8. **Tab**: `switchTab('sim' | 'exp' | 'dp')`; panah kiri/kanan pada tab berputar Simulasi → Eksperimen → DP. Saat pindah tab, animasi yang berjalan diselesaikan di latar (`c.finish()`; kesimpulan ditunda sampai kembali ke Simulasi) dan timer Putar DP dihentikan.
9. **Tata letak responsif** (`index.html`, `styles.css`):
   - **Desktop (≥ 900px)**: kontainer `.app` `max-width: 1200px`; header satu baris grid `1fr auto 1fr` (judul kiri, tab tengah, chip seed kanan); `.panel-sim` grid `minmax(0,1fr) 360px`; peta mengikuti tinggi layar `calc(100vh - 104px)` sehingga muat tanpa scroll di 1366x768 & 1920x1080; panel kanan berisi HUD, bar, pesan, kartu order inline (`#cardSlot`), baris mulai, tiga kontrol, riwayat.
   - **Mobile (< 900px)**: satu kolom `max-width: 480px`, header dua baris (brand+seed, lalu tab), kartu order bottom sheet; tab Eksperimen/DP menumpuk.
   - **Simetri**: label "Lama shift" di atas; dropdown & tombol "Mulai" tinggi 48px sejajar; tiga tombol kontrol grid `repeat(3, 1fr)`; jarak kelipatan 8px (`--gap-s: 8px`, `--gap: 16px`); radius seragam `--r: 12px` / `--r-lg: 16px`; tepi blok lurus mengikuti padding kontainer.
   - **Kesimpulan dua kolom**: `.pop .card.conc` `max-width: 960px`, `.conc-grid` `1fr 1fr` di desktop.

---

## 8. UI Views Lain

- `offer-view.js`: `renderOffer(info)` → kartu grade, ongkir, waktu, tombol `yes`/`no`/`go`.
- `conclusion-view.js`: `renderConclusion(conclusion, mineBreak, bestBreak)` → `.conc-grid` dua kolom (kiri hasilmu, kanan solusi DP), memakai `shouldTakeInfo`/`shouldSkipInfo` bila ada (fallback ke `shouldTake`/`shouldSkip`); skor via `formatScore`; tombol seed.
- `experiment-view.js`: `formatMs`, `renderExperimentSummary` (4 kartu algoritma + `avgValueFeasible` + `avgGapFeasible` + perbandingan feasible-only + pelanggaran), `renderExperimentTable` (30 baris × 4 kolom algoritma; sel lewat batas = class `.over` + badge teks "> W · lewat batas"), `experimentCaption`.
- `scaling-view.js`: `renderScalingChart` (SVG, x = n, y = median ms skala log10, DP ungu, Greedy Feasible toska, Brute Force putus-putus oranye hanya n ≤ 9), `renderScalingTable`, `fmtMs`.
- `dp-view.js`: lihat bagian 10.
- `history.js`: lihat bagian 11.
- `map-view.js`: `drawMap`, `moveCourier`, `placeCourier`, `spawnSmoke`, `spawnFloat`, `spawnSpark`, `markDelivered(svg, id)` (centang hijau di rumah).
- `sound.js`: `beep(...freqs)`, `setMuted`, `isMuted`.
- `format.js`: `rupiah`, `escapeHtml`.

---

## 9. Sistem Animasi & Aset (`src/anim`, skill `animasi-chibi`)

Gaya: chibi kepala besar (≈2,5 kepala), gradien radial clay 3D, pipi merona, bayangan oval, kamera diam, potong adegan langsung. Semua karakter buatan sendiri.

### Aset (`chibi.js`)
- `PALETTE`, `RECIPIENTS` (2 variasi penerima: sanggul & rambut pendek).
- `defs(prefix)` gradien clay dengan prefix unik; `figure`, `motorGroup`, `houseGroup`, `restoGroup`, `pkgGroup`; pembungkus publik `assetDriver`, `assetRecipient`, `assetMotor`, `assetHouse`, `assetResto`, `assetPackage`.

### Urutan animasi (`app.js` + `animasi-chibi/SKILL.md`)

| Momen | Gerak | Durasi |
|---|---|---|
| Popup order | naik dari bawah, `cubic-bezier(.22,1,.36,1)` | 350 ms |
| Berangkat | motor memantul, asap 3 bulatan | 300 ms (`DUR.depart`) |
| Jalan | rAF ikuti rute, motor menghadap arah | `leg × 200` ms |
| Sampai | potong ke `handoffScene` (penerima melambai, paket bergerak), otomatis tanpa klik; reduced-motion: diam | 600 ms (2x: 300 ms) |
| Serah | paket pindah ke penerima, ekspresi senang (bagian adegan) | 600 ms (`DUR.handoff`) |
| Uang | `+Rp` melayang, total HUD menghitung naik di latar tanpa menahan perjalanan berikutnya | 1200 ms (`DUR.money`) |
| Selesai | konfeti ringan | 1500 ms (`DUR.confetti`) |

- `DUR` di `motion.js`; `PACKAGE_BOB_MS = 900`.
- `scene.js`: `recipientVariant(order)` = `id % 2`; `handoffScene(order)` menyusun SVG adegan (driver kiri, penerima kanan melambai, paket tengah, uang `+Rp`).
- `confetti.js`: `confettiPieces(count, rng)` deterministik, `launchConfetti(container, {reducedMotion, speed})`.
- Kontrol animasi: `createController()` (`skip` → `finish()` langsung ke kesimpulan tanpa adegan; `cancel` membatalkan tanpa callback), `tween` rAF mengikuti `speed`, `wait(c, ms)` untuk jeda adegan yang tetap menunggu saat reduced-motion (diam, durasi sama); `stopAnim()` membatalkan animasi lama + konfeti saat ulang; durasi CSS ikut `--spd`.
- Rumah yang sudah diantar ditandai centang hijau (`markDelivered`, class `.check`/`.delivered`).

---

## 10. Visualisasi DP Bitmask (`src/ui/dp-view.js`, tab DP)

- Contoh kecil: `makeOrders(7, 4)` (4 order), `W = 15` menit.
- `dpSteps(orders, W)`: membangun `table = buildTable(orders)`, lalu **mereplay loop buildTable dengan urutan identik** untuk menghasilkan daftar langkah:
  - `init`: `T[{i}, i] = serviceTime(null, order i)`;
  - `update`: hanya saat `newValue < T[newMask, j]`, berisi `mask asal`, `i`, `j`, `newMask`, `newMaskBinary`, `oldValue` (`null` = ∞), `newValue`, `fromValue`, `over`, `best`, daftar order di mask;
  - `final`: `mask` terbaik (`solveDP`), `best`, nilai total, rute (`route`), dan `trace` rekonstruksi `par`.
  - `binaryMask(mask, n)`, `reconstruct(table, mask)`.
- UI: `renderDpOrders`, `renderDpControls` (Sebelumnya / Berikutnya / Putar–Jeda), `renderDpStep` (mask biner + desimal, himpunan order, transisi `i → j`, nilai lama/baru, `best[mask]`, kelas `.dp-over` + teks "MELEWATI BATAS" bila `best[mask] > W`, di akhir rekonstruksi `par` dan rute).
- **Layout desktop**: `.dp-grid` dua kolom — kiri (`dpOrders`, `dpControls`, `dpStep`) berisi langkah & penjelasan; kanan (`#dpTable`) berisi `renderDpTable(view, index)`: tabel lengkap `T[mask, i]` + `best` + `end` untuk semua mask (15 baris), baris mask aktif disorot ungu (`.dp-row-cur`), baris `best[mask] > W` merah + teks "lewat batas", dan paragraf penjelasan metode. Di mobile kolom menumpuk.
- Putar berjalan otomatis tiap 450 ms dan berhenti di langkah akhir.
- Tes membandingkan tiap langkah dengan replay tabel T dan memastikan angka cocok dengan `buildTable`.

---

## 11. Fitur Game: Skor, Riwayat, Seed

- **Skor** (`conclude.score`): blok biru "Skor" di kesimpulan, disimpan bersama seed, shift, serta nilai ongkir pemain/terbaik.
- **Riwayat** (`src/ui/history.js`): kunci `localStorage` `driverFood.history.v1`, maksimal 50 entri terbaru, entri `{ seed, shift, score, mineValue, bestValue, at }`. `loadHistory`, `addHistoryEntry`, `clearHistory` selalu dibungkus `try/catch` (aman untuk storage penuh/diblokir/mode privat/JSON rusak) dan menyaring entri tidak valid. `renderHistory` menampilkan tabel; tombol **Hapus riwayat** di panel Simulasi.
- **Ulangi seed ini**: memulai ulang ronde dengan seed yang sama.
- **Salin link seed**: `seedLink(seed, location)` → `origin + pathname + ?seed=N`; Clipboard API dengan fallback textarea; hasil di `#copyNote`.
- Riwayat dicatat sekali per ronde (`historyRecorded`).

---

## 12. Eksperimen 30 Seed (`src/core/experiment.js`)

- Konstanta: `EXPERIMENT_SEEDS = 30`, `EXPERIMENT_SHIFT = 45`, `EXPERIMENT_REPEATS = 7`.
- `runExperiment({ seedStart = 1, seedCount = 30, shift = 45, orderCount = 10, now = performance.now, repeats = 7 })`:
  - Per seed: `makeOrders(seed)`; `refTable = buildTable(orders)` untuk rute aktual pembanding (di luar waktu Greedy/Knapsack).
  - **Pemanasan** 1 putaran per seed, tidak dicatat dan tidak memanggil `now()`.
  - **Pengukuran berulang** `repeats` kali; tiap putaran 8 panggilan `now()`: Greedy (refTable di luar waktu), Greedy Feasible (memilih dengan tabel subset per kandidat; tabel penuh di luar waktu), Knapsack, DP (`buildTable + solveDP + evaluateMask`). Waktu baris = **median**.
  - Baris: `{ seed, shift, orderCount, greedy, greedyFeasible, knapsack, dp, gapGreedy, gapGreedyFeasible, gapKnapsack }`; tiap algoritma `{ value, ms, minutes, feasible, count }`.
- `stat()`: `avgValue`, `avgValueFeasible` (feasible saja; `null` bila tak ada), `avgGapFeasible` (rata-rata `dp.value - algoritma.value` hanya pada seed feasible; `null` bila tak ada; DP = 0), `totalValue`, `avgMs`, `totalMs`, `avgMinutes`, `feasibleCount`, `overLimitCount`, `overLimitSeeds`. `avgGapFeasible` tampil di tiap kartu ringkasan.
- `comparison`: menang/seri DP (`dpBeats*`, `dpTies*`) hanya atas seed di mana pembanding feasible; `violations` + `violatedSeeds` terpisah.
- **CSV** 21 kolom, CRLF, tanpa BOM (UI menambah BOM saat unduh): `seed, shift_menit, jumlah_order, greedy_nilai, greedy_waktu_ms, greedy_rute_menit, greedy_muatan, greedy_feasible_nilai, greedy_feasible_waktu_ms, greedy_feasible_rute_menit, greedy_feasible_muatan, knapsack_nilai, knapsack_waktu_ms, knapsack_rute_menit, knapsack_muatan, dp_nilai, dp_waktu_ms, dp_rute_menit, dp_muatan, selisih_dp_minus_greedy, selisih_dp_minus_knapsack`.
- **UI tab Eksperimen**: kartu 4 kolom di desktop (2 kolom di mobile); pilih shift, Jalankan → `runExperiment`, ringkasan + caption, tabel 30 baris lebar penuh kontainer, ekspor CSV.

---

## 13. Uji Skalabilitas (`src/core/scaling.js`, `scaling-view.js`)

- `runScaling({ sizes = [6, 8, 10, 12, 14, 16], seeds = 3, shift = 45, repeats = 3, now = performance.now })`:
  - Untuk tiap n & seed: 1 pemanasan tidak dicatat + `repeats` pengukuran untuk DP (`buildTable + solveDP + evaluateMask`), Greedy Feasible (pemilihan memakai tabel subset order terpilih + kandidat; tabel penuh acuan di luar waktu), dan Brute Force (hanya bila `n ≤ BRUTE_FORCE_MAX = 9`).
  - Waktu baris = median seluruh sampel (seed × repeats) via `scaleMedian`.
  - Baris: `{ n, seedCount, dp: { medianMs }, greedyFeasible: { medianMs }, bruteForce: { medianMs, maxN } | null, bruteForceMax: 9, bfMatchesDp, dpValueTotal, bfValueTotal }`.
- **Brute Force** (`bruteForce(orders, W)`): DFS semua urutan kunjungan yang muat ≤ W tanpa tabel DP; seri nilai pilih waktu terkecil. Diverifikasi cocok DP untuk n = 4, 6, 8, 9.
- **CSV** (`scalingCSV`, 9 kolom): `ukuran_n, jumlah_seed, shift_menit, median_putaran, dp_median_ms, greedy_feasible_median_ms, brute_force_median_ms, batas_brute_force_n, cocok_dp_brute_force`.
- **UI**: tombol Jalankan menjalankan ukuran satu per satu dengan jeda + progres; grafik SVG lebar penuh (sumbu y log10, seri DP / Greedy Feasible / Brute Force putus-putus n ≤ 9); tabel; ekspor CSV skalabilitas.

---

## 14. Pengujian (`tests/`, `node --test`)

Jumlah saat ini: **109 tes, 94 lulus**. Cakupan:

- **core.test.js**: determinisme rng; `travel`/`serviceTime`; grade; `makeOrders`; konsistensi `best[]`/`par`; DP == brute force 200 seed (n ≤ 8); DP 10 order 200 seed tak lewat W; W kecil → mask 0; Knapsack/Greedy ≤ DP bila rute muat; `conclude`; `actualMinutes`; edge case.
- **anim.test.js**: durasi animasi, CSS popup/konfeti/reduced-motion, aset chibi, adegan serah paket, konfeti, peta, urutan durasi di `app.js`, **antar otomatis** (tanpa tombol Serahkan paket, `wait(c, DUR.handoff)`, uang tidak ditunggu, `markDelivered` centang, skip → `c.finish()` tanpa adegan, wait tidak bergantung reduce).
- **experiment.test.js**: CSV 21 kolom; 4 algoritma; `median()`; `now()` 56×/seed (repeats 7) + pemanasan tanpa `now()`; `avgValueFeasible`; menang/seri feasible-only + `violations`; render ringkasan 4 kartu (`selisih rerata vs DP`), tabel 120 sel, badge "> 30 · lewat batas"; caption.
- **ui.test.js**: statika halaman (tiga tab, panel, id dinamis termasuk `dp-view.js`), `rupiah`, `escapeHtml`, `renderOffer`, kesimpulan berwarna.
- **ui-layout.test.js** (baru): kontainer 1200px, grid `minmax(0,1fr) 360px`, breakpoint 900/899, peta tinggi layar, struktur HTML (stage + side, `#cardSlot`, DP kiri-kanan `#dpTable`), simetri 48px & grid kontrol 3 kolom & radius/gap, kartu Eksperimen 4 kolom, tabel/grafik lebar penuh, `renderDpTable` 15 baris + penjelasan, kesimpulan `.conc-grid` dua kolom.
- **features.test.js**: Greedy Feasible (selalu muat, ≤ DP, urutan rasio, W=0, injeksi `build` membuktikan tabel subset saja), `avgValueFeasible` & `avgGapFeasible`, `makeOrders` n sampai 20, Brute Force cocok DP n = 4/6/8/9, `runScaling` (BF hanya n ≤ 9, median dengan `now()` tiruan, CSV, render grafik/tabel), `dpSteps` vs `buildTable`, rekonstruksi `par`, render langkah, `shouldTakeInfo`/`shouldSkipInfo`, teks saran, skor, riwayat localStorage (normal, rusak, penuh, privat), render + link seed.

Aturan fase dari `AGENTS.md`: tiap fase selesai hanya jika `node --test` lulus dan tidak ada error di console. Verifikasi browser (Chrome headless via Playwright): 360px, 1366x768, 1920x1080, tanpa overflow horizontal, console bebas error, navigasi keyboard tab & Escape, reduced-motion. Screenshot di `screenshots/`.

---

## 15. Batasan & Catatan Penting

- Semua order diambil di satu resto; tidak ada kembali ke resto setelah order terakhir.
- Waktu dihitung dalam menit bulat (`ceil` per perjalanan) + 2 menit serah terima per rumah.
- Bitmask memakai indeks array order (0..n-1), sedangkan `id` order 1..n untuk tampilan; konversi lewat `maskOf`.
- `knapsack01`/`greedyRatio` adalah pembanding yang bisa melanggar batas; `greedyFeasible` dan DP selalu muat. Pelanggaran ditandai di UI dan dilaporkan terpisah di CSV/ringkasan.
- `runExperiment` selalu memakai 10 order; `makeOrders` dan `runScaling` mendukung sampai 20 order. Brute Force di UI dibatasi n ≤ 9.
- Waktu `ms` adalah pengukuran nyata yang bervariasi; nilai ongkir/menit deterministik per seed.
- `repeats` minimal 1; `repeats` besar membuat UI eksperimen lebih lama.
- Di desktop, panel kanan punya `overflow-y: auto` internal sebagai pengaman; pada 1366x768 dengan kartu order aktif tinggi konten sudah pas tanpa scroll.
- `driver-food-agent.zip` dan `referensi/prototipe.html` tidak diubah oleh runtime.

---

## 16. Cara Menampilkan Project (Demo)

1. **Jalankan server** di folder project:
   ```bash
   python -m http.server
   ```
   Buka `http://localhost:8000` (tambahkan `?seed=123` bila ingin data yang bisa diulang; tampil sebagai chip "Seed 123").
2. **Tab Simulasi (desktop ≥ 900px)**: peta besar di kiri, panel kanan berisi HUD, kartu order, lama shift + tombol mulai, tiga kontrol, riwayat. Klik **Mulai terima order** → tunjukkan kartu order tampil di panel kanan sementara peta tetap terlihat: grade S/A/B/C, ongkir, waktu sekarang → berikut, tombol Ambil/Lewati/Antar sekarang, geser kartu, order lewat batas otomatis disabled.
   - Klik **Antar sekarang** → animasi berjalan otomatis tanpa klik: kurir jalan, adegan serah 600 ms per rumah (2x: 300 ms), rumah terkirim diberi centang hijau, `+Rp` melayang, total menghitung naik di latar, lalu kesimpulan.
   - Tombol **Lewati animasi** saat pengantaran → langsung ke kesimpulan tanpa adegan.
   - Di kesimpulan (dialog lebar dua kolom): hasilmu + skor + saran merah di kiri, solusi DP + selisih + saran hijau di kanan, tombol **Adu animasi**, **Ulangi seed ini**, **Salin link seed**, **Tutup**.
   - Tunjukkan **Riwayat Skor** di panel dan **Hapus riwayat**.
3. **Tab Eksperimen**: otomatis menghitung 30 seed; tunjukkan 4 kartu algoritma sejajar (nilai, rata-rata nilai feasible, selisih rerata vs DP pada seed muat, median ms), tabel 30 baris lebar penuh dengan sel lewat batas merah + teks, caption metode, lalu **Ekspor CSV**. Ubah shift 30 → banyak pelanggaran; 60 → semua muat.
4. **Uji Skalabilitas**: klik **Jalankan uji skalabilitas**, tunjukkan progres per n, grafik SVG log10 lebar penuh (DP naik tajam, Greedy Feasible landai, Brute Force hanya n ≤ 9), tabel "DP = BF? ya", lalu ekspor CSV.
5. **Tab DP**: kiri = langkah (mask biner, himpunan order, transisi i→j, nilai lama → baru, sorotan "MELEWATI BATAS"), kanan = tabel lengkap T[mask,i] + best + end + penjelasan; tekan **Putar** sampai langkah akhir menampilkan rekonstruksi rute lewat `par`.
6. **Tampilan mobile 360px**: satu kolom, kartu order bottom sheet, tab bisa digeser keyboard; screenshot bukti ada di `screenshots/`.
7. **Bukti pendukung**: `node --test` (109 tes lulus), `TEMUAN.md`, `baseline/*.csv`, `PENJELASAN.md` ini.
