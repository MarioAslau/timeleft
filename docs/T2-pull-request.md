# feat(domain): derive status, availability and local times

Branch: `feat/T2-status`
Base: `main`

## Description

Status, availability and local time are pure functions of an event and `now`. `now` is epoch milliseconds, the same unit as `startsAtMs`, so the tests stay deterministic ([ADR-4](ARCHITECTURE.md)).

`deriveStatus` takes `cancelled` from the event and otherwise uses the date. The live window is 2 hours. A stale API "upcoming" that is already past comes out `past`, and a stale "past" that is still in the future comes out `upcoming`. A cancelled event stays cancelled even when its date is in the future.

`availabilityLabel` follows the availability table in order, and the first match wins. 80% booked is inclusive. That means every real event with one spot left (5 of 6) reads "1 left · Almost full". "1 spot left" is covered by a synthetic 3-of-4 record, because the payload has no event on that row.

Times use the ADR-5 city map and `Intl.DateTimeFormat('en-US').formatToParts` ([ADR-5](ARCHITECTURE.md)). Weekday and month names come from our own arrays, so Node and Hermes agree and there is no timezone library. An unmapped city is labelled UTC. Relative time counts calendar days in the event's timezone: today, tomorrow, yesterday, days up to 6, weeks up to 34 days, months up to 364 days, then years. A live event reads "today".

The Events placeholder now renders evt_813 through these formatters, pinned at 2026-12-11T12:00:00Z, so Expo Go can show that `formatToParts` works on Hermes. From that instant the line is "21:30 São Paulo time · in 3 months" (106 days). Counting weeks would say 15, but weeks stop at 34 days.

## Changelog

CHANGELOG entry: null

## Related

Refs: T2
docs/IMPLEMENTATION_PLAN.md

## Acceptance criteria

- [x] Status boundaries: `now` is exactly at start, at start + 2h, and 1 ms before. A "past" record dated in the future comes out `upcoming`; a stale "upcoming" comes out `past`; a cancelled event in the future stays `cancelled`.
- [x] Availability, one test per row of the table:
  - [x] "Capacity TBC" (capacity 0)
  - [x] "Availability unknown"
  - [x] "2 of 6 booked" (past)
  - [x] "Full" (including evt_1128, which is overbooked)
  - [x] "8 left · Almost full" (32 of 40)
  - [x] "1 spot left" (synthetic 3 of 4; no real record is under 80% with one spot left)
  - [x] "41 spots left"
  - [x] no label for cancelled events
- [x] Times near midnight: evt_813 is Saturday 21:30 in São Paulo (the date block shows SAT), and evt_1170 is 01:00 on New Year's Day in Paris.

## Manual testing

### Scenario: the domain suites pass
Given Node 22 and the committed fixtures
When `yarn test --watchman=false` runs
Then status, availability, time and the T1 contract suite all pass

### Scenario: Hermes formats São Paulo time
Given `yarn start` and Expo Go on the iOS simulator
When the Events screen opens
Then it shows "Saturday 27 March 2027" and "21:30 São Paulo time · in 3 months"

### Scenario: Intl fails on the device
Given `formatToParts` throws
When the Events screen opens
Then the cream screen still opens and shows the error text instead of the date

### Scenario: a wrong live window is caught
Given `LIVE_WINDOW_MS` is set to 1 hour
When the status tests run
Then the boundary tests fail
And the change is reverted afterwards

## Screenshots

The only visible change is the two placeholder lines on the Events screen. There is no designed loading, error, empty or populated state in this ticket. Attach a simulator shot of those two lines if you want one on the PR.

- [ ] Events placeholder with the evt_813 date and time

## Pre-merge checklist

- [x] Title follows the format above
- [x] `yarn tsc --noEmit`, `yarn expo lint`, and `yarn test` passed (Node 22; `yarn test --watchman=false`: 7 suites, 54 tests; `python3 scripts/profile-data.py --check` also passed)
- [ ] UI changes were run in Expo Go on the iOS simulator or Android emulator — the placeholder text change still needs the author's Hermes check
- [x] Validation changes keep the real-payload contract test passing, and any new data rule has a unit test — no new validation rule; the T1 contract suite still passes
- [x] Routing, share, or deep-link changes were tested with `yarn dlx uri-scheme open "exp://127.0.0.1:8081/--/event/<id>" --ios`, warm and cold start — does not apply; no route changes
- [x] Only Expo Go compatible dependencies were added, with `yarn expo install` — no new dependencies
- [x] No secrets, API keys, or tokens in the diff or the description
- [x] `docs/ARCHITECTURE.md` updated if a decision changed — clarified only: `now` is epoch ms, names come from our arrays, 80% is inclusive, and the relative-time bands are written down
- [x] `docs/IMPLEMENTATION_PLAN.md` matches what shipped
- [ ] Author ran the manual scenarios
- [ ] Screenshots attached for UI changes, or the section says there is no UI change — the placeholder lines changed; the shot is not attached yet
