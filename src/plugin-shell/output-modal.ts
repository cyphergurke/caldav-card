import { App, Modal } from "obsidian";

export class OutputModal extends Modal {
  public constructor(
    app: App,
    private readonly title: string,
    private readonly output: string
  ) {
    super(app);
  }

  public onOpen(): void {
    this.titleEl.setText(this.title);
    this.contentEl.empty();
    this.contentEl.createEl("pre", {
      cls: "caldav-card-output",
      text: this.output
    });
  }
}
