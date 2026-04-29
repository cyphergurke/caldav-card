export interface CardSyncState {
  readonly cardId: string;
  readonly notePath: string;
  readonly providerId: string;
  readonly calendarId: string;
  readonly remoteEventId: string;
  readonly remoteEtag: string | null;
  readonly lastSyncedContentHash: string;
  readonly lastSyncedAt: string;
}

export interface SyncState {
  readonly cards: Record<string, CardSyncState>;
}

export const EMPTY_SYNC_STATE: SyncState = {
  cards: {}
};
