import { describe, expect, it } from "vitest";
import { Card } from "../src/domain/card";
import { EMPTY_SYNC_STATE, SyncState } from "../src/domain/sync-state";
import { planCardSync } from "../src/sync-engine/sync-planner";

function card(overrides: Partial<Card> = {}): Card {
  return {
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
    contentHash: "hash",
    ...overrides
  };
}

describe("planCardSync", () => {
  it("creates a new event when no remote reference exists", () => {
    expect(planCardSync(card(), EMPTY_SYNC_STATE, "Europe/Berlin").kind).toBe("create");
  });

  it("updates an existing event when content hash changed", () => {
    const state: SyncState = {
      cards: {
        card_123: {
          cardId: "card_123",
          notePath: "Cards/example.md",
          providerId: "caldav",
          calendarId: "personal",
          remoteEventId: "card_123.ics",
          remoteEtag: "old",
          lastSyncedContentHash: "old-hash",
          lastSyncedAt: "2026-05-01T10:00:00Z"
        }
      }
    };

    expect(planCardSync(card(), state, "Europe/Berlin").kind).toBe("update");
  });

  it("skips unchanged cards", () => {
    const state: SyncState = {
      cards: {
        card_123: {
          cardId: "card_123",
          notePath: "Cards/example.md",
          providerId: "caldav",
          calendarId: "personal",
          remoteEventId: "card_123.ics",
          remoteEtag: "etag",
          lastSyncedContentHash: "hash",
          lastSyncedAt: "2026-05-01T10:00:00Z"
        }
      }
    };

    expect(planCardSync(card(), state, "Europe/Berlin")).toMatchObject({
      kind: "skip",
      reason: "Card content has not changed."
    });
  });

  it("rejects invalid cards", () => {
    expect(planCardSync(card({ dueDate: "invalid" }), EMPTY_SYNC_STATE, "Europe/Berlin").kind).toBe("reject");
  });
});
