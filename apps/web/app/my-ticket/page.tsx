import type { Metadata } from "next";
import TicketLookup from "./ticket-lookup";
import "./ticket.css";

export const metadata: Metadata = {
  title: "Find your ticket | TavernPass",
  description: "Open a ticket recorded on Gno.land.",
};

export default function MyTicketPage() {
  return (
    <main className="ticket-page">
      <header className="page-topbar">
        <a className="wordmark" href="/">TAVERN<span>PASS</span></a>
        <a className="back-link" href="/">Event directory</a>
      </header>
      <section className="ticket-intro">
        <p className="eyebrow">Attendee access</p>
        <h1>Open your ticket.</h1>
        <p>Look up tickets indexed to a public wallet address or open a ticket by its reference.</p>
      </section>
      <TicketLookup />
    </main>
  );
}
