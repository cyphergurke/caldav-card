export interface CalendarProviderCapabilities {
  readonly canListCalendars: boolean;
  readonly supportsEtags: boolean;
  readonly supportsDelete: boolean;
}

export type ProviderConnectionResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly message: string };

export interface RemoteCalendar {
  readonly id: string;
  readonly displayName: string;
  readonly url: string;
}

export interface RemoteEventReference {
  readonly providerId: string;
  readonly calendarId: string;
  readonly eventId: string;
  readonly etag: string | null;
}

export interface RemoteCalendarEvent {
  readonly reference: RemoteEventReference;
  readonly title: string;
  readonly raw: string;
}

export type CalendarEventTiming =
  | {
      readonly kind: "scheduled";
      readonly start: string;
      readonly end: string;
      readonly timezone: string;
    }
  | {
      readonly kind: "all-day";
      readonly date: string;
      readonly timezone: string;
    };

export interface CalendarEventDraft {
  readonly cardId: string;
  readonly title: string;
  readonly timing: CalendarEventTiming;
  readonly description: string;
}

export type ProviderHealth =
  | { readonly ok: true; readonly checkedAt: string }
  | { readonly ok: false; readonly checkedAt: string; readonly message: string };

export interface CalendarProvider {
  readonly id: string;
  readonly displayName: string;
  readonly capabilities: CalendarProviderCapabilities;
  connect(): Promise<ProviderConnectionResult>;
  listCalendars(): Promise<readonly RemoteCalendar[]>;
  getEvent(reference: RemoteEventReference): Promise<RemoteCalendarEvent | null>;
  createEvent(calendarId: string, draft: CalendarEventDraft): Promise<RemoteEventReference>;
  updateEvent(reference: RemoteEventReference, draft: CalendarEventDraft): Promise<RemoteEventReference>;
  deleteEvent(reference: RemoteEventReference): Promise<void>;
  healthCheck(): Promise<ProviderHealth>;
}
