"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { EventRecord } from "@tavernpass/shared";
import { readEvents } from "../lib/realm";
import "./event-directory.css";

function eventDate(timestamp: number) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(timestamp * 1000));
}

export default function EventDirectory() {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    readEvents()
      .then((records) => {
        if (active) setEvents(records);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not read events from Gno.land.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  if (loading) {
    return <p className="directory-state" role="status">Reading events from Gno.land...</p>;
  }

  if (error) {
    return (
      <div className="directory-state directory-state-error" role="alert">
        <h3>Events could not be loaded.</h3>
        <p>{error}</p>
        <p>Check the network connection and NEXT_PUBLIC_GNO_REALM_PATH configuration.</p>
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="empty-state">
        <span className="empty-state-index">Event directory</span>
        <div>
          <h3>No public events are available.</h3>
          <p>When an organizer publishes an active event, it will appear here.</p>
        </div>
        <Link href="/organizer" className="text-link">Planning an event?</Link>
      </div>
    );
  }

  return (
    <ul className="event-list" aria-label="Public events">
      {events.map((event) => (
        <li className="event-row" key={event.id}>
          <div className="event-date">{eventDate(event.startAt)}</div>
          <div className="event-main">
            <h3><Link href={"/events/" + encodeURIComponent(event.id)}>{event.name}</Link></h3>
            <p>{event.venue}</p>
          </div>
          <p className="event-capacity">
            {event.capacity - event.ticketCount} of {event.capacity} tickets left
          </p>
          <Link className="event-open" href={"/events/" + encodeURIComponent(event.id)}>
            Event details
          </Link>
        </li>
      ))}
    </ul>
  );
}
