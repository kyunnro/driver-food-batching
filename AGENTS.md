# Driver Food: Batching Orderan

Simulasi game driver pesan antar untuk tugas Strategi Algoritma. Acuan perilaku: referensi/prototipe.html (baca dulu, jangan diubah).

## Alur
1. Pilih lama shift (30/45/60 menit).
2. Popup 10 order satu per satu: grade S/A/B/C, ongkir, total waktu bila diambil. Ambil, Lewati, geser kartu, atau Antar sekarang. Order yang membuat lewat batas tidak bisa diambil.
3. Animasi antar otomatis: saat kurir sampai, adegan serah tampil sekitar 0,6 detik (2x: 0,3 detik), lalu kembali ke peta dan lanjut tanpa klik. Tombol "Serahkan paket" sudah dihapus. "Lewati animasi" langsung ke kesimpulan tanpa adegan.
4. Kesimpulan per poin berwarna: hasilmu (oranye), terbaik (ungu), selisih, seharusnya diambil (hijau), sebaiknya dilewati (merah), rincian rute dan penjumlahan.
5. Adu animasi: pemain vs DP.

## Model
- Semua order diambil di satu resto. travel = ceil(jarak x 0,15) menit, ditambah 2 menit serah terima.
- DP Bitmask: T[mask|j][j] = min(T[mask][i] + travel(i,j) + 2). Pilih pendapatan terbesar dengan min T <= W.
- Pembanding: 0/1 Knapsack (w = waktu dari resto) dan Greedy rasio. Tampilkan juga waktu rute sebenarnya.
- Grade dari ongkir per menit: S >= 2000, A >= 1500, B >= 1100, selain itu C.

## Aturan
- HTML, CSS, ES Modules tanpa build. Jalankan: python -m http.server.
- src/core (algoritma, tanpa DOM), src/ui, src/anim, tests.
- Data acak berseed. Jangan mengarang hasil eksperimen.
- Nama fiktif, bukan merek asli.
- Tiap fase selesai hanya jika `node --test` lulus dan tidak ada error di console.
