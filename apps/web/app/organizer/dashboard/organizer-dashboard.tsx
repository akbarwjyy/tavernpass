"use client";

import { FormEvent, useState } from "react";
import type { EventRecord, EventStatistics } from "@tavernpass/shared";
import { readEventStatistics, readOrganizerEvents, realmCallLink } from "../../../lib/realm";

type ManagedEvent = { event: EventRecord; statistics: EventStatistics | null };

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" })
    .format(new Date(timestamp * 1000));
}

export default function OrganizerDashboard() {
  const [wallet, setWallet] = useState("");
  const [events, setEvents] = useState<ManagedEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  async function loadDashboard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    setLoaded(false);
    try {
      const records = await readOrganizerEvents(wallet.trim());
      const managed = await Promise.all(records.map(async (record) => {
        try {
          return { event: record, statistics: await readEventStatistics(record.id) };
        } catch {
          return { event: record, statistics: null };
        }
      }));
      setEvents(managed);
      setLoaded(true);
    } catch (cause) {
      setEvents([]);
      setError(cause instanceof Error ? cause.message : "Organizer events could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="organizer-page dashboard-page">
      <header className="page-topbar">
        <a className="wordmark" href="/">TAVERN<span>PASS</span></a>
        <a className="back-link" href="/organizer">Create an event</a>
      </header>
      <section className="dashboard-intro">
        <p className="eyebrow">Organizer workspace / On-chain records</p>
        <h1>Your events,<br />as the chain sees them.</h1>
        <p>Enter the organizer wallet address to read its public events and ticket counts from the TavernPass realm.</p>
      </section>

      <form className="wallet-lookup" onSubmit={loadDashboard}>
        <label className="form-field">
          <span>Organizer wallet address</span>
          <input value={wallet} onChange={(event) => setWallet(event.target.value)} autoComplete="off" spellCheck={false} placeholder="g1..." required />
        </label>
        <button className="button button-blue" type="submit" disabled={loading}>
          {loading ? "Reading realm…" : "Load dashboard"}
        </button>
      </form>

      {error && <p className="dashboard-message dashboard-error" role="alert">{error}</p>}
      {loading && <p className="dashboard-message" role="status">Reading organizer events from Gno.land…</p>}
      {loaded && events.length === 0 && (
        <section className="dashboard-empty">
          <p className="eyebrow">No events found</p>
          <h2>This wallet has no TavernPass events.</h2>
          <p>Check the address or create an event with this wallet.</p>
          <a className="button button-dark" href="/organizer">Create an event</a>
        </section>
      )}
      {events.length > 0 && (
        <section className="managed-events" aria-label="Organizer events">
          {events.map(({ event, statistics }) => (
            <article className="managed-event" key={event.id}>
              <div className="managed-event-heading">
                <div>
                  <p className="eyebrow">{event.active ? "Published" : "Paused"} / {event.id}</p>
                  <h2>{event.name}</h2>
                  <p className="managed-event-time">{formatDate(event.startAt)} · {event.venue}</p>
                </div>
                <a className="text-link" href={`/events/${encodeURIComponent(event.id)}`}>View event</a>
              </div>
              {statistics ? (
                <dl className="event-stat-grid">
                  <div><dt>Tickets issued</dt><dd>{statistics.issued}<span> / {statistics.capacity}</span></dd></div>
                  <div><dt>Available</dt><dd>{statistics.remaining}</dd></div>
                  <div><dt>Valid</dt><dd>{statistics.valid}</dd></div>
                  <div><dt>Checked in</dt><dd>{statistics.used}</dd></div>
                  <div><dt>Cancelled</dt><dd>{statistics.cancelled}</dd></div>
                </dl>
              ) : (
                <p className="stats-unavailable">Ticket statistics could not be read. Retry after checking the realm connection.</p>
              )}
              <div className="managed-event-actions">
                <a className="button button-dark" href={realmCallLink("SetEventStatus", [event.id, String(!event.active)])}>
                  {event.active ? "Pause event in wallet" : "Publish event in wallet"}
                </a>
                <span>Changes take effect only after wallet approval and chain confirmation.</span>
              </div>
            </article>
          ))}
        </section>
      )}
      <p className="dashboard-footnote">Statistics come from realm state. Organizer controls prepare a wallet call; this page does not sign transactions.</p>
    </main>
  );
}
