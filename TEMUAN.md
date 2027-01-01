# Temuan Sebelum vs Sesudah — Enhancement Driver Food

Dihasilkan dari data nyata `runExperiment` (seed 1–30) dan `runScaling` (seed 1–3, median 3 putaran + 1 pemanasan), shift sesuai kolom. File CSV mentah ada di `baseline/`:

- Sebelum: `baseline/eksperimen-sebelum-shift{30,45,60}.csv` (17 kolom, waktu 1 kali ukur).
- Sesudah: `baseline/eksperimen-sesudah-shift{30,45,60}.csv` (21 kolom, median 7 putaran + pemanasan; pengukuran ulang setelah Greedy Feasible memakai tabel subset).
- Skalabilitas: `baseline/skalabilitas-sesudah.csv` (pengukuran ulang).

## 1. Perbandingan adil (Tahap 1)

Masalah sebelumnya: Greedy Rasio dan Knapsack 0/1 hanya membatasi bobot dari resto, sehingga rute aktual bisa melewati W. Kemenangan DP dihitung terhadap solusi yang melanggar batas itu.

| Shift | Algoritma | Rata-rata nilai (semua seed) | Rata-rata nilai feasible saja | Rata-rata selisih DP pada seed feasible | Lewat batas |
|---|---|---|---|---|---|
| 30 | Greedy Rasio | Rp52.933 | Rp52.262 | Rp12.119 (21 seed) | 9/30 |
| 30 | Greedy Feasible | Rp55.350 | Rp55.350 | Rp8.250 (30 seed) | 0/30 |
| 30 | Knapsack 0/1 | Rp54.750 | Rp53.735 | Rp9.353 (17 seed) | 13/30 |
| 30 | DP Bitmask | Rp63.600 | Rp63.600 | Rp0 (30 seed) | 0/30 |
| 45 | Greedy Rasio | Rp76.517 | Rp77.093 | Rp15.611 (27 seed) | 3/30 |
| 45 | Greedy Feasible | Rp86.217 | Rp86.217 | Rp4.900 (30 seed) | 0/30 |
| 45 | Knapsack 0/1 | Rp78.267 | Rp79.269 | Rp13.269 (26 seed) | 4/30 |
| 45 | DP Bitmask | Rp91.117 | Rp91.117 | Rp0 (30 seed) | 0/30 |
| 60 | Greedy Rasio | Rp95.217 | Rp95.217 | Rp20.850 (30 seed) | 0/30 |
| 60 | Greedy Feasible | Rp113.117 | Rp113.117 | Rp2.950 (30 seed) | 0/30 |
| 60 | Knapsack 0/1 | Rp96.383 | Rp96.383 | Rp19.683 (30 seed) | 0/30 |
| 60 | DP Bitmask | Rp116.067 | Rp116.067 | Rp0 (30 seed) | 0/30 |

`avgGapFeasible = rata-rata(dp.value - algoritma.value)` hanya atas seed di mana algoritma tersebut feasible; `null` bila tidak ada seed feasible (mis. `seedCount: 0`). Untuk DP nilainya selalu 0 karena acuannya dirinya sendiri. Nilai ini juga tampil di tiap kartu ringkasan tab Eksperimen.

Menang/seri DP sebelum vs sesudah (sesudah hanya atas seed yang pembandingnya feasible):

| Shift | DP > Greedy (sebelum) | DP > Greedy (sesudah, feasible saja) | Seri Greedy | DP > Knapsack (sebelum) | DP > Knapsack (sesudah, feasible saja) | Seri Knapsack | DP > Greedy Feasible | Seri GF |
|---|---|---|---|---|---|---|---|---|
| 30 | 28/30 | 20/30 | 1 | 26/30 | 15/30 | 2 | 25/30 | 5 |
| 45 | 29/30 | 26/30 | 1 | 29/30 | 25/30 | 1 | 22/30 | 8 |
| 60 | 30/30 | 30/30 | 0 | 30/30 | 30/30 | 0 | 15/30 | 15 |

Catatan:
- Sebelumnya 28/26 kemenangan DP di shift 30 termasuk seed di mana Greedy/Knapsack melanggar batas. Setelah dipisah: kemenangan sah DP atas Greedy 20, seri 1, dan 9 seed sisanya adalah pelanggaran Greedy (dilaporkan di `comparison.violations` / `violatedSeeds`).
- Greedy Feasible selalu muat (0 pelanggaran di 90 seed-shift) dan nilainya tidak pernah melebihi DP. Rata-rata nilainya naik dibanding Greedy lama: shift 30 Rp52.933 → Rp55.350, shift 45 Rp76.517 → Rp86.217, shift 60 Rp95.217 → Rp113.117 (urutan rasio + cek rute optimal himpunan baru membuatnya bisa mengambil lebih banyak order yang masih muat, bukan sekadar membuang yang melanggar).
- Greedy Feasible kini mengecek kelayakan dengan **membangun tabel DP kecil hanya untuk order terpilih + kandidat** (ukuran 1..k+1), bukan tabel penuh 2^n. Tabel penuh hanya dipakai di luar pemilihan untuk melaporkan rute/menit akhir. Hasil pilihannya identik dengan versi sebelumnya (diuji lewat injeksi `build`).
- DP tetap unggul jelas: selisih rata-rata DP vs Greedy Feasible Rp8.250 (shift 30), Rp4.900 (45), Rp2.950 (60).

## 2. Pengukuran waktu (Tahap 2, diukur ulang)

- Setiap angka waktu adalah median dari 7 putaran per seed + 1 putaran pemanasan yang tidak dicatat.
- Rata-rata median ms (dari CSV sesudah, 30 seed):
  - Shift 30: Greedy 0,013; Knapsack 0,030; Greedy Feasible 0,127; DP Bitmask 2,499.
  - Shift 45: Greedy 0,012; Knapsack 0,014; Greedy Feasible 0,522; DP Bitmask 2,555.
  - Shift 60: Greedy 0,012; Knapsack 0,018; Greedy Feasible 2,354; DP Bitmask 2,506.
- Greedy Feasible tidak lagi membangun tabel penuh; ia membangun tabel subset untuk tiap kandidat. Biayanya bergantung pada berapa banyak kandidat yang diterima: shift 30 sedikit yang muat → tabel kecil (0,127 ms); shift 60 hampir semua muat → tabel membesar mendekati ukuran penuh (2,354 ms, setara DP).
- DP Bitmask selalu membangun tabel penuh `buildTable` di dalam waktu yang diukur. Greedy/Knapsack memakai tabel acuan di luar hitungan karena tidak membutuhkannya.
- Nilai ongkir/seed tetap deterministik; hanya `ms` yang bervariasi antar-run.

## 3. Skalabilitas (Tahap 3, diukur ulang)

Median ms per n (3 seed, 3 putaran, shift 45):

| n | DP Bitmask | Greedy Feasible | Brute Force | DP = BF? |
|---|---|---|---|---|
| 6 | 0,101 ms | 0,161 ms | 0,391 ms | ya |
| 8 | 0,451 ms | 0,376 ms | 0,917 ms | ya |
| 10 | 2,362 ms | 0,582 ms | tidak dihitung | – |
| 12 | 13,308 ms | 0,551 ms | tidak dihitung | – |
| 14 | 71,207 ms | 1,253 ms | tidak dihitung | – |
| 16 | 371,075 ms | 2,317 ms | tidak dihitung | – |

- DP tumbuh eksponensial (2^n) karena selalu membangun tabel penuh. Greedy Feasible jauh lebih murah untuk n ≥ 10 karena tabel subset hanya sebesar jumlah order terpilih + 1 kandidat (di sini banyak kandidat ditolak pada shift 45 sehingga tabel tetap kecil).
- Brute Force hanya dihitung sampai n = 9; untuk n = 6 dan 8 hasilnya cocok persis dengan DP (nilai dan menit). Untuk n = 9 juga diuji di tes.
- `makeOrders` diperluas sampai 20 order (20 spot unik, nama menu berulang); permainan utama tetap 10 order.
- UI menjalankan tiap ukuran terpisah dengan jeda + indikator progres; grafik SVG memakai sumbu y log10.

## 4. Fitur lain (Tahap 4–6)

- Visualisasi DP (tab DP): 4 order contoh seed 7, W = 15 menit; langkah mereplay loop `buildTable` sehingga nilai lama/baru identik dengan tabel T; ada sorotan `best[mask] > W`, rekonstruksi rute lewat `par`, tombol Sebelumnya/Berikutnya/Putar.
- Kesimpulan: tiap saran "Seharusnya diambil" menampilkan ongkir + total waktu setelah ditambah; bila melewati W disebut "perlu menukar dengan order lain". "Sebaiknya dilewati" menampilkan waktu yang dihemat.
- Skor = `mine.value / best.value × 100%` (best 0 → 100% bila pemain juga 0). Riwayat skor per seed & shift disimpan di `localStorage` dengan try/catch, bisa dihapus. Tombol "Ulangi seed ini" dan "Salin link seed" tersedia di kartu kesimpulan.
- Pengecekan browser (Chrome headless via Playwright): viewport 360 px dan 1280 px tanpa overflow horizontal halaman; console bebas error; `?seed=123` terbaca; navigasi keyboard tab (ArrowLeft/ArrowRight), Escape saat offer tidak menutup paksa, `prefers-reduced-motion` tidak memunculkan error.

## 5. Status tes

`node --test`: **88 tes, 88 lulus, 0 gagal** (sebelum enhancement 59 tes). Tes lama yang diubah karena kontraknya sengaja berubah: jumlah kolom CSV 17 → 21, jumlah kartu/kolom algoritma 3 → 4, dan jumlah panggilan `now()` per seed 6 → 56 (7 putaran × 4 algoritma × 2). Tidak ada pemeriksaan yang dilonggarkan; tes baru ada di `tests/features.test.js`, termasuk tes bahwa Greedy Feasible hanya membangun tabel subset (injeksi `build`) dan tes `avgGapFeasible`.
