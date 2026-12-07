# TavernPass

One ticket. One owner. One entry.

TavernPass is an event ticketing MVP built around Gno.land. The realm is authoritative for event capacity, ticket ownership, and check-in status. A QR code is only a ticket reference; only the ticket owner can sign check-in.

## Workspace

- apps/web: Next.js event directory, event detail, organizer dashboard and form, ticket view, and gate scanner
- apps/api: Go/Gin read API for Gno realm state
- blockchain/tavernpass: Gno realm for events, tickets, capacity, and check-in
- packages/shared: shared TypeScript event and ticket types
- infra: Docker Compose and PostgreSQL metadata schema
- docs: product, technical, and design direction

The realm package path contains a deployer address. Replace the placeholder in blockchain/tavernpass/gnomod.toml with the deployer's Gno address before running gnodev or deploying. Set the same full realm path in GNO_REALM_PATH and NEXT_PUBLIC_GNO_REALM_PATH.

## Architecture

```mermaid
flowchart LR
    People["Attendee, organizer, gate staff"] --> Web["Next.js web app"]
    Web -->|"Read requests"| API["Go REST API"]
    API -->|"vm/qrender"| RPC["Gno RPC"]
    RPC --> Realm["TavernPass Gno Realm"]
    Web -->|"Prepare transaction link"| Wallet["GnoConnect-compatible wallet"]
    Wallet -->|"Signed transaction"| RPC
    Web -.->|"Schema exists; API persistence not connected"| DB[("PostgreSQL")]
```

The realm owns event and ticket state. The API reads that state through Gno RPC. Wallet calls prepare transactions for users to review and sign. PostgreSQL currently contains only the initial metadata schema.

## Local setup

Requirements: Node.js 22+, npm 10+, Go 1.25+. Docker is optional.

Install web dependencies from the repository root:

    npm install

Copy .env.example to .env for Docker Compose and apps/web/.env.example to apps/web/.env.local for Next.js. Set GNO_REALM_PATH and NEXT_PUBLIC_GNO_REALM_PATH after the realm is available.

Start the API in a second PowerShell terminal:

    $env:GNO_RPC_URL = "https://rpc.onyx.testnets.gno.land:443"
    $env:GNO_REALM_PATH = "gno.land/r/<deployer-address>/tavernpass"
    $env:APP_URL = "http://localhost:3000"
    cd apps/api
    go run ./cmd/server

Start the web app from the repository root:

    npm run dev

The API exposes GET /healthz, GET /api/v1/events, GET /api/v1/events/:id, GET /api/v1/organizers/:wallet/events, GET /api/v1/events/:id/statistics, GET /api/v1/wallets/:wallet/tickets, GET /api/v1/tickets/:id, and POST /api/v1/checkin/scan. Event, ticket, and statistics reads come from vm/qrender on the configured realm. If the realm is not configured or the RPC is unavailable, the API returns a service error instead of presenting fabricated records.

Start the stack with docker compose -f infra/docker-compose.yml up --build. The initial PostgreSQL metadata schema is present; event and ticket metadata persistence is not yet connected to the API.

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

The realm path is a deployment placeholder. A Gno CLI is not bundled here, so realm formatting, local devnet execution, and Onyx deployment have not been completed. PostgreSQL metadata persistence, transaction indexing, and wallet connection state are not connected yet. Wallet actions are prepared as GnoConnect links and require user approval; transaction confirmation is not tracked by the app.

No private keys, mnemonics, or wallet credentials belong in this repository.

