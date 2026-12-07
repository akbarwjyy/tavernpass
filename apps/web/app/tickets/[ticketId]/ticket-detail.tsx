"use client";

import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import type { EventRecord, TicketRecord } from "@tavernpass/shared";
import { readTicket, realmCallLink } from "../../../lib/realm";

type TicketInfo = { ticket: TicketRecord; event: EventRecord };

export default function TicketDetail({ ticketId }: { ticketId: string }) {
  const [info, setInfo] = useState<TicketInfo | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    readTicket(ticketId)
      .then((record) => { if (active) setInfo(record); })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not read the ticket from Gno.land.");
      });
    return () => { active = false; };
  }, [ticketId]);

  if (error) {
    return (
      <main className="ticket-detail-page">
        <header className="page-topbar">
          <a className="wordmark" href="/">TAVERN<span>PASS</span></a>
          <Link className="back-link" href="/my-ticket">Find another ticket</Link>
        </header>
        <section className="ticket-state" role="alert">
          <p className="eyebrow">Ticket lookup</p>
          <h1>Ticket unavailable.</h1>
          <p>{error}</p>
          <Link className="button button-blue" href="/my-ticket">Try another reference</Link>
        </section>
      </main>
    );
  }

  if (!info) {
    return (
      <main className="ticket-detail-page">
        <header className="page-topbar">
          <a className="wordmark" href="/">TAVERN<span>PASS</span></a>
          <Link className="back-link" href="/my-ticket">Find another ticket</Link>
        </header>
        <p className="directory-state" role="status">Reading ticket from Gno.land...</p>
      </main>
    );
  }

  const { ticket, event } = info;
  const qrPayload = JSON.stringify({ version: 1, eventId: ticket.eventId, ticketId: ticket.id });
  const statusClass = "ticket-status ticket-status-" + ticket.status.toLowerCase();
  const checkInLink = realmCallLink("CheckIn", [ticket.id]);
  const now = Math.floor(Date.now() / 1000);
  const checkInOpen = event.active && now >= event.startAt && now <= event.endAt;

  return (
    <main className="ticket-detail-page">
      <header className="page-topbar">
        <a className="wordmark" href="/">TAVERN<span>PASS</span></a>
        <Link className="back-link" href="/my-ticket">Find another ticket</Link>
      </header>
      <article className="ticket-detail">
        <div className="ticket-detail-heading">
          <div>
            <p className="eyebrow">TavernPass ticket</p>
            <h1>{event.name}</h1>
          </div>
          <span className={statusClass}>{ticket.status}</span>
        </div>
        <div className="ticket-facts">
          <div><p className="event-detail-label">Event time</p><p>{new Date(event.startAt * 1000).toLocaleString()}</p></div>
          <div><p className="event-detail-label">Venue</p><p>{event.venue}</p></div>
          <div><p className="event-detail-label">Ticket reference</p><p>{ticket.id}</p></div>
        </div>
        {ticket.status === "VALID" && (
          <>
            <div className="ticket-qr-panel">
              <QRCodeSVG value={qrPayload} size={220} title="Ticket QR reference" />
              <div>
                <p className="eyebrow">At the gate</p>
                <p>Show this code to Gate Staff. It identifies the ticket only. Your wallet must approve check-in.</p>
              </div>
            </div>
            {checkInOpen ? (
              <div className="ticket-actions">
                <a className="button button-blue" href={checkInLink}>Approve check-in with wallet</a>
                <Link className="text-link" href="/gate">Open gate scanner</Link>
              </div>
            ) : (
              <p className="event-closed" role="status">Wallet check-in is available during the event time.</p>
            )}
          </>
        )}
        {ticket.status === "USED" && (
          <p className="event-closed" role="status">This ticket has already been checked in.</p>
        )}
        {ticket.status === "CANCELLED" && (
          <p className="event-closed" role="status">This ticket was cancelled and cannot be used for entry.</p>
        )}
      </article>
    </main>
  );
}

