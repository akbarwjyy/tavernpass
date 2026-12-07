export type EventRecord = {
  id: string;
  name: string;
  description: string;
  venue: string;
  startAt: number;
  endAt: number;
  capacity: number;
  ticketCount: number;
  active: boolean;
};

export type EventStatistics = {
  eventId: string;
  capacity: number;
  issued: number;
  remaining: number;
  valid: number;
  used: number;
  cancelled: number;
};

export type TicketStatus = "VALID" | "USED" | "CANCELLED";

export type TicketRecord = {
  id: string;
  eventId: string;
  owner: string;
  status: TicketStatus;
  issuedAt: number;
  checkedInAt?: number;
};

export type ApiError = {
  success: false;
  error: { code: string; message: string };
};
