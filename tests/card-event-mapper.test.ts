import { describe, expect, it } from "vitest";
import { Card } from "../src/domain/card";
import { mapCardToEventDraft } from "../src/sync-engine/card-event-mapper";

describe("mapCardToEventDraft", () => {
  it("maps scheduled cards to scheduled calendar drafts", () => {
    const card: Card = {
      id: { value: "card_123" },
      path: "Cards/example.md",
      title: "Example",
      status: "today",
      dueDate: null,
      scheduled: {
        start: "2026-05-03T10:00:00+02:00",
        end: "2026-05-03T10:45:00+02:00",
        timezone: "Europe/Berlin"
      },
      tasks: [{ id: "task_1", text: "First task", completed: false }],
      calendar: {
        enabled: true,
        providerId: "caldav",
        calendarId: "personal",
        remoteEventId: null,
        remoteEtag: null
      },
      contentHash: "hash"
    };

    const draft = mapCardToEventDraft(card, "Europe/Berlin");
    expect(draft?.timing.kind).toBe("scheduled");
    expect(draft?.description).toContain("Card ID: card_123");
    expect(draft?.description).toContain("- [ ] First task");
  });

  it("maps due-date-only cards to all-day calendar drafts", () => {
    const card: Card = {
      id: { value: "card_123" },
      path: "Cards/example.md",
      title: "Example",
      status: "today",
      dueDate: "2026-05-10",
      scheduled: null,
      tasks: [],
      calendar: {
        enabled: true,
        providerId: "caldav",
        calendarId: "personal",
        remoteEventId: null,
        remoteEtag: null
      },
      contentHash: "hash"
    };

    expect(mapCardToEventDraft(card, "Europe/Berlin")?.timing).toEqual({
      kind: "all-day",
      date: "2026-05-10",
      timezone: "Europe/Berlin"
    });
  });
});
