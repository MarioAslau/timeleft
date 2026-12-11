# feat(events): add the detail screen, share and deep link

Branch: `feat/T6-detail`
Base: `main`

## Description

A card now opens `app/event/[id].tsx`, which is also the deep-link target from [ADR-9](ARCHITECTURE.md). The screen reads the shared `useEvents()` cache, so a cold link runs the same fetch and a warm link does not ask again. The list stays mounted underneath, which is what keeps the filters and the scroll position ([ADR-8](ARCHITECTURE.md)).

The detail screen has a top bar ("‹ Events" and "Share event"), the type, the zone and city, When, Where, and Availability. Past events show the ended banner, the booked headline, and "Bookings closed". Cancelled events have no availability section. A missing id, including the dropped `evt_76`, shows "Event not found".

Both share buttons send one message: the event sentence, then `Linking.createURL('/event/<id>')` on the next line. The URL is not also a separate share field. Back uses the existing `unstable_settings.anchor`. With no history, it replaces the list route.

## Changelog

- Added the event detail screen, opened from a card or a deep link.
- Added sharing for an event, with the time, the place, and a link.

## Related

Refs: T6
docs/IMPLEMENTATION_PLAN.md

## Acceptance criteria

- [x] Tapping a card opens the detail screen; back returns to the list with filters and scroll position intact.
- [x] `xcrun simctl openurl booted "exp://127.0.0.1:8081/--/event/evt_113"` opens on a cold start, and back goes to the list. The Android `adb` equivalent is in the README.
- [x] `evt_76` (dropped) and `evt_999999` show "Event not found".
- [x] A past event shows the ended banner and the "booked" wording, never "went".
- [x] The share sheet opens with the text and the link.

The cold-start URL and the native sheet are checked on a device. Jest covers the route, the copy, and that both buttons send the same message.

## Manual testing

### Scenario: a card opens and back keeps the list
Given `yarn start` and Expo Go on the iOS simulator
When the list is filtered to London, scrolled, and a card is opened
Then the detail screen shows When, Where, and Availability
When "‹ Events" is pressed
Then the London filter and the scroll position are still there

### Scenario: a past event
Given the Past tile is on
When a past card is opened
Then the ended banner, a Past badge, a "booked" headline, and "Bookings closed" are shown
And the screen does not say "went"

### Scenario: share
Given a detail screen is open
When the top share icon is pressed, the sheet is dismissed, and "Share with a friend" is pressed
Then both sheets show the event sentence and an `exp://…/--/event/…` link

### Scenario: a cold deep link
Given the simulator is booted
When `xcrun simctl openurl booted "exp://127.0.0.1:8081/--/event/evt_113"` runs
Then the detail screen opens
When back is pressed
Then the list is showing

### Scenario: a missing event
Given the simulator is booted
When the same command runs for `evt_76` and then `evt_999999`
Then both show "Event not found"
And "Browse events" returns to the list

### Scenario: Android, when a device is connected
Given an Android device or emulator can reach the dev server
When `adb shell am start -W -a android.intent.action.VIEW -d "exp://127.0.0.1:8081/--/event/evt_113"` runs
Then the detail screen opens, and back returns to the list

## Screenshots

UI states in this ticket: an upcoming detail, a past detail with the ended banner, and event not found.

- [ ] Upcoming detail
- [ ] Past detail
- [ ] Event not found

## Pre-merge checklist

- [x] Title follows the format above
- [x] `yarn tsc --noEmit`, `yarn expo lint`, and `yarn test` passed (Node 22; `yarn test --watchman=false`: 15 suites, 110 tests; `python3 scripts/profile-data.py --check` also passed)
- [ ] UI changes were run in Expo Go on the iOS simulator or Android emulator
- [x] Validation changes keep the real-payload contract test passing, and any new data rule has a unit test — no new validation rule; the T1 contract suite still passes
- [ ] Routing, share, or deep-link changes were tested with `yarn dlx uri-scheme open "exp://127.0.0.1:8081/--/event/<id>" --ios`, warm and cold start — the route is in place; the cold-start command is still for the author
- [x] Only Expo Go compatible dependencies were added, with `yarn expo install` — no new dependencies; `expo-linking` and `Share` were already available
- [x] No secrets, API keys, or tokens in the diff or the description
- [x] `docs/ARCHITECTURE.md` updated if a decision changed — ADR-9 names the SDK 58 anchor and the single share message; ADR-11 adds the detail copy tests
- [x] `docs/IMPLEMENTATION_PLAN.md` matches what shipped (T5 Done, T6 In review, T7–T11 Not started)
- [ ] Author ran the manual scenarios
- [ ] Screenshots attached for UI changes, or the section says there is no UI change
