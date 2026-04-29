import { normalizePath, TFile, Vault } from "obsidian";
import { Card } from "../domain/card";
import { CalDavCardSettings } from "../domain/settings";
import { createCardId } from "../util/hash";
import { CardSource, CreateCardInput } from "./card-source";
import { parseMarkdownCard } from "./markdown-card-parser";

export class MarkdownCardSource implements CardSource {
  public constructor(
    private readonly vault: Vault,
    private readonly settings: CalDavCardSettings
  ) {}

  public async listCards(): Promise<readonly Card[]> {
    const folder = normalizePath(this.settings.cardFolderPath);
    const files = this.vault
      .getMarkdownFiles()
      .filter((file) => file.path.startsWith(`${folder}/`) || file.path === `${folder}.md`);

    const cards: Card[] = [];
    for (const file of files) {
      const markdown = await this.vault.read(file);
      const card = await parseMarkdownCard(file.path, markdown);
      if (card !== null) {
        cards.push(card);
      }
    }

    return cards;
  }

  public async createCard(input: CreateCardInput): Promise<Card> {
    const folder = normalizePath(this.settings.cardFolderPath);
    await this.ensureFolder(folder);
    const id = createCardId();
    const safeTitle = input.title.replace(/[\\/:*?"<>|]/gu, "-").trim() || id;
    const path = normalizePath(`${folder}/${safeTitle}.md`);
    const scheduledBlock =
      input.scheduledStart !== null && input.scheduledEnd !== null
        ? `scheduled:\n  start: ${input.scheduledStart}\n  end: ${input.scheduledEnd}\n  timezone: ${this.settings.defaultTimezone}\n`
        : "";
    const markdown = `---\nid: ${id}\ntype: card\nstatus: ${input.status}\ntitle: ${input.title}\ndue: ${input.dueDate ?? ""}\n${scheduledBlock}calendar:\n  sync: false\n  provider: caldav\n  calendarId: ${this.settings.caldav.defaultCalendarId}\n  remoteEventId:\n  remoteEtag:\n---\n# ${input.title}\n\n## Tasks\n- [ ] \n`;

    const created = await this.vault.create(path, markdown);
    const card = await parseMarkdownCard(created.path, markdown);
    if (card === null) {
      throw new Error("Created card could not be parsed.");
    }
    return card;
  }

  private async ensureFolder(folder: string): Promise<void> {
    const existing = this.vault.getAbstractFileByPath(folder);
    if (existing !== null) {
      return;
    }
    await this.vault.createFolder(folder);
  }
}
