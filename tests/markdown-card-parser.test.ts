import { describe, expect, it } from "vitest";
import { extractTasks, parseMarkdownCard } from "../src/card-source/markdown-card-parser";

const markdown = `---
id: card_123
type: card
status: today
title: Example Card
due: 2026-05-10
scheduled:
  start: 2026-05-03T10:00:00+02:00
  end: 2026-05-03T10:45:00+02:00
  timezone: Europe/Berlin
calendar:
  sync: true
  provider: caldav
  calendarId: personal
  remoteEventId:
  remoteEtag:
---
# Example Card

## Tasks
- [ ] First task
- [x] Second task
`;

describe("parseMarkdownCard", () => {
  it("parses frontmatter and checkbox tasks into a card", async () => {
    const card = await parseMarkdownCard("Cards/example.md", markdown);

    expect(card).not.toBeNull();
    expect(card?.id.value).toBe("card_123");
    expect(card?.status).toBe("today");
    expect(card?.dueDate).toBe("2026-05-10");
    expect(card?.scheduled?.timezone).toBe("Europe/Berlin");
    expect(card?.calendar.enabled).toBe(true);
    expect(card?.tasks).toEqual([
      { id: "task_1", text: "First task", completed: false },
      { id: "task_2", text: "Second task", completed: true }
    ]);
  });
});

describe("extractTasks", () => {
  it("extracts completed and open markdown checkboxes", () => {
    expect(extractTasks("- [ ] Open\n- [X] Done")).toEqual([
      { text: "Open", completed: false },
      { text: "Done", completed: true }
    ]);
  });
});
