# feat(events): add your time, Inter, and day headers

Branch: `feat/T8-T10-time-font-days`
Base: `main`

## Description

Three P1 tickets on one branch. The detail When section adds a device-local clock when the phone's timezone differs from the event's ([ADR-9](ARCHITECTURE.md)). Inter loads through `useFonts` before the splash hides ([ADR-10](ARCHITECTURE.md)). The date-sorted list groups cards under sticky local-day headers ([ADR-7](ARCHITECTURE.md)).

The your-time place name comes from the device IANA city, so `Europe/London` reads "London". Paris and Lyon share a zone, so a Lyon event on a Paris phone has no extra line. Day headers are date-sort only. Spots left stays a flat list, because those rows are not in day order. If Inter fails to load, the splash still hides and the system font remains.

## Changelog

- Added a "your time" line on the event detail screen.
- Added the Inter font, held on the splash screen until it loads.
- Added sticky day headers on the date-sorted event list.

## Related

Refs: T8, T9, T10
docs/IMPLEMENTATION_PLAN.md

## Acceptance criteria

- [x] On the detail screen, show "17:30 your time (London)" when the device's timezone differs from the event's. Tested with a fixed device timezone.
- [x] `@expo-google-fonts/inter` loads with `useFonts`, and the splash screen is held until it loads.
- [x] The date-sorted list has sticky section headers ("Today", "Tomorrow", "Sat 13 Dec") in the event's local day.

`evt_1197` from `Europe/London` is the 17:30 line. `Europe/Madrid` hides it. `Yesterday` uses the same calendar-day rule for past days.

## Manual testing

### Scenario: your time in London
Given `yarn start` and Expo Go on the iOS simulator
And the simulator timezone is London
When the Sunday 13 December Chamberí dinner is opened
Then When shows `18:30 Madrid time` and `17:30 your time (London)`

### Scenario: the same timezone
Given that event is open
When the simulator timezone is Madrid
Then the your-time line is gone

### Scenario: Inter and the splash
Given Expo Go is force-quit
When the project is opened again
Then the cream splash stays until the Events list is showing
And titles and body text are Inter

### Scenario: day headers
Given the list is on the Date sort
When the list is scrolled
Then a day header sticks under the search field and the next day replaces it
When Spots left is selected
Then the headers disappear
When Date is selected again
Then the headers return

### Scenario: past days
Given the Past tile is on
When the list is showing
Then past days use `Yesterday` or a dated header
And past cards stay most recent first

## Screenshots

UI states in this ticket: the detail When section with the your-time line, the list with a stuck day header, and the same list on Spots left with no headers.

- [ ] Your time line
- [ ] Sticky day header
- [ ] Spots left, no day headers

## Pre-merge checklist

- [x] Title follows the format above
- [x] `yarn tsc --noEmit`, `yarn expo lint`, and `yarn test` passed (Node 22; `yarn test --watchman=false`: 15 suites, 118 tests; `python3 scripts/profile-data.py --check` also passed)
- [ ] UI changes were run in Expo Go on the iOS simulator or Android emulator
- [x] Validation changes keep the real-payload contract test passing, and any new data rule has a unit test — no new validation rule; the T1 contract suite still passes
- [x] Routing, share, or deep-link changes were tested with `yarn dlx uri-scheme open "exp://127.0.0.1:8081/--/event/<id>" --ios`, warm and cold start — no routing, share, or deep-link code in this PR
- [x] Only Expo Go compatible dependencies were added, with `yarn expo install` — `@expo-google-fonts/inter` is font files loaded by `expo-font`, which already ships with Expo Go
- [x] No secrets, API keys, or tokens in the diff or the description
- [x] `docs/ARCHITECTURE.md` updated if a decision changed — ADR-7 names the day headers, ADR-9 the your-time line, ADR-10 Inter and the splash
- [x] `docs/IMPLEMENTATION_PLAN.md` matches what shipped (T7 Done in PR #8, T8–T10 In review, T11 Not started)
- [ ] Author ran the manual scenarios
- [ ] Screenshots attached for UI changes, or the section says there is no UI change
