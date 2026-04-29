import { requestUrl, RequestUrlParam } from "obsidian";
import {
  CalendarEventDraft,
  CalendarProvider,
  CalendarProviderCapabilities,
  ProviderConnectionResult,
  ProviderHealth,
  RemoteCalendar,
  RemoteCalendarEvent,
  RemoteEventReference
} from "../domain/calendar";
import { CalDavSettings } from "../domain/settings";
import { buildVevent, eventIdFromCardId } from "./icalendar";

export class CalDavProvider implements CalendarProvider {
  public readonly id = "caldav";
  public readonly displayName = "CalDAV";
  public readonly capabilities: CalendarProviderCapabilities = {
    canListCalendars: true,
    supportsEtags: true,
    supportsDelete: true
  };

  public constructor(private readonly settings: CalDavSettings) {}

  public async connect(): Promise<ProviderConnectionResult> {
    const health = await this.healthCheck();
    return health.ok ? { ok: true } : { ok: false, message: health.message };
  }

  public async listCalendars(): Promise<readonly RemoteCalendar[]> {
    if (this.settings.baseUrl.trim().length === 0) {
      return [];
    }

    const response = await requestUrl(this.request("PROPFIND", this.settings.baseUrl, calendarListBody(), {
      Depth: "1",
      "Content-Type": "application/xml; charset=utf-8"
    }));

    if (response.status < 200 || response.status >= 300) {
      return [];
    }

    return parseCalendarList(response.text);
  }

  public async getEvent(reference: RemoteEventReference): Promise<RemoteCalendarEvent | null> {
    const response = await requestUrl(this.request("GET", this.eventUrl(reference.calendarId, reference.eventId)));
    if (response.status === 404) {
      return null;
    }
    if (response.status < 200 || response.status >= 300) {
      throw new Error(`CalDAV GET failed with HTTP ${response.status}.`);
    }

    return {
      reference: {
        ...reference,
        etag: response.headers.etag ?? reference.etag
      },
      title: "",
      raw: response.text
    };
  }

  public async createEvent(calendarId: string, draft: CalendarEventDraft): Promise<RemoteEventReference> {
    const eventId = eventIdFromCardId(draft.cardId);
    const body = buildVevent(draft, eventId);
    const response = await requestUrl(this.request("PUT", this.eventUrl(calendarId, eventId), body, {
      "Content-Type": "text/calendar; charset=utf-8",
      "If-None-Match": "*"
    }));

    if (response.status < 200 || response.status >= 300) {
      throw new Error(`CalDAV create failed with HTTP ${response.status}.`);
    }

    return {
      providerId: this.id,
      calendarId,
      eventId,
      etag: response.headers.etag ?? null
    };
  }

  public async updateEvent(reference: RemoteEventReference, draft: CalendarEventDraft): Promise<RemoteEventReference> {
    const body = buildVevent(draft, reference.eventId);
    const headers: Record<string, string> = {
      "Content-Type": "text/calendar; charset=utf-8"
    };
    if (reference.etag !== null) {
      headers["If-Match"] = reference.etag;
    }

    const response = await requestUrl(this.request("PUT", this.eventUrl(reference.calendarId, reference.eventId), body, headers));
    if (response.status < 200 || response.status >= 300) {
      throw new Error(`CalDAV update failed with HTTP ${response.status}.`);
    }

    return {
      ...reference,
      etag: response.headers.etag ?? reference.etag
    };
  }

  public async deleteEvent(reference: RemoteEventReference): Promise<void> {
    const response = await requestUrl(this.request("DELETE", this.eventUrl(reference.calendarId, reference.eventId)));
    if (response.status !== 404 && (response.status < 200 || response.status >= 300)) {
      throw new Error(`CalDAV delete failed with HTTP ${response.status}.`);
    }
  }

  public async healthCheck(): Promise<ProviderHealth> {
    try {
      const response = await requestUrl(this.request("OPTIONS", this.settings.baseUrl));
      if (response.status >= 200 && response.status < 400) {
        return { ok: true, checkedAt: new Date().toISOString() };
      }
      return { ok: false, checkedAt: new Date().toISOString(), message: `HTTP ${response.status}` };
    } catch (error) {
      return {
        ok: false,
        checkedAt: new Date().toISOString(),
        message: error instanceof Error ? error.message : "Unknown CalDAV error."
      };
    }
  }

  private request(method: string, url: string, body?: string, headers?: Record<string, string>): RequestUrlParam {
    const auth = btoa(`${this.settings.username}:${this.settings.password}`);
    return {
      method,
      url,
      body,
      headers: {
        Authorization: `Basic ${auth}`,
        ...headers
      },
      throw: false
    };
  }

  private eventUrl(calendarId: string, eventId: string): string {
    const base = this.settings.baseUrl.endsWith("/") ? this.settings.baseUrl : `${this.settings.baseUrl}/`;
    const calendar = calendarId.endsWith("/") ? calendarId : `${calendarId}/`;
    return `${base}${calendar}${encodeURIComponent(eventId)}`;
  }
}

function calendarListBody(): string {
  return `<?xml version="1.0" encoding="utf-8" ?>
<d:propfind xmlns:d="DAV:" xmlns:cs="http://calendarserver.org/ns/">
  <d:prop>
    <d:displayname />
    <d:resourcetype />
  </d:prop>
</d:propfind>`;
}

function parseCalendarList(xml: string): readonly RemoteCalendar[] {
  const responses = xml.match(/<[^:>]*:?response[\s\S]*?<\/[^:>]*:?response>/gu) ?? [];
  return responses
    .map((response) => {
      const href = matchText(response, "href");
      const displayName = matchText(response, "displayname") ?? href ?? "Calendar";
      if (href === null || !/calendar/iu.test(response)) {
        return null;
      }
      return {
        id: href.replace(/\/$/u, "").split("/").pop() ?? href,
        displayName,
        url: href
      };
    })
    .filter((calendar): calendar is RemoteCalendar => calendar !== null);
}

function matchText(xml: string, localName: string): string | null {
  const regex = new RegExp(`<[^:>]*:?${localName}[^>]*>([\\s\\S]*?)<\\/[^:>]*:?${localName}>`, "iu");
  const match = xml.match(regex);
  return match?.[1].trim() ?? null;
}
