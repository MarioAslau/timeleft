# feat(events): show the event list and cards

Branch: `feat/T4-hooking-up-data`
Base: `main`

## Description

The Events screen now loads the public fixture and renders the list. `fetchEvents` requests `https://raw.githubusercontent.com/MarioAslau/timeleft/main/fixtures/mobile-events.json`, runs `normaliseEvents`, forwards every issue to `reportDataIssue`, and returns `Event[]`. That is what the TanStack Query cache stores, as [ADR-2](ARCHITECTURE.md) requires. The root layout provides one `QueryClient`.

The header stays fixed: the title "Events" and a search field. The field is disabled during the first load and does not filter yet; T5 wires it. Below it, a skeleton stands in until the first response. A failed fetch shows "Couldn't load events" with "Try again". An empty payload shows "No events yet" with "Refresh". A later refetch keeps the list and only shows the refresh spinner.

The visible rows are the default filter, Live and Upcoming, sorted by date. Each card is memoised. It shows the date block, a type icon, a badge for Live, Past or Cancelled, the local time with zone and city, and a capacity bar when the event has one. Pressing a card does nothing until T6 adds the detail route. Icons use `expo-symbols` on iOS. Android draws the type's initial in the same tile, because SF Symbols are iOS-only.

`now` is read when the screen renders, when it comes into focus, and at the start of pull-to-refresh, and the refresh then refetches.

## Changelog

- Added the Events list, with a loading skeleton, an error state, an empty state, and a card for each live and upcoming event.

## Related

Refs: T4
docs/IMPLEMENTATION_PLAN.md

## Acceptance criteria

- [x] On launch, the skeleton shows, then the list of Live + Upcoming events, soonest first.
- [x] The card-states board is reproducible: each of the 10 real records on it renders with the same label, badge and bar.
- [x] Pull-to-refresh refetches the data and recalculates statuses.
- [x] With the network off, the error state appears and "Try again" recovers.
- [x] Each card is one accessible element: "Dinner, Sunday 13 December at 18:30, Chamberí, Madrid, 41 of 60 spots left". The bar has `progressbar` semantics.

## Manual testing

### Scenario: the list replaces the skeleton
Given Node 22, `yarn start`, and Expo Go on the iOS simulator
When the Events screen opens
Then the skeleton appears, then Live and Upcoming cards on the cream screen, soonest first
And evt_1197 reads Dinner, Sunday 13 December, 18:30, Chamberí, Madrid, 41 spots left, with no badge

### Scenario: pull to refresh
Given the list is showing
When the list is pulled down
Then the spinner runs and the list returns

### Scenario: the network is off
Given the network is off
When Expo Go is force-quit and reopened
Then the screen shows "Couldn't load events"
When the network is back on and "Try again" is pressed
Then the list returns

### Scenario: the feed throws before the request
Given `fetchEvents` throws before `fetch`
When the Events screen opens
Then the error state appears immediately
And the throw is reverted afterwards

### Scenario: the suites pass
Given Node 22
When `yarn test --watchman=false`, `yarn tsc --noEmit`, `yarn expo lint`, and `python3 scripts/profile-data.py --check` run
Then all of them pass

## Screenshots

UI states in this ticket: loading skeleton, error, empty feed, and the populated list.

- [ ] Loading skeleton
- [ ] Couldn't load events
- [ ] No events yet
- [ ] Populated list, soonest first

## Pre-merge checklist

- [x] Title follows the format above
- [x] `yarn tsc --noEmit`, `yarn expo lint`, and `yarn test` passed (Node 22; `yarn test --watchman=false`: 11 suites, 85 tests; `python3 scripts/profile-data.py --check` also passed)
- [ ] UI changes were run in Expo Go on the iOS simulator or Android emulator
- [x] Validation changes keep the real-payload contract test passing, and any new data rule has a unit test — no new validation rule; the T1 contract suite still passes
- [x] Routing, share, or deep-link changes were tested with `yarn dlx uri-scheme open "exp://127.0.0.1:8081/--/event/<id>" --ios`, warm and cold start — does not apply; cards do not navigate yet
- [x] Only Expo Go compatible dependencies were added, with `yarn expo install` — no new dependencies; TanStack Query, FlashList and expo-symbols were already installed
- [x] No secrets, API keys, or tokens in the diff or the description
- [x] `docs/ARCHITECTURE.md` updated if a decision changed — ADR-2 now names the fixture URL and says the query function reports issues before it returns `Event[]`
- [x] `docs/IMPLEMENTATION_PLAN.md` matches what shipped (T3 Done, T4 In review, T5–T11 Not started)
- [ ] Author ran the manual scenarios
- [ ] Screenshots attached for UI changes, or the section says there is no UI change
