import { Notice } from "obsidian";
import { Card } from "../domain/card";
import { CalendarProvider } from "../domain/calendar";
import { CalDavCardSettings } from "../domain/settings";
import { CardSyncState, SyncState } from "../domain/sync-state";
import { SyncStateStore } from "../persistence/sync-state-store";
import { planCardsSync, SyncOperation } from "./sync-planner";

export interface SyncResult {
  readonly operations: readonly SyncOperation[];
  readonly created: number;
  readonly updated: number;
  readonly skipped: number;
  readonly rejected: number;
}

export class SyncEngine {
  public constructor(
    private readonly provider: CalendarProvider,
    private readonly stateStore: SyncStateStore,
    private readonly settings: CalDavCardSettings
  ) {}

  public async dryRun(cards: readonly Card[]): Promise<SyncResult> {
    const state = await this.stateStore.load();
    const operations = planCardsSync(cards, state, this.settings.defaultTimezone);
    return summarize(operations);
  }

  public async sync(cards: readonly Card[]): Promise<SyncResult> {
    const state = await this.stateStore.load();
    const operations = planCardsSync(cards, state, this.settings.defaultTimezone);
    let nextState = state;

    for (const operation of operations) {
      if (operation.kind === "create") {
        const reference = await this.provider.createEvent(operation.card.calendar.calendarId, operation.draft);
        nextState = upsertState(nextState, {
          cardId: operation.card.id.value,
          notePath: operation.card.path,
          providerId: reference.providerId,
          calendarId: reference.calendarId,
          remoteEventId: reference.eventId,
          remoteEtag: reference.etag,
          lastSyncedContentHash: operation.card.contentHash,
          lastSyncedAt: new Date().toISOString()
        });
      }

      if (operation.kind === "update") {
        const reference = await this.provider.updateEvent(operation.reference, operation.draft);
        nextState = upsertState(nextState, {
          cardId: operation.card.id.value,
          notePath: operation.card.path,
          providerId: reference.providerId,
          calendarId: reference.calendarId,
          remoteEventId: reference.eventId,
          remoteEtag: reference.etag,
          lastSyncedContentHash: operation.card.contentHash,
          lastSyncedAt: new Date().toISOString()
        });
      }
    }

    await this.stateStore.save(nextState);
    const result = summarize(operations);
    new Notice(`CalDAV Card sync: ${result.created} created, ${result.updated} updated, ${result.skipped} skipped, ${result.rejected} rejected.`);
    return result;
  }
}

function upsertState(state: SyncState, entry: CardSyncState): SyncState {
  return {
    cards: {
      ...state.cards,
      [entry.cardId]: entry
    }
  };
}

function summarize(operations: readonly SyncOperation[]): SyncResult {
  return {
    operations,
    created: operations.filter((operation) => operation.kind === "create").length,
    updated: operations.filter((operation) => operation.kind === "update").length,
    skipped: operations.filter((operation) => operation.kind === "skip").length,
    rejected: operations.filter((operation) => operation.kind === "reject").length
  };
}
