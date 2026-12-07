"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import type { TicketRecord } from "@tavernpass/shared";
import { readOwnerTickets } from "../../lib/realm";

export default function TicketLookup() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [wallet, setWallet] = useState("");
  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [loading, setLoading] = useState(false);

  async function findWalletTickets(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      setTickets(await readOwnerTickets(wallet.trim()));
    } catch (cause) {
      setTickets([]);
      setError(cause instanceof Error ? cause.message : "Tickets could not be read from Gno.land.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const ticketId = String(formData.get("ticketId") ?? "").trim();
    if (!/^[a-zA-Z0-9_-]{1,180}$/.test(ticketId)) {
      setError("Enter the ticket reference from your wallet transaction.");
      return;
    }
    router.push("/tickets/" + encodeURIComponent(ticketId));
  }

  return (
    <>
      <form className="lookup-form" onSubmit={findWalletTickets}>
        <label className="form-field">
          <span>Wallet address</span>
          <input value={wallet} onChange={(event) => setWallet(event.target.value)} autoComplete="off" spellCheck={false} placeholder="g1..." required />
        </label>
        <button className="button button-blue" type="submit" disabled={loading}>{loading ? "Reading realm…" : "Find wallet tickets"}</button>
        {error && <p className="form-feedback form-feedback-error" role="alert">{error}</p>}
        {tickets.length > 0 && (
          <ul className="wallet-ticket-list" aria-label="Tickets for this wallet">
            {tickets.map((ticket) => (
              <li key={ticket.id}>
                <span><strong>{ticket.eventId}</strong><small>{ticket.status} · {ticket.id}</small></span>
                <a href={"/tickets/" + encodeURIComponent(ticket.id)}>Open ticket</a>
              </li>
            ))}
          </ul>
        )}
      </form>
      <form className="lookup-form ticket-reference-form" onSubmit={handleSubmit}>
        <p className="eyebrow">Ticket reference</p>
        <label className="form-field">
          <span>Open a specific ticket</span>
          <input name="ticketId" autoComplete="off" required />
        </label>
        <button className="button button-dark" type="submit">Open ticket</button>
      </form>
    </>
  );
}
