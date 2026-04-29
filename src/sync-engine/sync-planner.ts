import { Card } from "../domain/card";
import { CalendarEventDraft, RemoteEventReference } from "../domain/calendar";
import { SyncState } from "../domain/sync-state";
import { ValidationError, validateCard } from "../diagnostics/validation";
import { mapCardToEventDraft } from "./card-event-mapper";

export type SyncOperation =
  | {
      readonly kind: "create";
      readonly card: Card;
      readonly draft: CalendarEventDraft;
      readonly reason: string;
    }
  | {
      readonly kind: "update";
      readonly card: Card;
      readonly reference: RemoteEventReference;
      readonly draft: CalendarEventDraft;
      readonly reason: string;
    }
  | {
      readonly kind: "skip";
      readonly card: Card;
      readonly reason: string;
    }
  | {
      readonly kind: "reject";
      readonly card: Card;
      readonly errors: readonly ValidationError[];
    };

export function planCardSync(card: Card, state: SyncState, defaultTimezone: string): SyncOperation {
  const validationErrors = validateCard(card);
  if (validationErrors.length > 0) {
    return { kind: "reject", card, errors: validationErrors };
  }
  if (!card.calendar.enabled) {
    return { kind: "skip", card, reason: "Calendar sync disabled." };
  }

  const draft = mapCardToEventDraft(card, defaultTimezone);
  if (draft === null) {
    return { kind: "skip", card, reason: "No due date or scheduled time window." };
  }

  const stateEntry = state.cards[card.id.value];
  const remoteEventId = stateEntry?.remoteEventId ?? card.calendar.remoteEventId;
  if (remoteEventId === null || remoteEventId.length === 0) {
    return { kind: "create", card, draft, reason: "No remote event reference exists." };
  }

  const lastSyncedHash = stateEntry?.lastSyncedContentHash;
  if (lastSyncedHash === card.contentHash) {
    return { kind: "skip", card, reason: "Card content has not changed." };
  }

  return {
    kind: "update",
    card,
    draft,
    reference: {
      providerId: card.calendar.providerId,
      calendarId: stateEntry?.calendarId ?? card.calendar.calendarId,
      eventId: remoteEventId,
      etag: stateEntry?.remoteEtag ?? card.calendar.remoteEtag
    },
    reason: "Card content changed."
  };
}

export function planCardsSync(cards: readonly Card[], state: SyncState, defaultTimezone: string): readonly SyncOperation[] {
  return cards.map((card) => planCardSync(card, state, defaultTimezone));
}
