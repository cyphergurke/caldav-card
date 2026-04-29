import { App, PluginSettingTab, Setting } from "obsidian";
import type CalDavCardPlugin from "../main";
import { CancelledPolicy, DonePolicy } from "../domain/settings";

export class CalDavCardSettingTab extends PluginSettingTab {
  public constructor(
    app: App,
    private readonly plugin: CalDavCardPlugin
  ) {
    super(app, plugin);
  }

  public display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("Card folder path")
      .addText((text) =>
        text.setValue(this.plugin.settings.cardFolderPath).onChange(async (value) => {
          this.plugin.settings = { ...this.plugin.settings, cardFolderPath: value.trim() || "Cards" };
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Default timezone")
      .addText((text) =>
        text.setValue(this.plugin.settings.defaultTimezone).onChange(async (value) => {
          this.plugin.settings = { ...this.plugin.settings, defaultTimezone: value.trim() || "UTC" };
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("CalDAV base URL")
      .addText((text) =>
        text.setValue(this.plugin.settings.caldav.baseUrl).onChange(async (value) => {
          this.plugin.settings = { ...this.plugin.settings, caldav: { ...this.plugin.settings.caldav, baseUrl: value.trim() } };
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("CalDAV username")
      .addText((text) =>
        text.setValue(this.plugin.settings.caldav.username).onChange(async (value) => {
          this.plugin.settings = { ...this.plugin.settings, caldav: { ...this.plugin.settings.caldav, username: value.trim() } };
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("CalDAV password")
      .addText((text) =>
        text
          .setValue(this.plugin.settings.caldav.password)
          .onChange(async (value) => {
            this.plugin.settings = { ...this.plugin.settings, caldav: { ...this.plugin.settings.caldav, password: value } };
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Default calendar ID")
      .addText((text) =>
        text.setValue(this.plugin.settings.caldav.defaultCalendarId).onChange(async (value) => {
          this.plugin.settings = { ...this.plugin.settings, caldav: { ...this.plugin.settings.caldav, defaultCalendarId: value.trim() } };
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Sync on card save")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.syncOnCardSave).onChange(async (value) => {
          this.plugin.settings = { ...this.plugin.settings, syncOnCardSave: value };
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Sync debounce seconds")
      .addSlider((slider) =>
        slider
          .setLimits(1, 60, 1)
          .setValue(this.plugin.settings.syncDebounceSeconds)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings = { ...this.plugin.settings, syncDebounceSeconds: value };
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Done policy")
      .addDropdown((dropdown) =>
        dropdown
          .addOption("keep-event", "Keep event")
          .addOption("delete-event", "Delete event")
          .addOption("mark-event-done", "Mark event done")
          .setValue(this.plugin.settings.donePolicy)
          .onChange(async (value) => {
            this.plugin.settings = { ...this.plugin.settings, donePolicy: value as DonePolicy };
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Cancelled policy")
      .addDropdown((dropdown) =>
        dropdown
          .addOption("delete-event", "Delete event")
          .addOption("mark-event-cancelled", "Mark event cancelled")
          .setValue(this.plugin.settings.cancelledPolicy)
          .onChange(async (value) => {
            this.plugin.settings = { ...this.plugin.settings, cancelledPolicy: value as CancelledPolicy };
            await this.plugin.saveSettings();
          })
      );
  }
}
