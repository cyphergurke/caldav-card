export type DonePolicy = "keep-event" | "delete-event" | "mark-event-done";
export type CancelledPolicy = "delete-event" | "mark-event-cancelled";

export interface CalDavSettings {
  readonly baseUrl: string;
  readonly username: string;
  readonly password: string;
  readonly defaultCalendarId: string;
}

export interface CalDavCardSettings {
  readonly cardFolderPath: string;
  readonly defaultTimezone: string;
  readonly caldav: CalDavSettings;
  readonly syncOnCardSave: boolean;
  readonly syncDebounceSeconds: number;
  readonly donePolicy: DonePolicy;
  readonly cancelledPolicy: CancelledPolicy;
}

export const DEFAULT_SETTINGS: CalDavCardSettings = {
  cardFolderPath: "Cards",
  defaultTimezone: "Europe/Berlin",
  caldav: {
    baseUrl: "",
    username: "",
    password: "",
    defaultCalendarId: ""
  },
  syncOnCardSave: false,
  syncDebounceSeconds: 5,
  donePolicy: "keep-event",
  cancelledPolicy: "delete-event"
};
