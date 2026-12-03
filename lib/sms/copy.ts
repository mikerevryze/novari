/**
 * Every text Novari sends. Texts never name a product or condition, so a lock-screen preview
 * reveals nothing about someone's health.
 */
export const SMS_CONSENT_VERSION = "2026-12-v1";

export const SMS_CONSENT_TEXT =
  "By adding your number, you agree to get automated reminder texts from novari at this number. Message frequency varies. Msg & data rates may apply. Reply STOP to opt out, HELP for help. Consent is not a condition of purchase.";

export const smsCopy = {
  dose: (count: number) =>
    count > 1
      ? `novari: Time for your ${count} scheduled items. Reply 1 if taken, 2 if skipped.`
      : "novari: Time for your scheduled dose. Reply 1 if taken, 2 if skipped.",
  checkIn:
    "novari: 15-second check-in. Reply with 5 numbers from 1 to 5 for energy, sleep, recovery, mood, soreness. Example: 4 3 5 4 2",
  loggedDose: (status: "taken" | "late" | "skipped") => (status === "skipped" ? "Logged as skipped. ✓" : "Logged. ✓ Nice work."),
  loggedCheckIn: "Check-in logged. ✓ See your trends in the app.",
  noPending: "Nothing to log right now. To check in, reply with 5 numbers from 1 to 5, like 4 3 5 4 2.",
  unknown:
    "Sorry, I didn't get that. Reply 1 if taken, 2 if skipped, or 5 numbers from 1 to 5 for a check-in (energy, sleep, recovery, mood, soreness).",
  help: "novari reminders. Reply 1 taken, 2 skipped, or 5 numbers for a check-in. Reply STOP to opt out. Support: [PLACEHOLDER]",
  stopped: "You're unsubscribed from novari reminders. Reply START to turn them back on.",
  started: "novari reminders are back on. Reply STOP anytime to opt out.",
  unknownNumber: "This number isn't linked to a novari account. Add it in Settings in the app.",
};
