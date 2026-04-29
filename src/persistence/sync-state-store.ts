import type { Plugin } from "obsidian";
import { EMPTY_SYNC_STATE, SyncState } from "../domain/sync-state";

interface PluginData {
  readonly syncState?: SyncState;
}

export class SyncStateStore {
  public constructor(private readonly plugin: Plugin) {}

  public async load(): Promise<SyncState> {
    const data = (await this.plugin.loadData()) as PluginData | null;
    return data?.syncState ?? EMPTY_SYNC_STATE;
  }

  public async save(syncState: SyncState): Promise<void> {
    const data = ((await this.plugin.loadData()) as PluginData | null) ?? {};
    await this.plugin.saveData({
      ...data,
      syncState
    });
  }
}
