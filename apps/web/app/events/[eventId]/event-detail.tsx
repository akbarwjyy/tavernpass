"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { EventRecord } from "@tavernpass/shared";
import { readEvent, realmCallLink } from "../../../lib/realm";

function eventDate(timestamp: number) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(timestamp * 1000));
}

export default function EventDetail({ eventId }: { eventId: string }) {
  const [event, setEvent] = useState<EventRecord | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    readEvent(eventId)
      .then((record) => {
        if (active) setEvent(record);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not read this event from Gno.land.");
        }
      });
    return () => { active = false; };
  }, [eventId]);

  if (error) {
    return (
      <main className="detail-page">
        <a className="wordmark" href="/">TAVERN<span>PASS</span></a>
        <section className="detail-state" role="alert">
          <p className="eyebrow">Event details</p>
          <h1>Event unavailable.</h1>
          <p>{error}</p>
          <Link className="button button-blue" href="/">Return to events</Link>
        </section>
      </main>
    );
  }

  if (!event) {
    return (
      <main className="detail-page">
        <a className="wordmark" href="/">TAVERN<span>PASS</span></a>
        <p className="directory-state" role="status">Reading event from Gno.land...</p>
      </main>
    );
  }

  const remaining = Math.max(event.capacity - event.ticketCount, 0);
  const claimIsOpen =
    event.active &&
    remaining > 0 &&
    event.startAt > Math.floor(Date.now() / 1000);
  const claimLink = realmCallLink("ClaimTicket", [event.id]);

  return (
    <main className="detail-page">
      <header className="page-topbar">
        <a className="wordmark" href="/">TAVERN<span>PASS</span></a>
        <Link className="back-link" href="/">All events</Link>
      </header>
      <article className="event-detail">
        <p className="eyebrow">Public event</p>
        <h1>{event.name}</h1>
        <div className="event-detail-grid">
          <div>
            <p className="event-detail-label">When</p>
            <p>{eventDate(event.startAt)}</p>
          </div>
          <div>
            <p className="event-detail-label">Where</p>
            <p>{event.venue}</p>
          </div>
          <div>
            <p className="event-detail-label">Availability</p>
            <p>{remaining} of {event.capacity} tickets left</p>
          </div>
        </div>
        {event.description && <p className="event-description">{event.description}</p>}
        {claimIsOpen ? (
          <div className="claim-panel">
            <p>A confirmed claim assigns one ticket to the wallet that signs.</p>
            <a className="button button-blue" href={claimLink}>Claim a free ticket</a>
            <p className="form-disclaimer">
              Your wallet will review the transaction. A claim is complete only after the chain confirms it.
            </p>
          </div>
        ) : (
          <p className="event-closed" role="status">
            Ticket claims are closed for this event.
          </p>
        )}
      </article>
    </main>
  );
}
