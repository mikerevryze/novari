# Mobile health sync (spec for the future Expo app)

The website already has the server side: a `source` on every metric and an idempotent batch endpoint. The native app only has to read Apple Health / Health Connect and post batches.

## Auth

- The app signs in with the same magic link: the link opens the app via a universal link, and the app keeps the Auth.js database session token.
- Every request sends `Authorization: Bearer <session token>`. `userIdFromRequest` in `lib/tracker/session.ts` accepts this, as well as the website cookie.
- Store the token in the iOS Keychain or Android Keystore (`expo-secure-store`). Never in AsyncStorage.

## Endpoint

`POST /api/metrics/batch`

```json
{
  "records": [
    { "type": "steps", "value": 8423, "unit": "steps", "recordedAt": "2026-12-02T00:00:00-05:00", "source": "apple_health" },
    { "type": "resting_hr", "value": 58, "unit": "bpm", "recordedAt": "2026-12-02T07:10:00-05:00", "source": "apple_health" }
  ]
}
```

- 1 to 500 records per request. Send more in several requests.
- `recordedAt` is ISO 8601 with an offset.
- **Idempotent on (user, type, recordedAt, source).** Sending the same record again updates its value instead of adding a row. The app can resend a whole day after an edit, or retry after a timeout, without creating duplicates.
- Response: `{ "received": n, "upserted": n }`. `400` with `issues` when a record is invalid (the whole batch is rejected). `401` when the token is missing or expired.
- Values outside each type's range in `lib/tracker/metrics.ts` are rejected (for example, a resting HR of 400).

## Type mapping

| Novari `type` | Unit | Apple HealthKit | Health Connect | How to aggregate |
| --- | --- | --- | --- | --- |
| `sleep_minutes` | min | `HKCategoryTypeIdentifierSleepAnalysis` (asleep stages only: core, deep, REM, unspecified) | `SleepSessionRecord` (stages: light, deep, REM, sleeping) | Total asleep per night. Set `recordedAt` to the wake-up time. |
| `resting_hr` | bpm | `HKQuantityTypeIdentifierRestingHeartRate` | `RestingHeartRateRecord` | One per day; the latest sample. |
| `hrv` | ms | `HKQuantityTypeIdentifierHeartRateVariabilitySDNN` | `HeartRateVariabilityRmssdRecord` | Daily average. **SDNN and RMSSD aren't comparable**, so keep `source` and don't mix them on one chart. |
| `steps` | steps | `HKQuantityTypeIdentifierStepCount` | `StepsRecord` | Daily sum (HKStatisticsCollectionQuery with `.cumulativeSum` so devices are de-duplicated). `recordedAt` = local midnight. |
| `weight` | lb | `HKQuantityTypeIdentifierBodyMass` | `WeightRecord` | Each sample. Convert kg to lb (× 2.20462). |
| `workout_minutes` | min | `HKWorkoutType` (duration) | `ExerciseSessionRecord` | Daily sum. `recordedAt` = local midnight. |
| `body_fat` | % | `HKQuantityTypeIdentifierBodyFatPercentage` | `BodyFatRecord` | Each sample, as 0–100 (HealthKit stores 0–1). |

`source` is `apple_health` on iOS and `health_connect` on Android. Manual entries on the website are `manual`, so a manual weigh-in never overwrites a synced one.

## Permissions

- Ask for **read** access only, for exactly the seven types above. Ask in context: on the Insights screen after the member taps "Connect Apple Health", not at first launch.
- iOS: `NSHealthShareUsageDescription` = "novari reads sleep, heart rate, HRV, steps, workouts, weight and body fat to chart them next to your check-ins. Your health data is never used for ads."
  HealthKit won't tell the app whether read access was denied. Treat "no samples" as "nothing to show", not as an error.
- Android: declare each `android.permission.health.READ_*` permission and the privacy-policy activity that Health Connect requires.
- Don't request write access. Novari doesn't write to Apple Health / Health Connect in v1.
- Apple's rules: HealthKit data can't be used for advertising or sold, and must not go to third-party analytics. That matches our rule of no ad or analytics SDKs on member screens.

## Sync cadence

1. **First connect:** backfill the last 90 days (the longest Insights range), in batches of 500, oldest first.
2. **On app open and on return to foreground:** sync from the last successful `recordedAt` per type, minus 2 days, so late-arriving samples (a watch that syncs the next morning) are picked up. The endpoint's idempotency makes the overlap safe.
3. **In the background:** iOS `HKObserverQuery` + background delivery (`.hourly` for steps, `.immediate` isn't needed). Android: a `WorkManager` periodic job every 6 hours. Both are best effort; the open-app sync is the one to rely on.
4. **Offline:** queue batches locally and retry with exponential backoff (1 min, 5 min, 30 min). Drop a batch only on `400`, and log it.
5. Store the per-type watermark locally. If the member signs out, clear the queue and the watermarks.

## Reminders on the phone

The app can replace texts with push notifications later behind the same `ReminderProvider` interface (`lib/reminders/types.ts`): add an Expo push implementation and a "push" option per member. Push bodies follow the same rule as texts: no product or condition names.
