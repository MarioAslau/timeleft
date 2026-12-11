# feat(search): add search, filters, sort and status facets

Branch: `feat/T3-search`
Base: `main`

## Description

Search, filters, sort and the status counts are pure functions. Nothing on the list screen is wired up yet; that is T4 and T5. The rules follow [ADR-6](ARCHITECTURE.md) and [ADR-7](ARCHITECTURE.md).

`normaliseText` lowercases, trims and strips accents with NFD and the range U+0300–U+036F, so it does not depend on Hermes supporting Unicode property escapes. `buildIndex` builds one Fuse index over the 35 distinct zones, not all 1,192 events. A query is split into tokens that must all match. A token matches when it equals the whole type word, so "run" does not match brunch, or when a zone or city scores at most 0.45. That cutoff keeps "montmatre" on Montmartre and keeps "soho" off Shoreditch. An empty query means no search filter.

`filtersReducer` owns the query, the status selection, a single type, a city id and the sort. The default is Live and Upcoming, all cities, all types, sorted by date. Tapping the selected type clears it. Clearing any status is allowed, and an empty selection matches nothing. `applyFilters` intersects status, type, city and the search ids. Date sort is live, then upcoming soonest first, then past most recent first, then cancelled. Spots left puts live and upcoming events with a known count first, most spots first, then Unknown and TBC, then past, then cancelled. Ties use the date order.

`statusCounts` applies every filter except the status selection, then counts by derived status. The placeholder screen also shows `normaliseText('Zürich · Malasaña')`, which reads "zurich · malasana", so Expo Go can prove `String.prototype.normalize` on Hermes.

## Changelog

CHANGELOG entry: null

## Related

Refs: T3
docs/IMPLEMENTATION_PLAN.md

## Acceptance criteria

- [x] "run" returns no brunch events.
- [x] "malasana" matches Malasaña; "zurich" matches Zürich.
- [x] "montmatre" (a typo) matches Montmartre.
- [x] "dinner paris" returns only dinners in Paris.
- [x] Filtering by London's city ID doesn't include Soho, Málaga.
- [x] Sorting by date gives live → upcoming ascending → past descending → cancelled.
- [x] Sorting by spots left puts unknown and TBC last.
- [x] The stats ignore the status filter but respect the city filter and the search.
- [x] `clear` returns to the default state.

## Manual testing

### Scenario: the domain suites pass
Given Node 22 and the committed fixtures
When `yarn test --watchman=false` runs
Then search, filters, stats and the T1 and T2 suites all pass

### Scenario: the Montmartre typo stays on Montmartre
Given the real payload
When `yarn test --watchman=false -t "montmatre"` runs
Then the test passes and the matches are only Montmartre events

### Scenario: Hermes strips accents
Given `yarn start` and Expo Go on the iOS simulator
When the Events screen opens
Then it still shows the evt_813 lines, plus "zurich · malasana"

### Scenario: normalize fails on the device
Given `String.prototype.normalize` throws
When the Events screen opens
Then the cream screen still opens and shows the error text instead of "zurich · malasana"

### Scenario: a looser score cutoff is caught
Given `MAX_SCORE` is set to 0.6
When the search tests run
Then the "soho" test fails because Shoreditch is included
And the change is reverted afterwards

## Screenshots

The only visible change is one extra placeholder line. There is no designed loading, error, empty or populated list in this ticket.

- [ ] Events placeholder with "zurich · malasana"

## Pre-merge checklist

- [x] Title follows the format above
- [x] `yarn tsc --noEmit`, `yarn expo lint`, and `yarn test` passed (Node 22; `yarn test --watchman=false`: 10 suites, 71 tests; `python3 scripts/profile-data.py --check` also passed)
- [ ] UI changes were run in Expo Go on the iOS simulator or Android emulator — the accent line still needs the author's Hermes check
- [x] Validation changes keep the real-payload contract test passing, and any new data rule has a unit test — no new validation rule; the T1 contract suite still passes
- [x] Routing, share, or deep-link changes were tested with `yarn dlx uri-scheme open "exp://127.0.0.1:8081/--/event/<id>" --ios`, warm and cold start — does not apply; no route changes
- [x] Only Expo Go compatible dependencies were added, with `yarn expo install` — no new dependencies; Fuse was already installed
- [x] No secrets, API keys, or tokens in the diff or the description
- [x] `docs/ARCHITECTURE.md` updated if a decision changed — clarified only: the index is distinct zones, the score cutoff is 0.45, type chips are single-select, and spots left is grouped
- [x] `docs/IMPLEMENTATION_PLAN.md` matches what shipped (T2 Done, T3 In review, T4–T11 Not started)
- [ ] Author ran the manual scenarios
- [ ] Screenshots attached for UI changes, or the section says there is no UI change — the placeholder gained one line; the shot is not attached yet
