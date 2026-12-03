import type { InboundText, ReminderProvider } from "./types";

/**
 * GoHighLevel (LeadConnector API v2) adapter.
 * Sending: upsert the contact by phone, then send an SMS into their conversation.
 * Only the phone number is written to the GHL contact. Doses and scores stay in Novari's database.
 *
 * Env: GHL_API_TOKEN (private integration token), GHL_LOCATION_ID, optional GHL_FROM_NUMBER.
 */
const BASE = "https://services.leadconnectorhq.com";

export class GhlReminderProvider implements ReminderProvider {
  readonly id = "ghl";
  private contactIds = new Map<string, string>();

  constructor(
    private readonly token: string,
    private readonly locationId: string,
    private readonly fromNumber: string | null = null,
  ) {}

  private async call(path: string, version: string, body: unknown) {
    const res = await fetch(`${BASE}${path}`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${this.token}`,
        version,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`GHL ${path} failed: ${res.status}`);
    return (await res.json()) as Record<string, unknown>;
  }

  private async contactId(phone: string) {
    const cached = this.contactIds.get(phone);
    if (cached) return cached;
    const json = await this.call("/contacts/upsert", "2021-07-28", { locationId: this.locationId, phone });
    const id = (json.contact as { id?: string } | undefined)?.id;
    if (!id) throw new Error("GHL contact upsert returned no id");
    this.contactIds.set(phone, id);
    return id;
  }

  async send(to: string, body: string) {
    const contactId = await this.contactId(to);
    const json = await this.call("/conversations/messages", "2021-04-15", {
      type: "SMS",
      contactId,
      message: body,
      ...(this.fromNumber ? { fromNumber: this.fromNumber } : {}),
    });
    return { messageId: typeof json.messageId === "string" ? json.messageId : null };
  }
}

/**
 * Pulls the sender's phone and message text out of a GHL webhook body. Accepts the workflow
 * "Custom Webhook" shape (contact fields at the top level, message under `message.body`) and the
 * app-level InboundMessage event shape (`phone`/`from` + `body`).
 */
export function parseGhlInbound(json: unknown): InboundText | null {
  if (!json || typeof json !== "object") return null;
  const o = json as Record<string, unknown>;
  const msg = o.message;
  const body =
    (typeof msg === "object" && msg && typeof (msg as Record<string, unknown>).body === "string" ? (msg as Record<string, string>).body : null) ??
    (typeof msg === "string" ? msg : null) ??
    (typeof o.body === "string" ? o.body : null);
  const contact = (typeof o.contact === "object" && o.contact ? o.contact : {}) as Record<string, unknown>;
  const from = [o.phone, o.from, contact.phone, o.contact_phone].find((x): x is string => typeof x === "string" && x.length > 0);
  if (!body || !from) return null;
  return { from, body };
}
