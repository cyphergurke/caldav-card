import { Notice, Plugin, TFile } from "obsidian";
import { CalDavProvider } from "./calendar-providers/caldav-provider";
import { MarkdownCardSource } from "./card-source/markdown-card-source";
import { DEFAULT_SETTINGS, CalDavCardSettings } from "./domain/settings";
import { validateCard } from "./diagnostics/validation";
import { SyncStateStore } from "./persistence/sync-state-store";
import { CreateCardModal } from "./plugin-shell/create-card-modal";
import { OutputModal } from "./plugin-shell/output-modal";
import { CalDavCardSettingTab } from "./plugin-shell/settings-tab";
import { SyncEngine } from "./sync-engine/sync-engine";

export default class CalDavCardPlugin extends Plugin {
  public settings: CalDavCardSettings = DEFAULT_SETTINGS;
  private statusBar: HTMLElement | null = null;
  private syncTimer: number | null = null;

  public async onload(): Promise<void> {
    await this.loadSettings();
    this.statusBar = this.addStatusBarItem();
    this.statusBar.setText("CalDAV Card: idle");
    this.addSettingTab(new CalDavCardSettingTab(this.app, this));

    this.addCommand({
      id: "create-card",
      name: "Create card",
      callback: () => this.openCreateCardModal()
    });

    this.addCommand({
      id: "sync-calendar-now",
      name: "Sync calendar now",
      callback: () => this.syncNow()
    });

    this.addCommand({
      id: "dry-run-calendar-sync",
      name: "Dry run calendar sync",
      callback: () => this.dryRun()
    });

    this.addCommand({
      id: "validate-cards",
      name: "Validate cards",
      callback: () => this.validateCards()
    });

    this.registerEvent(
      this.app.vault.on("modify", (file) => {
        if (file instanceof TFile && this.settings.syncOnCardSave) {
          this.scheduleSync();
        }
      })
    );
  }

  public onunload(): void {
    if (this.syncTimer !== null) {
      window.clearTimeout(this.syncTimer);
    }
  }

  public async loadSettings(): Promise<void> {
    const data = (await this.loadData()) as Partial<CalDavCardSettings> | null;
    this.settings = {
      ...DEFAULT_SETTINGS,
      ...data,
      caldav: {
        ...DEFAULT_SETTINGS.caldav,
        ...data?.caldav
      }
    };
  }

  public async saveSettings(): Promise<void> {
    const existing = ((await this.loadData()) as Record<string, unknown> | null) ?? {};
    await this.saveData({
      ...existing,
      ...this.settings
    });
  }

  private source(): MarkdownCardSource {
    return new MarkdownCardSource(this.app.vault, this.settings);
  }

  private engine(): SyncEngine {
    return new SyncEngine(new CalDavProvider(this.settings.caldav), new SyncStateStore(this), this.settings);
  }

  private openCreateCardModal(): void {
    new CreateCardModal(this.app, async (input) => {
      const card = await this.source().createCard(input);
      new Notice(`Created card: ${card.title}`);
    }).open();
  }

  private async syncNow(): Promise<void> {
    this.statusBar?.setText("CalDAV Card: syncing");
    try {
      const cards = await this.source().listCards();
      const result = await this.engine().sync(cards);
      this.statusBar?.setText(`CalDAV Card: ${result.created} created, ${result.updated} updated`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown sync error.";
      this.statusBar?.setText("CalDAV Card: sync failed");
      new Notice(`CalDAV Card sync failed: ${message}`);
    }
  }

  private async dryRun(): Promise<void> {
    const cards = await this.source().listCards();
    const result = await this.engine().dryRun(cards);
    const lines = result.operations.map((operation) => {
      if (operation.kind === "reject") {
        return `${operation.card.path}: reject (${operation.errors.map((item) => item.code).join(", ")})`;
      }
      return `${operation.card.path}: ${operation.kind} (${operation.reason})`;
    });
    new OutputModal(this.app, "CalDAV Card dry run", lines.join("\n")).open();
  }

  private async validateCards(): Promise<void> {
    const cards = await this.source().listCards();
    const errors = cards.flatMap((card) => validateCard(card));
    const output = errors.length === 0 ? "No validation errors." : errors.map((error) => `${error.cardPath}: ${error.code}: ${error.message}`).join("\n");
    new OutputModal(this.app, "CalDAV Card validation", output).open();
  }

  private scheduleSync(): void {
    if (this.syncTimer !== null) {
      window.clearTimeout(this.syncTimer);
    }
    this.syncTimer = window.setTimeout(() => {
      void this.syncNow();
    }, this.settings.syncDebounceSeconds * 1000);
  }
}
