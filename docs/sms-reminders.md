# Text reminders and text replies

Members get a text when a dose is due and once a day for their check-in. They reply by text, and the reply is logged to their profile automatically.

| Member texts | What happens |
| --- | --- |
| `1`, `yes`, `done`, `taken` | Every dose in the latest unanswered reminder (sent in the last 12 hours) is logged as taken. If the reply comes more than 2 hours after the scheduled time, it is logged as late. |
| `2`, `no`, `skip` | Those doses are logged as skipped. |
| Five numbers from 1 to 5, like `4 3 5 4 2` or `43542` | Today's daily check-in: energy, sleep, recovery, mood, soreness. Any words after the numbers are saved as the note. A member can send this at any time, not only after the reminder. |
| `STOP` (also `unsubscribe`, `cancel`, `end`, `quit`) | Text reminders are turned off. |
| `START` | Reminders turn back on, as long as consent is on file. |
| `HELP` | A how-to reply. |
| Anything else | A reply that explains the options. |

## Privacy

- Texts never name a product, a dose or a condition. A lock-screen preview says only "Time for your scheduled dose".
- Only the phone number is sent to GoHighLevel to create the contact. Doses, scores and notes stay in Novari's database.
- **Do not turn on reminders for real patients until a BAA is signed with GoHighLevel (HIPAA plan) and with the SMS carrier.** A dose reminder tied to a phone number can count as PHI.

## Consent

- The consent wording is shown next to the phone field in **Settings → Text reminders**. It lives in `lib/sms/copy.ts` as `SMS_CONSENT_TEXT`.
- When a member adds or changes their number, `user.sms_consent_at` and `user.sms_consent_version` are saved. Removing the number clears them.
- If you change the wording, bump `SMS_CONSENT_VERSION`.
- STOP is handled on our side too: it turns off `sms_enabled`. GHL also stops sending on its own when it gets STOP.
- A2P 10DLC registration is required for US business texting. Do it in GHL (LC Phone → Trust Center) before launch. Use the consent wording above as the opt-in description, and the sample messages from `smsCopy`.

## How it runs

1. **Sending.** A scheduler calls `GET /api/cron/reminders` every 5 minutes with `Authorization: Bearer $CRON_SECRET`.
   - It texts members who have reminders turned on, a phone number, and consent on file.
   - A dose slot is texted once, within 30 minutes after its time, and only if it isn't already logged. Doses due at the same time go out as one text.
   - The check-in text goes out at the member's check-in time if they haven't checked in that day.
   - Each send is recorded in `sms_reminders` with a unique slot key, so overlapping cron runs never double-text.
2. **Replies.** GHL posts each inbound text to `POST /api/sms/inbound` with the header `x-novari-webhook-secret: $SMS_WEBHOOK_SECRET`. Novari parses the reply, logs it, and texts back a confirmation through the same provider.

Until the GHL number exists, `REMINDER_PROVIDER=console` prints each text to the server log instead of sending it. Everything else (scheduling, slot dedupe, reply parsing) runs for real.

## GHL setup (when the number is ready)

1. **Number.** In the sub-account, buy or port a number under LC Phone and finish A2P 10DLC registration.
2. **Token.** Settings → Private Integrations → create one with these scopes: `contacts.write`, `contacts.readonly`, `conversations.write`, `conversations/message.write`.
   - Set `GHL_API_TOKEN` to the token.
   - Set `GHL_LOCATION_ID` to the sub-account id (Settings → Business Profile).
   - Set `GHL_FROM_NUMBER` to the number in E.164 format, like `+15125550100`.
3. **Inbound webhook.** Automation → Workflows → new workflow.
   - Trigger: **Customer Replied**, with the reply channel set to SMS.
   - Action: **Custom Webhook**, method POST, URL `https://<your-domain>/api/sms/inbound`.
   - Add the header `x-novari-webhook-secret` set to the same value as `SMS_WEBHOOK_SECRET`.
   - The body needs the contact's phone and the message text. The default payload includes `phone` and `message.body`, which Novari reads. `parseGhlInbound` also accepts `from` + `body` and `contact.phone`.
   - Don't add a GHL auto-reply in the same workflow. Novari sends the reply.
4. **Env.** Set `REMINDER_PROVIDER=ghl`, `CRON_SECRET` and `SMS_WEBHOOK_SECRET` in the host. Generate the secrets with `openssl rand -hex 24`.
5. **Scheduler.** Point any cron at `GET /api/cron/reminders` every 5 minutes with the Bearer header. Vercel Cron, GitHub Actions or GHL itself all work. On Vercel, add a cron entry in `vercel.json` and set `CRON_SECRET`; Vercel sends it as the Bearer token automatically.
6. **Test.** Add your own number in Settings, set a dose for 5 minutes from now, wait for the text, and reply `1`. The dose shows as logged on Today and in Log, marked "by text".

> The GHL adapter (`lib/reminders/ghl.ts`) was written against the LeadConnector v2 API (`/contacts/upsert`, `/conversations/messages`) without access to the live docs. Check the endpoints, `Version` headers and the webhook payload against the current GHL docs during step 6. Any fix is confined to that one file.

## Swapping providers

The scheduler and the reply handler only talk to the `ReminderProvider` interface in `lib/reminders/types.ts`:

```ts
interface ReminderProvider {
  id: string;
  send(to: string, body: string): Promise<{ messageId: string | null }>;
}
```

To use Twilio or another carrier, add an implementation, select it in `lib/reminders/index.ts`, and point that carrier's inbound webhook at `/api/sms/inbound`. If its payload differs, add a parser next to `parseGhlInbound`.
