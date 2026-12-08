# TavernPass

One ticket. One owner. One entry.

TavernPass is an event ticketing MVP built around Gno.land. The realm is authoritative for event capacity, ticket ownership, and check-in status. A QR code is only a ticket reference; only the ticket owner can sign check-in.

## Workspace

- apps/web: Next.js event directory, event detail, organizer dashboard and form, ticket view, and gate scanner
- apps/api: Go/Gin read API for Gno realm state
- r/tavernpass: Gno realm for events, tickets, capacity, and check-in
- packages/shared: shared TypeScript event and ticket types

The realm source lives in `r/tavernpass`. Its `gnomod.toml` defaults to `gno.land/r/dev/tavernpass` for local development. Before deploying to Onyx, replace `dev` with the deployer's Gno address and set that full package path in GNO_REALM_PATH and NEXT_PUBLIC_GNO_REALM_PATH.

## Architecture

```mermaid
flowchart LR
    People["Attendee, organizer, gate staff"] --> Web["Next.js web app"]
    Web -->|"Read requests"| API["Go REST API"]
    API -->|"vm/qrender"| RPC["Gno RPC"]
    RPC --> Realm["TavernPass Gno Realm"]
    Web -->|"Prepare transaction link"| Wallet["GnoConnect-compatible wallet"]
    Wallet -->|"Signed transaction"| RPC
```

The realm owns event and ticket state. The API reads that state through Gno RPC. Wallet calls prepare transactions for users to review and sign. The MVP has no database service.

## Local setup

Requirements: Node.js 22+, npm 10+, and Go 1.25+. Docker Compose and a database are not required.

Install web dependencies from the repository root:

    npm install

Copy apps/web/.env.example to apps/web/.env.local for Next.js. Set API environment variables from apps/api/.env.example in the API process. Set GNO_REALM_PATH and NEXT_PUBLIC_GNO_REALM_PATH after the realm is available.

### Run the realm locally

When using the prebuilt Gno binaries, set GNOROOT to a checkout of the matching Gno release so gnodev can load its standard library. For the v1.8.1 toolchain:

    git clone --depth 1 --branch v1.8.1 https://github.com/gnolang/gno.git "$HOME/gno-v1.8.1"
    export PATH="$HOME/.gno/bin:$PATH"
    export GNOROOT="$HOME/gno-v1.8.1"
    cd r/tavernpass
    gnodev .

Start the API in a second PowerShell terminal:

    $env:GNO_RPC_URL = "https://rpc.onyx.testnets.gno.land:443"
    $env:GNO_REALM_PATH = "gno.land/r/<deployer-address>/tavernpass"
    $env:APP_URL = "http://localhost:3000"
    cd apps/api
    go run ./cmd/server

Start the web app from the repository root:

    npm run dev

The API exposes GET /healthz, GET /api/v1/events, GET /api/v1/events/:id, GET /api/v1/organizers/:wallet/events, GET /api/v1/events/:id/statistics, GET /api/v1/wallets/:wallet/tickets, GET /api/v1/tickets/:id, and POST /api/v1/checkin/scan. Event, ticket, and statistics reads come from vm/qrender on the configured realm. If the realm is not configured or the RPC is unavailable, the API returns a service error instead of presenting fabricated records.

Run the web app and API as local processes using the commands above. Both read authoritative event and ticket state from the configured Gno realm.

## Wallet flow

Organizer and attendee actions use GnoConnect transaction links. The wallet reviews and signs each call. A transaction link only prepares a call; the app treats the event or ticket state as final only after it can read the confirmed state from Gno.land.

```mermaid
flowchart LR
    A[Isi detail acara] --> B[Periksa transaksi di wallet]
    B --> C{Setujui?}
    C -->|Ya| D[Acara tercatat di Gno.land]
    C -->|Tidak| E[Acara belum dibuat]
```

### Klaim tiket

```mermaid
flowchart LR
    A[Pilih acara] --> B[Ajukan klaim lewat wallet]
    B --> C{Kapasitas masih tersedia?}
    C -->|Ya| D[Tiket tersimpan untuk wallet]
    C -->|Tidak| E[Klaim ditolak]
```

### Check-in

```mermaid
flowchart LR
    A[Petugas memindai QR] --> B[Sistem memeriksa tiket]
    B --> C{Tiket valid dan acara berlangsung?}
    C -->|Tidak| D[Check-in tidak dapat dilakukan]
    C -->|Ya| E[Pemilik menyetujui lewat wallet]
    E --> F{Transaksi berhasil?}
    F -->|Ya| G[Tiket ditandai USED]
    F -->|Tidak| H[Tiket tetap belum digunakan]
```

The organizer dashboard reads organizer events and ticket statistics from the realm. Event status changes also require a wallet call. Ticket QR data contains only the version, event ID, and ticket ID; scanning is a lookup, not authorization. The realm checks the owner, event time window, and one-time-use status when it processes CheckIn.

## Current limits

The Gno toolchain is installed separately from this repository. The realm now loads under local gnodev v1.8.1 when GNOROOT points to the matching source checkout; Onyx deployment and full transaction-flow validation remain outstanding. The MVP has no database or transaction indexer; add one only if search and analytics needs outgrow direct realm reads. Wallet connection state is not integrated, and wallet actions require user approval; transaction confirmation is not tracked by the app.

No private keys, mnemonics, or wallet credentials belong in this repository.

