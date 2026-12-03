import type { ReminderProvider } from "./types";

/** Development provider: prints texts to the server log instead of sending them. */
export class ConsoleReminderProvider implements ReminderProvider {
  readonly id = "console";
  async send(to: string, body: string) {
    const masked = to.replace(/\d(?=\d{4})/g, "•");
    console.log(`[sms → ${masked}] ${body}`);
    return { messageId: null };
  }
}
