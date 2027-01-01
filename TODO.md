# TODO: Enhancement Driver Food (Batching Orderan)

Disusun dari `PENJELASAN.md`. Source code belum diperiksa, jadi nama fungsi dan perilaku di bawah perlu dicocokkan dulu dengan kode (Tahap 0).

Prioritas: **P1** wajib, **P2** bagus untuk laporan/presentasi, **P3** opsional.
Urutan kerja: Tahap 0 â†’ 1 â†’ 2 â†’ 3 â†’ 4 â†’ 5 â†’ 6 â†’ 7.

## Aturan selama pengerjaan
- [x] `referensi/prototipe.html` tidak diubah.
- [x] Tetap HTML + CSS + ES Modules, tanpa build step dan tanpa dependensi runtime.
- [x] Logika di `src/core/` tanpa DOM; tampilan di `src/ui/`.
- [x] Tes tidak dilonggarkan. Tes hanya diubah bila kontraknya memang sengaja berubah, dan alasannya dicatat.
- [x] Setiap tahap selesai bila `node --test` lulus dan console bebas error.

## Tahap 0: Persiapan (P1)
- [x] Jalankan `node --test`, pastikan 59 tes lulus.
- [x] Jalankan `python -m http.server`, coba tab Simulasi dan Eksperimen.
- [x] Cek `src/core/experiment.js`: apakah solusi tidak feasible ikut dihitung dalam `avgValue` dan `dpBeats*`/`dpTies*`.
- [x] Simpan CSV hasil shift 30, 45, 60 sebagai baseline "sebelum".

## Tahap 1: Perbandingan yang adil (P1)
File: `experiment.js`, `compare.js`, `experiment-view.js`
- [x] Tambah `avgValueFeasible` per algoritma (rata-rata dari solusi yang muat saja; `null` bila tidak ada).
- [x] Tambah `greedyFeasible`: urut rasio, ambil order hanya bila `best[mask | bit] <= W`. Greedy lama tetap ada sebagai pembanding.
- [x] Hitung menang/seri DP hanya terhadap solusi yang feasible; laporkan pelanggaran secara terpisah.
- [x] Tandai solusi yang melanggar di tabel (warna + teks, bukan warna saja).
- [x] Tambah kolom CSV untuk `greedyFeasible` (nilai, waktu, rute, muatan).
- [x] Perbarui tes jumlah kolom CSV (sekarang 17).

**Selesai bila:** semua hasil `greedyFeasible` muat, nilainya tidak pernah melebihi DP (30 seed, shift 30/45/60).

## Tahap 2: Pengukuran waktu stabil (P1)
File: `experiment.js`
- [x] Tambah parameter `repeats` (usulan awal: 7).
- [x] Ambil median waktu tiap algoritma.
- [x] Lakukan satu putaran pemanasan yang tidak dicatat.
- [x] Pastikan DP tetap menghitung `buildTable` di dalam waktu, dan jelaskan di keterangan bahwa Greedy Feasible butuh tabel untuk cek rute (hitung juga waktunya).
- [x] Perbarui tes `now()` (sekarang mengharapkan 6 panggilan per seed).

**Selesai bila:** nilai tetap deterministik dan median teruji dengan `now()` tiruan.

## Tahap 3: Uji skalabilitas (P1)
File: `src/core/scaling.js` (baru), `orders.js`, tab Eksperimen
- [x] `runScaling({ sizes: [6, 8, 10, 12, 14, 16], seeds, shift: 45 })`.
- [x] Pastikan `makeOrders` mendukung `count` > 10 (nama menu boleh berulang; maksimal 20 karena ada 20 spot).
- [x] Tambah Brute Force, dibatasi n <= 9 agar browser tidak macet.
- [x] Grafik SVG: sumbu x = n, sumbu y = median ms (skala log).
- [x] Beri jeda antar ukuran (`await`) dan indikator progres.
- [x] Ekspor CSV skalabilitas.
- [x] Permainan utama tetap 10 order.

**Selesai bila:** DP sama dengan Brute Force untuk n <= 8 dan UI tetap responsif.

## Tahap 4: Visualisasi DP (P2)
File: `src/ui/dp-view.js` (baru)
- [x] Contoh kecil 3–4 order.
- [x] Tombol Sebelumnya / Berikutnya / Putar.
- [x] Tiap langkah menampilkan mask biner, himpunan order, transisi `i â†’ j`, nilai lama dan baru.
- [x] Sorot `best[mask]` yang melewati batas W.
- [x] Di akhir, tunjukkan rekonstruksi rute lewat `par`.

**Selesai bila:** angka di visualisasi sama dengan isi `buildTable`.

## Tahap 5: Kesimpulan yang menjelaskan (P2)
File: `conclude.js`, `conclusion-view.js`
- [x] Untuk tiap `shouldTake`: tampilkan ongkir dan total waktu bila order itu ditambahkan ke pilihan pemain.
- [x] Bila melewati W, sebutkan bahwa perlu menukar dengan order lain.
- [x] Untuk tiap `shouldSkip`: tampilkan waktu yang dihemat bila order dilepas.
- [x] Tes: waktu tambahan nol, positif, dan lewat batas.

## Tahap 6: Fitur game (P3)
- [x] Skor = `mine.value / best.value × 100%` (tangani `best.value` = 0).
- [x] Riwayat skor per seed dan shift di `localStorage`, dengan `try/catch`.
- [x] Tombol "Ulangi seed ini" dan "Salin link seed".
- [x] Tombol hapus riwayat.

## Tahap 7: Finalisasi (P1)
- [x] `node --test` lulus semua.
- [x] Cek tampilan di HP (lebar 360px) dan desktop.
- [x] Cek keyboard dan `prefers-reduced-motion`.
- [x] Cek seed tetap lewat `?seed=123`.
- [x] Perbarui `PENJELASAN.md`: fitur baru, kolom CSV, jumlah tes.
- [x] Bandingkan CSV "sesudah" dengan baseline, tulis temuannya untuk laporan.
