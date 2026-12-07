# TavernPass — Product Requirements Document

Versi 1.0 · Gnome Tavern Hackathon 2026 · Blockchain / Web3  
Tagline: One Ticket. One Owner. One Entry.

## Ringkasan
TavernPass adalah platform ticketing event berbasis Gno.land. Organizer membuat event; attendee memperoleh tiket digital gratis; Gate Staff memulai verifikasi lewat QR. Setiap tiket memiliki ID unik dan terhubung dengan wallet pemilik. Kepemilikan dan status penggunaan diverifikasi melalui blockchain. Check-in perlu persetujuan pemilik melalui wallet.

## Masalah dan Solusi
Ticketing konvensional rentan terhadap QR yang disalin, sulitnya membuktikan tiket asli, double check-in, catatan terpusat, dan riwayat yang kurang transparan. TavernPass memakai Gno.land sebagai sumber kebenaran kepemilikan dan status. QR hanya referensi tiket; pemindaian saja tidak membuktikan kepemilikan atau menyelesaikan check-in.

## Pengguna
| Peran | Kebutuhan |
|---|---|
| Organizer | Membuat/mengelola event dan memantau tiket |
| Attendee | Menemukan event, memperoleh dan melihat tiket |
| Gate Staff | Memindai QR dan memulai verifikasi |
| Public Visitor | Menjelajahi event publik |

## Cakupan MVP
Termasuk: koneksi wallet; pembuatan dan pengelolaan event; penemuan event; klaim tiket gratis; ownership berbasis wallet; QR unik; pemindaian dan verifikasi; check-in sekali pakai dengan persetujuan pemilik; dashboard statistik organizer.

Di luar MVP: tiket berbayar/payment gateway, marketplace sekunder, transfer antar-wallet, refund otomatis, multi-chain, harga dinamis, perdagangan NFT.

## Alur
- Organizer: Hubungkan wallet → buat event → isi info dan kapasitas → setujui → event dapat ditemukan.
- Attendee: Temukan event → lihat detail → hubungkan wallet → klaim tiket → setujui → lihat tiket digital.
- Gate: Pindai QR → periksa tiket → pemilik setujui check-in melalui wallet → tampilkan hasil terkonfirmasi.
- Tolak check-in jika tiket tidak ditemukan, sudah USED/CANCELLED, atau wallet bukan pemilik.

## Aturan Produk
**Event:** ID unik; memiliki nama, deskripsi, tempat, waktu mulai/selesai, kapasitas > 0; hanya organizer dapat mengubah/menonaktifkan; event tak aktif/tak menerima klaim menolak penerbitan; tiket tidak melebihi kapasitas.

**Tiket:** ID unik terkait event; satu tiket per wallet per event pada MVP; status VALID, USED, CANCELLED; tiket USED tidak dapat digunakan ulang.

**Check-in:** Tiket harus ditemukan dan VALID; hanya pemilik menyetujui; sukses mengubah ke USED; perubahan mencegah pemakaian ganda, termasuk pemindaian bersamaan.

## Keamanan Produk
QR adalah referensi, bukan bukti ownership. Screenshot QR tidak cukup untuk check-in memakai wallet lain. Persetujuan berasal dari wallet pemilik. Beri tahu bahwa transaksi testnet dapat memerlukan saldo biaya. Kegagalan layanan metadata tidak mengubah status/kepemilikan tiket.

## Kriteria Penerimaan dan Keberhasilan
Organizer dapat membuat event yang ditemukan publik; attendee mengklaim selama kapasitas tersedia; ownership bisa diverifikasi; QR dapat dipindai untuk menemukan tiket; check-in memerlukan persetujuan pemilik; status VALID menjadi USED dan check-in kedua ditolak; klaim ganda/penuh ditolak; hasil dapat diverifikasi di Gno.land, bukan hanya UI; demo publik dan dokumentasi tersedia.

MVP berhasil bila organizer membuat event, attendee memperoleh tiket terverifikasi, lalu tiket hanya digunakan sekali. Pengembangan selanjutnya: tiket berbayar, transfer, refund, analitik, koleksi bergaya NFT, verifikasi organizer.
