import { ConsoleReminderProvider } from "./console";
import { GhlReminderProvider } from "./ghl";
import type { ReminderProvider } from "./types";

export type { InboundText, ReminderProvider } from "./types";

/** REMINDER_PROVIDER=ghl sends real texts; anything else logs them to the console. */
export function getReminderProvider(): ReminderProvider {
  if (process.env.REMINDER_PROVIDER === "ghl") {
    const token = process.env.GHL_API_TOKEN;
    const location = process.env.GHL_LOCATION_ID;
    if (!token || !location) throw new Error("REMINDER_PROVIDER=ghl needs GHL_API_TOKEN and GHL_LOCATION_ID");
    return new GhlReminderProvider(token, location, process.env.GHL_FROM_NUMBER || null);
  }
  return new ConsoleReminderProvider();
}
