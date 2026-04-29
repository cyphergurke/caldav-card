import { Card } from "../domain/card";
import { CalendarEventDraft } from "../domain/calendar";

export function mapCardToEventDraft(card: Card, defaultTimezone: string): CalendarEventDraft | null {
  if (card.scheduled === null && card.dueDate === null) {
    return null;
  }

  return {
    cardId: card.id.value,
    title: card.title,
    timing:
      card.scheduled !== null
        ? {
            kind: "scheduled",
            start: card.scheduled.start,
            end: card.scheduled.end,
            timezone: card.scheduled.timezone
          }
        : {
            kind: "all-day",
            date: card.dueDate ?? "",
            timezone: defaultTimezone
          },
    description: buildDescription(card)
  };
}

function buildDescription(card: Card): string {
  const tasks = card.tasks
    .map((task) => `- [${task.completed ? "x" : " "}] ${task.text}`)
    .join("\n");

  return [`Obsidian card: ${card.path}`, `Card ID: ${card.id.value}`, "", "Tasks:", tasks].join("\n").trim();
}
