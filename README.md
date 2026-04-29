# CalDAV Card

An Obsidian community plugin MVP for an ADHD-friendly card workflow with one-way calendar sync to a CalDAV provider.

Obsidian is the source of truth. Cards live as Markdown files with YAML frontmatter and checkbox tasks. The sync engine creates or updates calendar events through a provider-neutral calendar port.

## Development

```bash
npm install
npm run build
npm test
```

## Card Format

```markdown
---
id: card_01HYZ8XQ0RZ3K6YF3N3M8E7M9A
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
- [ ] Second task
```
