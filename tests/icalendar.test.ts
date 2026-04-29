import { describe, expect, it } from "vitest";
import { buildVevent } from "../src/calendar-providers/icalendar";
import { CalendarEventDraft } from "../src/domain/calendar";

describe("buildVevent", () => {
  it("generates scheduled VEVENT data", () => {
    const draft: CalendarEventDraft = {
      cardId: "card_123",
      title: "Example",
      timing: {
        kind: "scheduled",
        start: "2026-05-03T10:00:00+02:00",
        end: "2026-05-03T10:45:00+02:00",
        timezone: "Europe/Berlin"
      },
      description: "Line one\nLine two"
    };

    const vevent = buildVevent(draft, "card_123.ics", new Date("2026-05-01T00:00:00Z"));
    expect(vevent).toContain("BEGIN:VEVENT");
    expect(vevent).toContain("UID:card_123.ics");
    expect(vevent).toContain("DTSTART:20260503T080000Z");
    expect(vevent).toContain("DTEND:20260503T084500Z");
    expect(vevent).toContain("X-OBSIDIAN-CARD-ID:card_123");
    expect(vevent).toContain("DESCRIPTION:Line one\\nLine two");
  });

  it("generates all-day VEVENT data", () => {
    const draft: CalendarEventDraft = {
      cardId: "card_123",
      title: "Example",
      timing: {
        kind: "all-day",
        date: "2026-05-10",
        timezone: "Europe/Berlin"
      },
      description: "Description"
    };

    const vevent = buildVevent(draft, "card_123.ics", new Date("2026-05-01T00:00:00Z"));
    expect(vevent).toContain("DTSTART;VALUE=DATE:20260510");
    expect(vevent).toContain("DTEND;VALUE=DATE:20260511");
  });
});
