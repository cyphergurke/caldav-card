import { describe, expect, it } from "vitest";
import { Card } from "../src/domain/card";
import { validateCard } from "../src/diagnostics/validation";

describe("validateCard", () => {
  it("rejects invalid date fields and missing calendar settings", () => {
    const card: Card = {
      id: { value: "" },
      path: "Cards/broken.md",
      title: "",
      status: "today",
      dueDate: "2026-99-99",
      scheduled: {
        start: "2026-05-03T11:00:00+02:00",
        end: "2026-05-03T10:00:00+02:00",
        timezone: "Europe/Berlin"
      },
      tasks: [],
      calendar: {
        enabled: true,
        providerId: "",
        calendarId: "",
        remoteEventId: null,
        remoteEtag: null
      },
      contentHash: "hash"
    };

    expect(validateCard(card).map((error) => error.code)).toEqual([
      "missing-card-id",
      "missing-title",
      "invalid-due-date",
      "scheduled-end-before-start",
      "calendar-sync-missing-calendar-id",
      "calendar-sync-missing-provider"
    ]);
  });
});
