# TavernPass — Technical Specification

Versi 1.0 · Gnome Tavern Hackathon 2026 · Rancangan implementasi MVP

Melengkapi PRD dengan keputusan teknologi dan rancangan implementasi. Pseudocode/API adalah rancangan, bukan implementasi final teruji.

## Keputusan Teknologi
| Area | Teknologi |
|---|---|
| Monorepo | Struktur folder proyek di bawah |
| Frontend/UI | Next.js + TypeScript, Tailwind CSS, shadcn/ui |
| Backend/API | Go + Gin, REST |
| Database | PostgreSQL |
| Blockchain/kontrak | Gno.land Onyx Testnet / Gno Realm |
| Wallet/QR | Wallet kompatibel Gno / QRCode + ZXing |
| Infrastruktur/CI | Docker Compose / GitHub Actions |

### Repository Structure

- apps/web: Next.js frontend.
- apps/api: Go REST API.
- blockchain/tavernpass: Gno Realm.
- packages/shared: Shared types and constants.
- infra: Docker and deployment configuration.
- docs: Project documentation.

## Aturan Branch dan Alur Merge

Branch jangka panjang:

- `main`: versi stabil yang siap dirilis atau dideploy.
- `development`: integrasi fitur yang sedang dikerjakan; branch sumber untuk promosi rilis ke `main`.

Setiap pekerjaan dimulai dari `development` dalam branch pendek dengan pola nama berikut:

- `feature/<id>-<nama-singkat>` untuk fitur.
- `fix/<id>-<nama-singkat>` untuk perbaikan bug.
- `docs/<id>-<nama-singkat>` untuk dokumentasi.
- `chore/<id>-<nama-singkat>` untuk pemeliharaan.
- `hotfix/<id>-<nama-singkat>` untuk perbaikan mendesak pada versi di `main`; branch ini dibuat dari `main`.

Alur kerja normal:

1. Buat branch pekerjaan dari `development` terbaru.
2. Buka pull request dari branch pekerjaan ke `development`. Jangan menggabungkan branch fitur langsung ke `main`.
3. Pastikan perubahan sudah ditinjau dan pemeriksaan CI yang tersedia berhasil. Selesaikan konflik dan perbarui branch sebelum merge.
4. Setelah kumpulan perubahan di `development` siap dirilis, buka pull request `development` ke `main`. Tinjau perubahan sebagai satu kandidat rilis dan pastikan pemeriksaan CI berhasil.
5. Merge pull request promosi tersebut untuk memperbarui `main`. Jadi, merge fitur ke `development` saja belum merilis perubahan ke `main`.

```mermaid
flowchart LR
    F["feature / fix / docs / chore"] -->|"Pull request dan pemeriksaan"| D["development"]
    D -->|"Pull request promosi rilis"| M["main"]
    H["hotfix dari main"] -->|"Pull request hotfix"| M
    M -.->|"Forward-merge hotfix"| D
```

Aturan perlindungan:

- Jangan push langsung ke `main` atau `development`; perubahan masuk melalui pull request.
- Wajibkan pemeriksaan CI yang sesuai dengan area perubahan. Target pemeriksaan mencakup build web, build API, serta format, build, dan pengujian realm saat toolchain Gno tersedia.
- Minta setidaknya satu persetujuan sebelum merge; penulis pull request tidak menyetujui perubahannya sendiri.
- Jangan force-push ke branch jangka panjang. Hapus branch pekerjaan setelah pull request berhasil digabung.
- Setelah hotfix masuk ke `main`, forward-merge `main` ke `development` agar perbaikannya ikut ada di pekerjaan berikutnya.

Aturan ini mendefinisikan alur kerja proyek. Perlindungan branch dan pemeriksaan wajib tetap perlu diaktifkan pada pengaturan Git hosting yang digunakan.

## Arsitektur Sistem

```mermaid
flowchart LR
    subgraph Users
        Organizer[Organizer]
        Attendee[Attendee]
        Staff[Gate Staff]
    end

    Web[Next.js Web App]
    Wallet[Gno-compatible Wallet]
    API[Go REST API]
    DB[(PostgreSQL)]
    RPC[Gno RPC]
    Realm[Gno Realm<br/>authoritative event and ticket state]
    Monitor[Transaction Monitor / Indexer]

    Organizer --> Web
    Attendee --> Web
    Staff --> Web
    Web <--> Wallet
    Web <--> API
    API <--> DB
    API <--> RPC
    Wallet -->|signed transactions| RPC
    RPC <--> Realm
    Monitor --> RPC
    Monitor --> DB
```

### Tanggung jawab komponen
| Komponen | Tanggung jawab |
|---|---|
| Next.js Web App | Discovery event, dashboard organizer, tiket attendee, QR scanner, dan status transaksi |
| Gno-compatible Wallet | Menyediakan alamat signer dan menandatangani transaksi; private key tetap di wallet |
| Go REST API | Menyediakan endpoint, validasi input, menyajikan metadata, membaca realm, dan menyiapkan data transaksi |
| PostgreSQL | Menyimpan profil, metadata gambar/kategori, referensi QR, dan catatan pemantauan transaksi |
| Gno RPC dan Realm | RPC membawa query/transaksi; Realm menyimpan state authoritative event, kapasitas, ownership, otorisasi, dan status tiket |
| Transaction Monitor / Indexer | Memantau hasil transaksi dan memperbarui catatan off-chain; tidak menentukan status tiket |

### Alur baca dan tulis
1. Web meminta daftar/detail event atau tiket melalui API. API mengambil state yang authoritative dari Realm dan menggabungkan metadata yang diperlukan dari PostgreSQL.
2. Untuk CreateEvent, ClaimTicket, perubahan event, dan CheckIn, API dapat menyiapkan data pemanggilan, tetapi wallet pengguna menandatangani dan mengirim transaksi langsung ke Gno RPC.
3. API/monitor melacak transaction hash. Setelah konfirmasi, web membaca ulang state Realm; respons API awal seperti PENDING_SIGNATURE atau PENDING tidak dianggap sebagai hasil final.
4. Saat check-in, Gate Staff memindai QR untuk mendapatkan ticket ID. Pemilik tiket menandatangani CheckIn. Realm memeriksa signer, kepemilikan, status, dan aturan event dalam satu transisi state.
5. PostgreSQL dapat dibangun ulang atau direkonsiliasi dari data chain dan metadata. Kegagalannya tidak boleh mengubah keputusan valid/used pada tiket.

### Batas kepercayaan
- Wallet adalah satu-satunya tempat signing dilakukan; backend tidak menyimpan atau memakai private key pengguna.
- Alamat wallet dari request hanya data masukan. Otorisasi ditentukan dari signer runtime Gno.
- PostgreSQL dan respons HTTP bukan sumber kebenaran untuk ownership, kapasitas, atau check-in.
- QR hanya membawa referensi event/tiket dan tidak memberi otorisasi check-in.

## Referensi Desain UI
- Referensi utama: [Hallmark Piste — Col Blanc](https://www.usehallmark.com/themes/piste/).
- Referensi lokal: folder docs/design/ dengan screenshot image.png, image2.png, dan image3.png.
- Gunakan keduanya sebagai arah visual untuk TavernPass, bukan sebagai spesifikasi konten atau aset yang harus disalin.
- Arah visual yang terlihat: palet cobalt blue, off-white, dan hitam; tipografi display condensed yang tebal untuk headline; fotografi hero berukuran besar; layout editorial dengan ruang lapang; garis/border tegas; CTA biru yang kontras; serta blok statistik dan langkah yang mudah dipindai.
- Adaptasikan motif tersebut ke konteks event dan ticketing TavernPass. Gunakan foto event/venue yang relevan, hierarki informasi event yang jelas, dan CTA untuk menjelajah, klaim tiket, atau check-in. Jangan mempertahankan nama, teks, foto ski, maupun alur booking milik Col Blanc.
- Terapkan responsif untuk mobile, keyboard navigation, focus state yang terlihat, dan kontras teks/CTA yang memadai.
- Jika ada file DESIGN.md atau design.md lain pada implementasi, selaraskan token warna, tipografi, spacing, radius, dan komponen dengan referensi ini sebelum membangun UI.

## Model Data
On-chain:
- Event: id, name, description, organizer address, venue, startAt/endAt int64, capacity/ticketCount int, active bool.
- Ticket: id, eventID, owner address, status, issuedAt/checkedInAt int64.
- GateStaff: eventID, wallet address, active bool.

Off-chain PostgreSQL:
- users: UUID, wallet_address, display_name, created_at.
- event_metadata: event_id, image_url, category, social_links JSONB, created_at.
- ticket_metadata: ticket_id, qr_reference, tx_hash, created_at.
- transaction_records: UUID, tx_hash, wallet_address, action, entity_id, status, created_at.

Status tiket tetap dibaca dari blockchain saat DB gagal; metadata direkonsiliasi terhadap chain.

## Desain Gno Realm
Realm: gno.land/r/<organizer-address>/tavernpass; satu realm utama untuk MVP.
Modul: event.gno, ticket.gno, access.gno, checkin.gno, render.gno, tavernpass_test.gno.
Fungsi: CreateEvent, UpdateEvent, SetEventStatus, ClaimTicket, GetEvent, GetTicket, GetTicketsByOwner, AuthorizeGateStaff, RevokeGateStaff, CheckIn.

Aturan: ID unik; kapasitas > 0; start < end; hanya organizer mengubah event; event nonaktif/di luar periode klaim menolak klaim; satu tiket per wallet/event; tiket tidak melebihi kapasitas. CheckIn perlu tiket VALID, event aktif/periode sesuai, signer pemilik; transisi VALID → USED atomik. Ambil signer dari runtime Gno, bukan input klien.

Pseudocode ClaimTicket:
    caller := unsafe.OriginCaller()
    event := getEvent(eventID)
    if !event.Active { panic("event is inactive") }
    if event.TicketCount >= event.Capacity { panic("event is sold out") }
    if hasClaimed(eventID, caller) { panic("wallet already owns a ticket") }
    ticketID := generateTicketID(eventID, caller)
    saveTicket(Ticket{ID: ticketID, EventID: eventID, Owner: caller, Status: "VALID"})
    event.TicketCount++

Pseudocode CheckIn:
    caller := unsafe.OriginCaller()
    ticket := getTicket(ticketID)
    if ticket.Owner != caller { panic("unauthorized ticket owner") }
    if ticket.Status != "VALID" { panic("ticket is not valid") }
    ticket.Status = "USED"
    ticket.CheckedInAt = currentTimestamp()

Pseudocode ilustratif; sesuaikan helper dengan API Gno yang tersedia.

## Integrasi Wallet dan Check-in
Scanner membaca Ticket ID; sistem mengambil status/pemilik dari realm; pemilik menandatangani CheckIn; Gno memvalidasi signer/status/event; aplikasi membaca state setelah transaksi terkonfirmasi. Gate Staff hanya scanner/pemicu. Check-in memerlukan wallet pemilik dan dapat memerlukan GNOT untuk gas/storage deposit.

## REST API
Prefix /api/v1. API tidak boleh memalsukan identitas atau menandatangani atas nama pengguna. Frontend meminta wallet signing; backend menerima/memantau transaksi.
- Auth: POST /auth/nonce, POST /auth/verify, GET /users/me. Nonce sekali pakai + expiry.
- Events: GET /events, GET /events/:id, POST /events, PUT /events/:id, PATCH /events/:id/status, GET /events/:id/tickets, GET /events/:id/statistics.
- Tickets: POST /tickets/claim, GET /tickets/:id, GET /tickets/my, GET /tickets/:id/qr, POST /tickets/verify.
- Check-in: POST /checkin/scan, POST /checkin/prepare, POST /checkin/submit, GET /checkin/:ticketId/status.
- Staff: POST /events/:id/staff, GET /events/:id/staff, DELETE /events/:id/staff/:wallet.

Respons error: { "success": false, "error": { "code": "TICKET_ALREADY_USED", "message": "This ticket has already been used." } }
Kode/status: INVALID_WALLET 400; EVENT_NOT_FOUND 404; EVENT_SOLD_OUT 409; TICKET_NOT_FOUND 404; TICKET_ALREADY_USED 409; TICKET_CANCELLED 409; UNAUTHORIZED_OWNER 403; UNAUTHORIZED_STAFF 403; TRANSACTION_FAILED 422; BLOCKCHAIN_UNAVAILABLE 503.

Transaksi: frontend menyiapkan call; wallet tanda tangan dan mengirim ke Gno RPC; frontend mendapat tx hash; backend/indexer memantau; frontend membaca state terbaru. Confirmed transaction authoritative. Buktikan dengan gnokey dan gnodev sebelum integrasi wallet browser.

QR payload: { "version": 1, "eventId": "evt_001", "ticketId": "tkt_001" }. QR hanya referensi. Event POST dapat merespons PENDING_SIGNATURE; belum on-chain hingga transaksi confirmed. Check-in scan hanya pemeriksaan awal; hasil final perlu transaksi confirmed.

## Keamanan dan Konfigurasi
Mitigasi: QR screenshot → signature pemilik; ID ganda → ID unik; double check-in → transisi atomik; organizer palsu → verifikasi signer; staff → otorisasi on-chain; replay → nonce/expiry; manipulasi API/DB → chain authoritative dan rekonsiliasi; impersonasi → verifikasi signature/runtime signer.

Jangan commit private key/mnemonic/credential. Hindari check-in berbasis baca-lalu-tulis DB karena race condition. Gno dapat memerlukan GNOT untuk gas dan storage.

Contoh .env.example:
    NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1
    APP_ENV=development
    PORT=8080
    DATABASE_URL=postgres://user:password@localhost:5432/tavernpass
    GNO_CHAIN_ID=onyx-1
    GNO_RPC_URL=https://rpc.onyx.testnets.gno.land:443
    GNO_REALM_PATH=
    APP_URL=http://localhost:3000

## Rencana Implementasi
- M1 Foundation: TP-001 monorepo; 002 Next.js; 003 Go/Gin; 004 PostgreSQL; 005 Docker Compose; 006 Gno CLI; 007 dokumentasi.
- M2 Contract: 008/009 Event/Ticket; 010 CreateEvent; 011 ClaimTicket; 012 ownership; 013 CheckIn; 014 kapasitas; 015 unit tests; 016 local devnet.
- M3 Backend: 017 routing; 018 event; 019 ticket; 020 QR; 021 Gno RPC; 022 tracking; 023 check-in; 024 errors.
- M4 Frontend: 025 landing; 026 wallet; 027 form/dashboard; 028 event detail; 029 claim; 030 QR; 031 scanner; 032 hasil.
- M5 Submission: 033 integrasi; 034 signing; 035 ownership; 036 duplicate rejection; 037 Onyx deploy; 038 web/API deploy; 039 README; 040 demo video.

## Pengujian dan Definition of Done
Unit: create event, duplicate ID, claim, kapasitas, claim ganda, wallet salah, check-in valid, check-in ulang. Integrasi: transaksi confirmed dan state terbaca benar. E2E: organizer membuat event, attendee claim/check-in, QR USED ditolak.

Demo kapasitas 2: organizer membuat event; Wallet A/B claim; C ditolak; A check-in menjadi USED; check-in ulang ditolak. Bukti melalui state realm. Task selesai bila implementasi masuk repo, build tanpa error, unit test relevan lolos, integrasi aman, dan dokumen diperbarui saat API/kontrak berubah.
