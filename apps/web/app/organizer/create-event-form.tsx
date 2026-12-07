"use client";

import { FormEvent, useState } from "react";

type PreparedEvent = {
  id: string;
  transactionUrl: string;
};

function realmTransactionUrl(
  realmPath: string,
  eventId: string,
  name: string,
  description: string,
  venue: string,
  startAt: number,
  endAt: number,
  capacity: number,
) {
  const normalizedPath = realmPath
    .trim()
    .replace(/^https?:\/\/[^/]+/, "")
    .replace(/^gno\.land/, "")
    .replace(/\/+$/, "");

  const args = [
    eventId,
    name,
    description,
    venue,
    String(startAt),
    String(endAt),
    String(capacity),
  ];

  const query = args
    .map((value, index) => "arg" + (index + 1) + "=" + encodeURIComponent(value))
    .join("&");

  return normalizedPath + "$help&func=CreateEvent&" + query;
}

export default function CreateEventForm() {
  const [prepared, setPrepared] = useState<PreparedEvent | null>(null);
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPrepared(null);

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const venue = String(formData.get("venue") ?? "").trim();
    const startValue = String(formData.get("startAt") ?? "");
    const endValue = String(formData.get("endAt") ?? "");
    const capacity = Number(formData.get("capacity"));
    const startAt = Math.floor(new Date(startValue).getTime() / 1000);
    const endAt = Math.floor(new Date(endValue).getTime() / 1000);
    const realmPath = process.env.NEXT_PUBLIC_GNO_REALM_PATH ?? "";

    if (!Number.isFinite(startAt) || startAt <= Math.floor(Date.now() / 1000)) {
      setError("Choose a start time in the future.");
      return;
    }
    if (!Number.isFinite(endAt) || endAt <= startAt) {
      setError("The end time must be after the start time.");
      return;
    }
    if (!Number.isSafeInteger(capacity) || capacity < 1) {
      setError("Capacity must be a whole number greater than zero.");
      return;
    }
    if (!realmPath.trim()) {
      setError("Set NEXT_PUBLIC_GNO_REALM_PATH to your deployed TavernPass realm before preparing a transaction.");
      return;
    }

    const slug = name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 32);
    const eventId = "evt-" + (slug || "gathering") + "-" + crypto.randomUUID().slice(0, 8);
    const transactionUrl = realmTransactionUrl(
      realmPath,
      eventId,
      name,
      description,
      venue,
      startAt,
      endAt,
      capacity,
    );
    setPrepared({ id: eventId, transactionUrl });
  }

  return (
    <form className="event-form" onSubmit={handleSubmit}>
      <div className="form-heading">
        <p className="eyebrow">Event details</p>
        <p>Fields marked required must be filled before your wallet can review the call.</p>
      </div>

      <label className="form-field">
        <span>Event name <span aria-hidden="true">*</span></span>
        <input name="name" autoComplete="off" maxLength={100} required />
      </label>

      <label className="form-field">
        <span>Venue <span aria-hidden="true">*</span></span>
        <input name="venue" autoComplete="street-address" maxLength={160} required />
      </label>

      <label className="form-field">
        <span>Description</span>
        <textarea name="description" rows={4} maxLength={2000} />
      </label>

      <div className="form-grid">
        <label className="form-field">
          <span>Starts <span aria-hidden="true">*</span></span>
          <input name="startAt" type="datetime-local" required />
        </label>
        <label className="form-field">
          <span>Ends <span aria-hidden="true">*</span></span>
          <input name="endAt" type="datetime-local" required />
        </label>
      </div>

      <label className="form-field form-field-capacity">
        <span>Ticket capacity <span aria-hidden="true">*</span></span>
        <input name="capacity" type="number" min="1" step="1" inputMode="numeric" required />
      </label>

      <button className="button button-blue" type="submit">Prepare wallet transaction</button>

      {error && (
        <p className="form-feedback form-feedback-error" role="alert">{error}</p>
      )}

      {prepared && (
        <div className="form-feedback form-feedback-ready" role="status">
          <p className="eyebrow">Ready for wallet review</p>
          <p>Event reference: <strong>{prepared.id}</strong></p>
          <a className="button button-dark" href={prepared.transactionUrl}>
            Continue to wallet
          </a>
          <p className="form-disclaimer">
            The event is not published until your wallet signs and the chain confirms it.
          </p>
        </div>
      )}
    </form>
  );
}
