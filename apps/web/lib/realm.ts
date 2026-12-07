import type { EventRecord, EventStatistics, TicketRecord } from "@tavernpass/shared";

const apiUrl =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api/v1";

type APIResponse<T> = {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
};

async function get<T>(path: string): Promise<T> {
  const response = await fetch(apiUrl + path, { cache: "no-store" });
  const payload = (await response.json()) as APIResponse<T>;
  if (!response.ok || !payload.success || payload.data === undefined) {
    throw new Error(payload.error?.message ?? "TavernPass could not read the event data.");
  }
  return payload.data;
}

export function readEvents(): Promise<EventRecord[]> {
  return get<EventRecord[]>("/events");
}

export function readEvent(eventId: string): Promise<EventRecord> {
  return get<EventRecord>("/events/" + encodeURIComponent(eventId));
}

export function readOrganizerEvents(wallet: string): Promise<EventRecord[]> {
  return get<EventRecord[]>("/organizers/" + encodeURIComponent(wallet) + "/events");
}

export function readEventStatistics(eventId: string): Promise<EventStatistics> {
  return get<EventStatistics>("/events/" + encodeURIComponent(eventId) + "/statistics");
}

export function readOwnerTickets(wallet: string): Promise<TicketRecord[]> {
	return get<TicketRecord[]>("/wallets/" + encodeURIComponent(wallet) + "/tickets");
}

export function realmCallLink(functionName: string, args: string[]) {
  const realmPath = (process.env.NEXT_PUBLIC_GNO_REALM_PATH ?? "")
    .replace(/^https?:\/\/[^/]+/, "")
    .replace(/^gno\.land/, "")
    .replace(/\/+$/, "");
  const query = args
    .map((value, index) => "arg" + (index + 1) + "=" + encodeURIComponent(value))
    .join("&");

  return realmPath + "$help&func=" + encodeURIComponent(functionName) +
    (query ? "&" + query : "");
}

export type TicketInfo = {
  ticket: import("@tavernpass/shared").TicketRecord;
  event: EventRecord;
};

export function readTicket(ticketId: string): Promise<TicketInfo> {
  return get<TicketInfo>("/tickets/" + encodeURIComponent(ticketId));
}

export function scanTicket(ticketId: string, eventId: string): Promise<TicketInfo & { checkInRequiresOwner: boolean }> {
  return fetch(apiUrl + "/checkin/scan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ticketId, eventId }),
  }).then(async (response) => {
    const payload = (await response.json()) as APIResponse<TicketInfo & { checkInRequiresOwner: boolean }>;
    if (!response.ok || !payload.success || payload.data === undefined) {
      throw new Error(payload.error?.message ?? "Ticket verification failed.");
    }
    return payload.data;
  });
}
