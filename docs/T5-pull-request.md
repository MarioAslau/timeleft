# feat(events): add status tiles, filter chips, sort and no results

Branch: `feat/T5-filters-ui`
Base: `main`

## Description

The Events screen now uses the filter reducer from [ADR-7](ARCHITECTURE.md) and [ADR-8](ARCHITECTURE.md). The search field stays in the fixed header, so the keyboard is not dismissed when the results change. Typing waits about 200 ms before it filters. The × button clears the text at once.

City chips sit under the field: "All cities" first, then each city by id. The list header scrolls with the cards. It has four status tiles (Live and Upcoming selected by default), type chips ordered by how many events use them, a result count, and a Date or Spots left sort. Tile counts ignore the status selection and follow the city, type and search.

A filter that matches nothing keeps that header, with zero counts, and shows "No events match these filters". The body drops a missing query or city. "Clear filters" returns to the default selection and clears the field. An empty payload still shows "No events yet", which is separate from a filter with no matches.

## Changelog

- Added status tiles, city and type chips, search, and date or spots-left sorting to the Events list.
- Added a no-results state that keeps the filters on screen.

## Related

Refs: T5
docs/IMPLEMENTATION_PLAN.md

## Acceptance criteria

- [x] RNTL screen test (mocked fetch): typing "brixton" reduces the result count and rows to Brixton events.
- [x] RNTL screen test: pressing the "Past" tile toggles its `selected` state and the list then includes past events, most recent first.
- [x] The keyboard stays open while typing.
- [x] Choosing London updates the tile counts (facets).
- [x] "Clear filters" resets to the default state.

## Manual testing

### Scenario: the filters are on the list
Given `yarn start` and Expo Go on the iOS simulator
When the Events screen opens
Then the city chips start with "All cities"
And Live and Upcoming are selected, with a check mark
And the type chips read All types, Dinner, Run, Drink, Brunch
And the result row reads "N events" with Date selected

### Scenario: search stays focused
Given the list is showing
When `brixton` is typed
Then the keyboard stays open
And after a moment the count drops and every card reads Brixton, London
When × is tapped
Then the text clears and the count returns

### Scenario: Past and London
Given the list is showing
When the Past tile is tapped
Then it shows a check mark, and past events follow the upcoming ones, most recent first
When London is tapped
Then the tile counts and the list change
When All cities is tapped
Then the wider list returns

### Scenario: spots left
Given the list is showing
When Spots left is tapped
Then the first cards have the most spots left
When Date is tapped
Then the soonest events are first again

### Scenario: nothing matches
Given the list is showing
When `xyzzy` is typed
Then the tiles stay visible with 0 counts
And the screen reads "No events match these filters" and `Nothing for "xyzzy". Try another spelling, or clear your filters.`
When Clear filters is tapped
Then the field is empty, Live and Upcoming are selected, and All cities and Date are back

### Scenario: no status is selected
Given the list is showing
When Live and Upcoming are both deselected
Then the screen reads `Nothing matches these filters. Try clearing your filters.`
When Clear filters is tapped
Then the default selection returns

## Screenshots

UI states in this ticket: the populated list with tiles and chips, search narrowed to one area, spots-left sort, and no results.

- [ ] Populated list with tiles, chips and the date sort
- [ ] Brixton search
- [ ] Spots left sort
- [ ] No events match these filters

## Pre-merge checklist

- [x] Title follows the format above
- [x] `yarn tsc --noEmit`, `yarn expo lint`, and `yarn test` passed (Node 22; `yarn test --watchman=false`: 13 suites, 99 tests; `python3 scripts/profile-data.py --check` also passed)
- [ ] UI changes were run in Expo Go on the iOS simulator or Android emulator
- [x] Validation changes keep the real-payload contract test passing, and any new data rule has a unit test — no new validation rule; the T1 contract suite still passes
- [x] Routing, share, or deep-link changes were tested with `yarn dlx uri-scheme open "exp://127.0.0.1:8081/--/event/<id>" --ios`, warm and cold start — does not apply; cards do not navigate yet
- [x] Only Expo Go compatible dependencies were added, with `yarn expo install` — no new dependencies
- [x] No secrets, API keys, or tokens in the diff or the description
- [x] `docs/ARCHITECTURE.md` updated if a decision changed — type chips are ordered by count, and the no-results copy has four variants
- [x] `docs/IMPLEMENTATION_PLAN.md` matches what shipped (T4 Done, T5 In review, T6–T11 Not started)
- [ ] Author ran the manual scenarios
- [ ] Screenshots attached for UI changes, or the section says there is no UI change
