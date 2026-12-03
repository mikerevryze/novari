/**
 * Sends reminder messages to members. The app depends only on this interface;
 * vendor details (GoHighLevel today) live in their own adapter file.
 */
export interface ReminderProvider {
  readonly id: string;
  /** `to` is an E.164 phone number. Returns the provider's message id when it has one. */
  send(to: string, body: string): Promise<{ messageId: string | null }>;
}

/** An inbound text, already authenticated and normalized by the webhook route. */
export type InboundText = { from: string; body: string };
