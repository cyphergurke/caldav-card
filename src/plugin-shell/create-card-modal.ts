import { App, Modal, Setting } from "obsidian";
import { CARD_STATUSES, CardStatus } from "../domain/card";
import { CreateCardInput } from "../card-source/card-source";

export class CreateCardModal extends Modal {
  private title = "";
  private status: CardStatus = "inbox";
  private dueDate = "";
  private scheduledStart = "";
  private scheduledEnd = "";

  public constructor(
    app: App,
    private readonly onSubmit: (input: CreateCardInput) => Promise<void>
  ) {
    super(app);
  }

  public onOpen(): void {
    this.titleEl.setText("Create card");
    this.contentEl.empty();

    new Setting(this.contentEl)
      .setName("Title")
      .addText((text) => text.onChange((value) => (this.title = value)));

    new Setting(this.contentEl)
      .setName("Status")
      .addDropdown((dropdown) => {
        for (const status of CARD_STATUSES) {
          dropdown.addOption(status, status);
        }
        dropdown.setValue(this.status);
        dropdown.onChange((value) => {
          this.status = value as CardStatus;
        });
      });

    new Setting(this.contentEl)
      .setName("Due date")
      .setDesc("YYYY-MM-DD")
      .addText((text) => text.onChange((value) => (this.dueDate = value)));

    new Setting(this.contentEl)
      .setName("Scheduled start")
      .setDesc("ISO datetime")
      .addText((text) => text.onChange((value) => (this.scheduledStart = value)));

    new Setting(this.contentEl)
      .setName("Scheduled end")
      .setDesc("ISO datetime")
      .addText((text) => text.onChange((value) => (this.scheduledEnd = value)));

    new Setting(this.contentEl)
      .addButton((button) =>
        button
          .setButtonText("Create")
          .setCta()
          .onClick(async () => {
            await this.onSubmit({
              title: this.title.trim(),
              status: this.status,
              dueDate: emptyToNull(this.dueDate),
              scheduledStart: emptyToNull(this.scheduledStart),
              scheduledEnd: emptyToNull(this.scheduledEnd)
            });
            this.close();
          })
      );
  }
}

function emptyToNull(value: string): string | null {
  return value.trim().length === 0 ? null : value.trim();
}
