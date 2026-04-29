import { Card, CalendarSyncConfig, isCardStatus, TimeRange } from "../domain/card";
import { sha256Hex } from "../util/hash";

interface ParsedFrontmatter {
  readonly id: string | null;
  readonly type: string | null;
  readonly status: string | null;
  readonly title: string | null;
  readonly due: string | null;
  readonly scheduledStart: string | null;
  readonly scheduledEnd: string | null;
  readonly scheduledTimezone: string | null;
  readonly calendarSync: boolean;
  readonly calendarProvider: string | null;
  readonly calendarId: string | null;
  readonly remoteEventId: string | null;
  readonly remoteEtag: string | null;
}

export interface ParsedMarkdownParts {
  readonly frontmatter: ParsedFrontmatter;
  readonly body: string;
}

type FrontmatterSection = "root" | "scheduled" | "calendar";

export function splitFrontmatter(markdown: string): ParsedMarkdownParts | null {
  if (!markdown.startsWith("---\n")) {
    return null;
  }

  const end = markdown.indexOf("\n---", 4);
  if (end === -1) {
    return null;
  }

  const raw = markdown.slice(4, end);
  const bodyStart = markdown.indexOf("\n", end + 4);
  const body = bodyStart === -1 ? "" : markdown.slice(bodyStart + 1);
  return {
    frontmatter: parseSupportedFrontmatter(raw),
    body
  };
}

export function extractTasks(body: string): readonly { readonly text: string; readonly completed: boolean }[] {
  return body
    .split(/\r?\n/u)
    .map((line) => line.match(/^\s*-\s+\[( |x|X)\]\s+(.+)$/u))
    .filter((match): match is RegExpMatchArray => match !== null)
    .map((match) => ({
      completed: match[1].toLowerCase() === "x",
      text: match[2].trim()
    }));
}

export async function parseMarkdownCard(path: string, markdown: string): Promise<Card | null> {
  const parts = splitFrontmatter(markdown);
  if (parts === null || parts.frontmatter.type !== "card") {
    return null;
  }

  const frontmatter = parts.frontmatter;
  const status = frontmatter.status !== null && isCardStatus(frontmatter.status) ? frontmatter.status : "inbox";
  const title = frontmatter.title ?? inferTitle(parts.body) ?? path.split("/").pop()?.replace(/\.md$/u, "") ?? "";
  const scheduled = buildScheduled(frontmatter);
  const tasks = extractTasks(parts.body).map((task, index) => ({
    id: `task_${index + 1}`,
    text: task.text,
    completed: task.completed
  }));
  const calendar: CalendarSyncConfig = {
    enabled: frontmatter.calendarSync,
    providerId: frontmatter.calendarProvider ?? "",
    calendarId: frontmatter.calendarId ?? "",
    remoteEventId: emptyToNull(frontmatter.remoteEventId),
    remoteEtag: emptyToNull(frontmatter.remoteEtag)
  };
  const contentHash = await sha256Hex(
    JSON.stringify({
      title,
      status,
      dueDate: emptyToNull(frontmatter.due),
      scheduled,
      tasks,
      calendarEnabled: calendar.enabled,
      providerId: calendar.providerId,
      calendarId: calendar.calendarId
    })
  );

  return {
    id: { value: frontmatter.id ?? "" },
    path,
    title,
    status,
    dueDate: emptyToNull(frontmatter.due),
    scheduled,
    tasks,
    calendar,
    contentHash
  };
}

function parseSupportedFrontmatter(raw: string): ParsedFrontmatter {
  let section: FrontmatterSection = "root";
  const values: Record<string, string> = {};

  for (const line of raw.split(/\r?\n/u)) {
    if (line.trim().length === 0) {
      continue;
    }

    const topLevel = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/u);
    if (topLevel !== null) {
      const key = topLevel[1];
      const value = cleanYamlScalar(topLevel[2]);
      if (key === "scheduled" || key === "calendar") {
        section = key;
        continue;
      }
      section = "root";
      values[key] = value;
      continue;
    }

    const nested = line.match(/^\s+([A-Za-z0-9_-]+):\s*(.*)$/u);
    if (nested !== null && section !== "root") {
      values[`${section}.${nested[1]}`] = cleanYamlScalar(nested[2]);
    }
  }

  return {
    id: emptyToNull(values.id),
    type: emptyToNull(values.type),
    status: emptyToNull(values.status),
    title: emptyToNull(values.title),
    due: emptyToNull(values.due),
    scheduledStart: emptyToNull(values["scheduled.start"]),
    scheduledEnd: emptyToNull(values["scheduled.end"]),
    scheduledTimezone: emptyToNull(values["scheduled.timezone"]),
    calendarSync: values["calendar.sync"] === "true",
    calendarProvider: emptyToNull(values["calendar.provider"]),
    calendarId: emptyToNull(values["calendar.calendarId"]),
    remoteEventId: emptyToNull(values["calendar.remoteEventId"]),
    remoteEtag: emptyToNull(values["calendar.remoteEtag"])
  };
}

function cleanYamlScalar(value: string): string {
  const trimmed = value.trim();
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function buildScheduled(frontmatter: ParsedFrontmatter): TimeRange | null {
  if (frontmatter.scheduledStart === null || frontmatter.scheduledEnd === null) {
    return null;
  }

  return {
    start: frontmatter.scheduledStart,
    end: frontmatter.scheduledEnd,
    timezone: frontmatter.scheduledTimezone ?? "UTC"
  };
}

function inferTitle(body: string): string | null {
  const heading = body.match(/^#\s+(.+)$/mu);
  return heading?.[1].trim() ?? null;
}

function emptyToNull(value: string | null | undefined): string | null {
  if (value === undefined || value === null || value.trim().length === 0) {
    return null;
  }
  return value;
}
