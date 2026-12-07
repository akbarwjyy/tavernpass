import type { Metadata } from "next";
import GateScanner from "./scanner";
import "../my-ticket/ticket.css";

export const metadata: Metadata = {
  title: "Gate scanner | TavernPass",
  description: "Scan a ticket reference and verify its state on Gno.land.",
};

export default function GatePage() {
  return (
    <main className="gate-page">
      <header className="page-topbar">
        <a className="wordmark" href="/">TAVERN<span>PASS</span></a>
        <a className="back-link" href="/">Event directory</a>
      </header>
      <section className="gate-intro">
        <p className="eyebrow">Gate staff</p>
        <h1>Check the ticket.<br />Let the owner sign.</h1>
        <p>A scan looks up ticket status. It does not authorize entry or mark a ticket used.</p>
      </section>
      <GateScanner />
    </main>
  );
}
