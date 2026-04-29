export type CardStatus =
  | "inbox"
  | "next"
  | "today"
  | "doing"
  | "waiting"
  | "done"
  | "cancelled";

export interface CardId {
  readonly value: string;
}

export interface CardTask {
  readonly id: string;
  readonly text: string;
  readonly completed: boolean;
}

export interface TimeRange {
  readonly start: string;
  readonly end: string;
  readonly timezone: string;
}

export interface CalendarSyncConfig {
  readonly enabled: boolean;
  readonly providerId: string;
  readonly calendarId: string;
  readonly remoteEventId: string | null;
  readonly remoteEtag: string | null;
}

export interface Card {
  readonly id: CardId;
  readonly path: string;
  readonly title: string;
  readonly status: CardStatus;
  readonly dueDate: string | null;
  readonly scheduled: TimeRange | null;
  readonly tasks: readonly CardTask[];
  readonly calendar: CalendarSyncConfig;
  readonly contentHash: string;
}

export const CARD_STATUSES: readonly CardStatus[] = [
  "inbox",
  "next",
  "today",
  "doing",
  "waiting",
  "done",
  "cancelled"
];

export function isCardStatus(value: string): value is CardStatus {
  return CARD_STATUSES.includes(value as CardStatus);
}
