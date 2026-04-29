import { Card } from "../domain/card";

export type ValidationErrorCode =
  | "missing-card-id"
  | "invalid-due-date"
  | "invalid-scheduled-start"
  | "invalid-scheduled-end"
  | "scheduled-end-before-start"
  | "calendar-sync-missing-calendar-id"
  | "calendar-sync-missing-provider"
  | "missing-title";

export interface ValidationError {
  readonly code: ValidationErrorCode;
  readonly cardPath: string;
  readonly message: string;
}

export function validateCard(card: Card): readonly ValidationError[] {
  const errors: ValidationError[] = [];

  if (card.id.value.trim().length === 0) {
    errors.push(error(card, "missing-card-id", "Card is missing a stable ID."));
  }
  if (card.title.trim().length === 0) {
    errors.push(error(card, "missing-title", "Card is missing a title."));
  }
  if (card.dueDate !== null && !isValidDateOnly(card.dueDate)) {
    errors.push(error(card, "invalid-due-date", "Card due date must use YYYY-MM-DD."));
  }
  if (card.scheduled !== null) {
    if (!isValidDateTime(card.scheduled.start)) {
      errors.push(error(card, "invalid-scheduled-start", "Scheduled start must be a valid ISO datetime."));
    }
    if (!isValidDateTime(card.scheduled.end)) {
      errors.push(error(card, "invalid-scheduled-end", "Scheduled end must be a valid ISO datetime."));
    }
    if (isValidDateTime(card.scheduled.start) && isValidDateTime(card.scheduled.end)) {
      const start = Date.parse(card.scheduled.start);
      const end = Date.parse(card.scheduled.end);
      if (end <= start) {
        errors.push(error(card, "scheduled-end-before-start", "Scheduled end must be after start."));
      }
    }
  }
  if (card.calendar.enabled && card.calendar.calendarId.trim().length === 0) {
    errors.push(error(card, "calendar-sync-missing-calendar-id", "Calendar sync is enabled but calendar ID is missing."));
  }
  if (card.calendar.enabled && card.calendar.providerId.trim().length === 0) {
    errors.push(error(card, "calendar-sync-missing-provider", "Calendar sync is enabled but provider is missing."));
  }

  return errors;
}

function error(card: Card, code: ValidationErrorCode, message: string): ValidationError {
  return {
    code,
    cardPath: card.path,
    message
  };
}

function isValidDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) {
    return false;
  }
  return !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

function isValidDateTime(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}
