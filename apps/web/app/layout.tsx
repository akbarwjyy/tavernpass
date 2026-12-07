import type { Metadata } from "next";
import "./globals.css";

const gnoRpc =
  process.env.NEXT_PUBLIC_GNO_RPC_URL ??
  "https://rpc.onyx.testnets.gno.land:443";
const gnoChainId = process.env.NEXT_PUBLIC_GNO_CHAIN_ID ?? "onyx-1";

export const metadata: Metadata = {
  title: "TavernPass: One ticket. One owner. One entry.",
  description:
    "Discover events and claim a ticket tied to your wallet. Check-in is confirmed by the ticket owner on Gno.land.",
  other: {
    "gnoconnect:rpc": gnoRpc,
    "gnoconnect:chainid": gnoChainId,
    "gnoconnect:txdomains": "auto",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

