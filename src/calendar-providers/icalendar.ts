import { CalendarEventDraft } from "../domain/calendar";

export function buildVevent(draft: CalendarEventDraft, uid: string, now: Date = new Date()): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Obsidian CalDAV Card//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${escapeText(uid)}`,
    `DTSTAMP:${formatUtcDateTime(now.toISOString())}`,
    `SUMMARY:${escapeText(draft.title)}`,
    `DESCRIPTION:${escapeText(draft.description)}`,
    `X-OBSIDIAN-CARD-ID:${escapeText(draft.cardId)}`
  ];

  if (draft.timing.kind === "scheduled") {
    lines.push(`DTSTART:${formatUtcDateTime(draft.timing.start)}`);
    lines.push(`DTEND:${formatUtcDateTime(draft.timing.end)}`);
  } else {
    lines.push(`DTSTART;VALUE=DATE:${draft.timing.date.replaceAll("-", "")}`);
    lines.push(`DTEND;VALUE=DATE:${addOneDay(draft.timing.date).replaceAll("-", "")}`);
  }

  lines.push("END:VEVENT", "END:VCALENDAR", "");
  return lines.join("\r\n");
}

export function eventIdFromCardId(cardId: string): string {
  return `${cardId}.ics`;
}

function formatUtcDateTime(value: string): string {
  return new Date(value).toISOString().replace(/[-:]/gu, "").replace(/\.\d{3}Z$/u, "Z");
}

function addOneDay(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + 1);
  return parsed.toISOString().slice(0, 10);
}

function escapeText(value: string): string {
  return value
    .replace(/\\/gu, "\\\\")
    .replace(/;/gu, "\\;")
    .replace(/,/gu, "\\,")
    .replace(/\r?\n/gu, "\\n");
}
