---
name: animasi-chibi
description: Aset SVG chibi gaya mainan tanah liat dan animasi antar paket. Gunakan saat membuat atau mengubah src/anim dan src/ui.
---
## Gaya
- Karakter buatan sendiri, jangan meniru tokoh kreator mana pun.
- Chibi kepala besar (sekitar 2,5 kepala), radialGradient untuk kesan 3D, pipi merona, bayangan oval.
- Kamera diam. Pindah adegan dengan potong langsung, tanpa zoom atau putar.

## Aset (fungsi yang mengembalikan SVG)
driver (helm), 2 variasi penerima, motor dengan boks, rumah, resto, paket.

## Animasi
| Momen | Gerak | Durasi |
|---|---|---|
| Popup order | naik dari bawah, cubic-bezier(.22,1,.36,1) | 350 ms |
| Berangkat | motor memantul kecil, asap 3 bulatan | 300 ms |
| Jalan | requestAnimationFrame, ikuti rute, motor menghadap arah jalan | sesuai waktu |
| Sampai | potong ke adegan dekat, penerima melambai, paket bergerak, otomatis tanpa klik | 600 ms (2x: 300 ms); reduced-motion: diam, durasi sama |
| Serah | paket pindah ke penerima, ekspresi senang | 600 ms (otomatis) |
| Uang | +Rp melayang, total menghitung naik di latar | 1200 ms, tidak menahan perjalanan berikutnya |
| Selesai | konfeti ringan | 1500 ms |

Kontrol 1x, 2x, lewati, bisu. Suara Web Audio. Hormati prefers-reduced-motion (adegan tetap tampil diam dengan durasi sama). Batalkan animasi lama saat mengulang. "Lewati animasi" langsung ke kesimpulan tanpa adegan. Rumah yang sudah diantar diberi tanda centang.
