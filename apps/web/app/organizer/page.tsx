import type { Metadata } from "next";
import CreateEventForm from "./create-event-form";
import "./organizer.css";

export const metadata: Metadata = {
  title: "Create an event | TavernPass",
  description: "Prepare an on-chain TavernPass event for your wallet to sign.",
};

export default function OrganizerPage() {
  return (
    <main className="organizer-page">
      <header className="page-topbar">
        <a className="wordmark" href="/">TAVERN<span>PASS</span></a>
        <a className="back-link" href="/organizer/dashboard">Organizer dashboard</a>
      </header>
      <section className="organizer-page-intro">
        <p className="eyebrow">Organizer workspace</p>
        <h1>Put your event<br />on the chain.</h1>
        <p>
          Event details and capacity become public after your wallet confirms
          the transaction. Your wallet remains the event organizer.
        </p>
      </section>
      <CreateEventForm />
      <p className="organizer-page-footnote">
        Creating an event requires a connected Gno wallet and may require GNOT
        for network fees and storage.
      </p>
    </main>
  );
}
