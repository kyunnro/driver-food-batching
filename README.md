# Driver Food: Batching Orderan

Simulasi game driver pesan antar untuk tugas **Strategi Algoritma**. Pemain memilih order dalam satu shift, lalu pilihan pemain dibandingkan dengan solusi optimal **DP Bitmask** (dan pembanding Greedy Rasio, Greedy Feasible, Knapsack 0/1).

**Demo live:** https://driver-food-batching.vercel.app  
**Penjelasan lengkap:** [PENJELASAN.md](PENJELASAN.md) — temuan eksperimen: [TEMUAN.md](TEMUAN.md)

## Menjalankan lokal

Tanpa build step, tanpa dependensi runtime:

```bash
python -m http.server 8000
# buka http://localhost:8000 (opsional: ?seed=123)
```

Harus lewat HTTP server (bukan `file://`). Butuh Python 3 dan Node.js 20+.

## Tes

```bash
node --test
```

Saat ini 94 tes lulus.

## Fitur

- **Tab Simulasi**: kartu order inline di panel kanan (desktop) / bottom sheet (mobile), peta chibi SVG, antar otomatis + centang rumah terkirim, kesimpulan berwarna dua kolom, skor, riwayat `localStorage`, salin link seed.
- **Tab Eksperimen**: 30 seed, 4 algoritma (Greedy Rasio, Greedy Feasible, Knapsack 0/1, DP Bitmask), median waktu ms, perbandingan adil (hanya solusi feasible), selisih rata-rata DP, CSV, uji skalabilitas n = 6..16 + grafik SVG log10.
- **Tab DP**: visualisasi langkah DP Bitmask 4 order (langkah kiri, tabel + penjelasan kanan), tombol Putar/Jeda.

## Struktur

```
index.html        Halaman utama (ES Modules, tanpa build)
src/core/         Logika murni tanpa DOM: model, DP Bitmask, pembanding, eksperimen, scaling
src/ui/           Tampilan & kontroler: app.js, views, styles.css, history
src/anim/         Aset & animasi SVG chibi
tests/            node --test (94 tes)
baseline/         CSV hasil eksperimen sebelum/sesudah
screenshots/      Bukti tampilan 1366x768, 1920x1080, 360px
```

## Aturan kontribusi

- `referensi/prototipe.html` acuan perilaku, jangan diubah.
- Logika di `src/core/` tanpa DOM; tampilan di `src/ui/`.
- Tes tidak dilonggarkan. Setiap perubahan selesai bila `node --test` lulus dan console browser bebas error.
- Nama makanan/orang fiktif. Data eksperimen tidak dikarang.
