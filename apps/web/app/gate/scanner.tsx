"use client";

import { BrowserQRCodeReader } from "@zxing/browser";
import type { IScannerControls } from "@zxing/browser";
import { FormEvent, useEffect, useRef, useState } from "react";
import type { EventRecord, TicketRecord } from "@tavernpass/shared";
import { scanTicket, realmCallLink } from "../../lib/realm";

type ScanInfo = {
  ticket: TicketRecord;
  event: EventRecord;
  checkInRequiresOwner: boolean;
};

export default function GateScanner() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const [ticketId, setTicketId] = useState("");
  const [info, setInfo] = useState<ScanInfo | null>(null);
  const [error, setError] = useState("");
  const [cameraError, setCameraError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => () => controlsRef.current?.stop(), []);

  async function startCamera() {
    setCameraError("");
    if (!videoRef.current) return;
    try {
      const reader = new BrowserQRCodeReader();
      let stop = () => {};
      const controls = await reader.decodeFromVideoDevice(
        undefined,
        videoRef.current,
        (result) => {
          if (!result) return;
          stop();
          controlsRef.current = null;
          setIsScanning(false);
          void usePayload(result.getText());
        },
      );
      stop = () => controls.stop();
      controlsRef.current = controls;
      setIsScanning(true);
    } catch (cause) {
      setCameraError(cause instanceof Error ? cause.message : "Camera access failed. Enter the ticket reference manually.");
    }
  }

  async function usePayload(value: string) {
    try {
      const payload = JSON.parse(value) as { version?: number; eventId?: string; ticketId?: string };
      if (payload.version !== 1 || !payload.eventId || !payload.ticketId) {
        throw new Error("This QR code is not a TavernPass ticket reference.");
      }
      setTicketId(payload.ticketId);
      await verify(payload.ticketId, payload.eventId);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not read this ticket reference.");
    }
  }

  async function verify(id: string, event: string) {
    setError("");
    setInfo(null);
    setLoading(true);
    try {
      setInfo(await scanTicket(id, event));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Ticket verification failed.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const id = String(formData.get("ticketId") ?? "").trim();
    setTicketId(id);
    void verify(id, "");
  }

  return (
    <section className="scanner-panel" aria-label="Ticket scanner">
      <div className="scanner-controls">
        <button className="button button-blue" type="button" onClick={startCamera}>Start camera</button>
        {isScanning && (
          <button className="button button-outline" type="button" onClick={() => {
            controlsRef.current?.stop();
            controlsRef.current = null;
            setIsScanning(false);
          }}>Stop camera</button>
        )}
      </div>
      <video className="scanner-video" ref={videoRef} muted playsInline aria-label="Camera view for scanning a ticket QR code" />
      {cameraError && <p className="form-feedback form-feedback-error" role="alert">{cameraError}</p>}
      <form className="lookup-form" onSubmit={handleSubmit}>
        <label className="form-field">
          <span>Or enter a ticket reference</span>
          <input name="ticketId" value={ticketId} onChange={(event) => setTicketId(event.target.value)} autoComplete="off" required />
        </label>
        <button className="button button-blue" type="submit">Verify ticket</button>
      </form>
      {loading && <p className="directory-state" role="status">Checking the ticket on Gno.land...</p>}
      {error && <p className="form-feedback form-feedback-error" role="alert">{error}</p>}
      {info && (
        <div className="scan-result" role="status">
          <p className="eyebrow">Chain status: {info.ticket.status}</p>
          <h2>{info.event.name}</h2>
          <p>{info.event.venue}</p>
          <p>Ticket owner: <strong>{info.ticket.owner}</strong></p>
          {info.ticket.status === "VALID" && info.event.active && Math.floor(Date.now() / 1000) >= info.event.startAt && Math.floor(Date.now() / 1000) <= info.event.endAt ? (
            <>
              <p>Ask the ticket owner to review and sign the check-in transaction.</p>
              <a className="button button-blue" href={realmCallLink("CheckIn", [info.ticket.id])}>
                Open owner approval
              </a>
            </>
          ) : info.ticket.status === "VALID" ? (
            <p>This ticket is valid. Wallet check-in is available during the event time.</p>
          ) : info.ticket.status === "USED" ? (
            <p>This ticket has already been checked in.</p>
          ) : (
            <p>This ticket was cancelled and cannot be used for entry.</p>
          )}
        </div>
      )}
    </section>
  );
}



