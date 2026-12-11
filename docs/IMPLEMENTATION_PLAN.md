# Implementation plan

Each ticket is one branch and one PR, merged with a **merge commit, not a squash**, so the git history stays visible. Every PR must pass `yarn test` and `yarn tsc --noEmit`, must run in Expo Go, and must match its screen on the design canvas.

**Priorities:**
- **P0:** must ship (about 120 min in total, which is tight).
- **P1:** if time allows.
- **P2:** goes in the README as next steps.

If P0 runs over, cut in this order: skeleton → empty to plain text → fewer search tests. Never cut the contract test or the README.

---

## P0

### T0 · Scaffold and theme (10 min)

**Status:** Done

- Run `yarn create expo-app --template tabs`. Remove the second tab, the modal and `EditScreenInfo`. Rename the first tab to "Events". Hide the tab bar (there's only one tab).
- `yarn expo install @tanstack/react-query zod fuse.js @shopify/flash-list`.
- Dev dependencies: `jest-expo` and `@testing-library/react-native`.
- Jest setup that mocks FlashList as FlatList.
- Confirm the `scheme` in `app.json`.
- `src/theme/tokens.ts` with the ADR-12 colours, spacing, radius and type scale. Set the screen background to `bg` (`#F7F3ED`).
- Add `scripts/profile-data.py`, `fixtures/mobile-events.json` and `fixtures/bad-records.json`.
- **Spike:** render `new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', … })` in the simulator and check the result.

**Acceptance:**
- The app opens in Expo Go with a cream background and a single "Events" screen.
- `yarn test` passes one smoke test, and `yarn tsc --noEmit` is clean.
- No raw hex values appear outside `tokens.ts`.
- The Intl spike result is noted in the PR description.

### T1 · Validation layer (20 min)

**Status:** Done

- `src/api/schema.ts`: Zod `RawEvent`, with every field nullish.
- `src/domain/types.ts`: the strict `Event` type.
- `src/domain/normalise.ts`: rules V1–V14 (see ARCHITECTURE.md).
- `src/lib/reportDataIssue.ts`.

**Acceptance:**
- One unit test per rule, using the real records from `bad-records.json`.
- Contract test: the full payload gives 1,200 in and 1,192 out. The issue counts match the table: 7 dropped, 1 ID collision, 2 zone names recovered, 2 cities recovered, 6 type normalisations, and so on.
- Any non-array payload is rejected with a typed error.

### T2 · Status, availability, time (15 min)

**Status:** Done

- `status.ts`: `deriveStatus(event, now)` with a 2-hour live window; `cancelled` comes from the API.
- `availability.ts`: `availabilityLabel` returns `{ label, fill, tone }` exactly as in the ARCHITECTURE.md availability table.
- `time.ts`: the city→timezone map, plus formatters for:
  - The card date block (`SUN`, `13`, `DEC`).
  - The card time ("18:30", or "08:00 · 2028" outside the current year).
  - The detail date ("Sunday 13 December 2026" and "18:30 Madrid time · in 2 days").
  - A UTC fallback.

**Decision:** 80% or more booked wins over the count, so every real one-left event (5 of 6) reads "1 left · Almost full". "1 spot left" is tested with a synthetic 3-of-4 record. Relative time uses calendar days in the event's timezone: days up to 6, weeks up to 34 days, months up to 364 days, then years.

**Acceptance (tests):**
- Status boundaries: `now` is exactly at start, at start + 2h, and 1 ms before. A "past" record dated in the future comes out `upcoming`; a stale "upcoming" comes out `past`; a cancelled event in the future stays `cancelled`.
- Availability, one test per row of the table:
  - "Capacity TBC" (capacity 0)
  - "Availability unknown"
  - "2 of 6 booked" (past)
  - "Full" (including evt_1128, which is overbooked)
  - "8 left · Almost full" (32 of 40)
  - "1 spot left" (synthetic 3 of 4; no real record is under 80% with one spot left)
  - "41 spots left"
  - no label for cancelled events
- Times near midnight: evt_813 is Saturday 21:30 in São Paulo (the date block shows SAT), and evt_1170 is 01:00 on New Year's Day in Paris.

### T3 · Search, filters, sort, stats (15 min)

**Status:** Done (merged in PR #4)

- `search.ts`: `normaliseText` and `buildIndex`. The query is split into tokens combined with AND. Type matches whole words; zone and city match fuzzily.
- `filters.ts`: the reducer (`setQuery`, `toggleStatus`, `toggleType`, `setCity`, `setSort`, `clear`). Default state: Live + Upcoming, all cities, all types, sorted by date.
- `applyFilters` and `sortEvents`.
- `stats.ts`: facet counts by status (every filter except status).

**Decision:** Type chips are single-select: tapping the selected type returns to all types. Spots left sorts live and upcoming with a known count first (most spots first), then Unknown and TBC, then past, then cancelled. An empty status selection matches nothing. Fuse uses threshold 0.3, and a hit counts only when its score is at most 0.45.

**Acceptance (tests):**
- "run" returns no brunch events.
- "malasana" matches Malasaña; "zurich" matches Zürich.
- "montmatre" (a typo) matches Montmartre.
- "dinner paris" returns only dinners in Paris.
- Filtering by London's city ID doesn't include Soho, Málaga.
- Sorting by date gives live → upcoming ascending → past descending → cancelled.
- Sorting by spots left puts unknown and TBC last.
- The stats ignore the status filter but respect the city filter and the search.
- `clear` returns to the default state.

### T4 · Data hook, list and EventCard (20 min)

**Status:** Done (merged in PR #5)

- `useEvents()`: TanStack Query, where the `queryFn` runs fetch + `normaliseEvents`.
- The **fixed header** from the design: "Events" title and search field. City chips come in T5.
- FlashList with a memoised `EventCard` matching the design's card-states board:
  - Date block, type icon and label, badge (Live, Past or Cancelled only), "time · Zone, City", `CapacityBar` and label.
  - Card: white with a border and 16 pt radius; 10 pt between cards.
- `now` is read on render, on pull-to-refresh and on screen focus (`useFocusEffect`).
- **Loading:** the skeleton exactly as in the Loading artboard.
- **Error:** the `StateView` with "Couldn't load events" and a "Try again" button that calls `refetch`.
- **Empty feed:** `StateView` "No events yet" with a "Refresh" button.

**Decision:** The feed is `https://raw.githubusercontent.com/MarioAslau/timeleft/main/fixtures/mobile-events.json`. The card-state records are evt_1197, evt_501, evt_1128, evt_895, evt_588, evt_559, evt_114, evt_113, evt_308 and evt_1170. The search field is visible and does not filter until T5. Cards do not navigate until T6.

**Acceptance:**
- On launch, the skeleton shows, then the list of Live + Upcoming events, soonest first.
- The card-states board is reproducible: each of the 10 real records on it renders with the same label, badge and bar.
- Pull-to-refresh refetches the data and recalculates statuses.
- With the network off, the error state appears and "Try again" recovers.
- Each card is one accessible element: "Dinner, Sunday 13 December at 18:30, Chamberí, Madrid, 41 of 60 spots left". The bar has `progressbar` semantics.

### T5 · Filters UI: tiles, chips, sort, no results (15 min)

**Status:** Done (merged in PR #6)

- **Fixed header:** city chips (single-select, "All cities" first, by ID) below the search field. A clear (×) button appears in the search field when it has text. Search is debounced at about 200 ms.
- **List header (memoised):**
  - `StatusTiles`: multi-select, default Live + Upcoming. Selected = black fill + ✓; unselected = white with the strong border.
  - Type chips derived from the data.
  - Result count with the "Date | Spots left" segmented sort.
- **No results:** the tiles stay visible with zero counts, then `StateView` "No events match these filters" with a "Clear filters" button.
- **Accessibility:** every tile, chip and segment has `accessibilityRole="button"` and `accessibilityState={{ selected }}`. Tile labels read "Upcoming, 612 events". All are at least 44 pt.

**Decision:** Type chips follow the event count: Dinner, Run, Drink, then Brunch. `other` has no chip. The no-results body drops a missing query or city, so it reads `Nothing for "x" in London.`, `Nothing for "x".`, `Nothing in London.`, or `Nothing matches these filters.`. With search text it continues `Try another spelling, or clear your filters.`; otherwise `Try clearing your filters.`. "Clear filters" also clears the field. The × button clears the search at once, without waiting for the debounce.

**Acceptance:**
- RNTL screen test (mocked fetch): typing "brixton" reduces the result count and rows to Brixton events.
- RNTL screen test: pressing the "Past" tile toggles its `selected` state and the list then includes past events, most recent first.
- The keyboard stays open while typing.
- Choosing London updates the tile counts (facets).
- "Clear filters" resets to the default state.

### T6 · Detail, share, deep link (15 min)

**Status:** Done (merged in PR #7)

- `app/event/[id].tsx` matching the Detail artboard:
  - Top bar: "‹ Events" and a share icon.
  - Header: icon tile, title and badge, "Zone, City".
  - "When", "Where" and "Availability" sections.
  - Bottom "Share with a friend" button.
- **Past events:** the "This event has ended" banner, a Past badge, the headline "19 of 60 booked" and the subline "Bookings closed".
- **"Event not found"** uses `StateView` with a "Browse events" button.
- `share.ts`: readable text plus `Linking.createURL('/event/<id>')`. Both share buttons call it.

**Decision:** A cancelled event has no availability section, matching the card. Every past event uses "Bookings closed" as the subline, including unknown and TBC. The share URL is one line of the message, not a separate `url` field. Back uses the existing `unstable_settings.anchor`.

**Acceptance:**
- Tapping a card opens the detail screen; back returns to the list with filters and scroll position intact.
- `xcrun simctl openurl booted "exp://127.0.0.1:8081/--/event/evt_113"` opens on a cold start, and back goes to the list. The Android `adb` equivalent is in the README.
- `evt_76` (dropped) and `evt_999999` show "Event not found".
- A past event shows the ended banner and the "booked" wording, never "went".
- The share sheet opens with the text and the link.

### T7 · README and submission (10 min)

**Status:** Done (merged in PR #8)

**Decision:** The AI conversation history is sent with the submission email, not committed. Screenshots live in docs/screenshots/.

- README sections:
  - How to run, how to test, and the deep-link commands.
  - Decisions: a link to ARCHITECTURE.md, plus screenshots of the list, detail and one state.
  - Validation results: 1,200 → 1,192, with the table.
  - What was tested and why.
  - Ambiguities: the open questions.
  - What's next: the P1 and P2 tickets.
  - Known limitations: Expo Go links only work on the LAN, there's no booking, the 2-hour live window is assumed, and the system font is used.
- The AI conversation history is sent with the submission email.

**Acceptance:** a fresh `git clone`, `yarn` and `yarn start` works from the README alone.

---

## P1 (if time allows)
- **T8 · "Your time" line:** on the detail screen, show "17:30 your time (London)" when the device's timezone differs from the event's. Tested with a fixed device timezone. **Status:** In review
  **Decision:** The line is hidden when the device IANA zone equals the event zone. The place is the device zone's city (`Europe/London` becomes `London`).
- **T9 · Inter font:** `@expo-google-fonts/inter` with `useFonts`, and the splash screen held until it loads. **Status:** In review
  **Decision:** Inter is one family at 400, 600, and 700, so the existing weights still pick the face. If the font fails to load, the splash hides and the system font is used.
- **T10 · Group the list by day:** sticky section headers ("Today", "Tomorrow", "Sat 13 Dec") in the event's local day. **Status:** In review
  **Decision:** Headers are on the Date sort only, including `Yesterday`. Spots left stays a flat list.
- **T11 · Polish pass:** check dark mode (or pin light mode explicitly), check large font sizes don't clip cards, and check list performance with release-like settings. **Status:** Not started

## P2 (next steps for the README)
- A `useNow()` hook that ticks every 60 seconds, so live → past updates while the screen is open.
- "More events in this zone" on the detail screen.
- Persist the query cache to disk for offline use and fast cold starts; wire up NetInfo `onlineManager`.
- Universal links / App Links in a development build, with a web fallback page for shared links.
- `reportDataIssue` → Sentry, with a dashboard of data-quality issues.
- A server-side paginated, filterable API and `useInfiniteQuery` (ADR-1).
- E2E tests (Maestro): browse → filter → detail → share, and a cold-start deep link.
- Persist the filters, or put them in the URL so a filtered view can be shared.
- Booking flow (the detail screen has room for a primary "Book" button above Share).

---

## Diary

### 2026-12-11 · T0

Scaffolded the Expo tabs app into a single cream Events screen, hid the tab bar, and added `src/theme/tokens.ts`. The Hermes Intl spike for evt_813 rendered `Sat 27 Mar at 21:30`. Switched the project and the docs from npm to Yarn.

### 2026-12-11 · T1

Shipped the validation layer: a lenient Zod `RawEvent`, the strict `Event` type, pure `normaliseEvents`, and dev-only `reportDataIssue`. The full payload is 1,200 in and 1,192 out. Issue counts: `zone_missing` 4, `date_missing` 3, `id_collision` 1, `zone_name_recovered` 2, `city_recovered` 2, `type_normalised` 6, `status_missing` 7, `overbooked_clamped` 4, `booked_unknown` 3, `capacity_unset` 3. `schema_invalid` and `zone_unrecoverable` are 0 on the real payload. V10 is not repaired here: `normalise` keeps only `cancelled`, and `deriveStatus` in T2 reads the date. Accepted the Expo ESLint default so `yarn expo lint` can run.

### 2026-12-11 · T2

Shipped `deriveStatus`, `availabilityLabel`, and the timezone formatters. `now` is epoch milliseconds. The live window is 2 hours, and cancelled still wins. Availability follows the table order, with 80% inclusive, so evt_712 (5 of 6) is "1 left · Almost full" and "1 spot left" is a synthetic 3 of 4. Relative time is calendar days in the event's zone: days, then weeks, then months, then years. evt_813 is Saturday 27 March 2027, 21:30 São Paulo time, which is "in 3 months" from the reference instant (106 days; the week count is 15, but weeks stop at 34 days). The placeholder screen now renders those two lines through `time.ts`. No timezone library.

### 2026-12-11 · T3

Shipped search, filters, sort and status facets as pure functions. The Fuse index covers the 35 distinct zones, not every event. A token matches a whole type word or a zone or city whose score is at most 0.45, and tokens combine with AND. Type selection is single-select. Spots left puts bookable events first, then Unknown and TBC, then past, then cancelled. `statusCounts` ignores the status selection and keeps the city, type and search. The placeholder also shows `normaliseText('Zürich · Malasaña')` as "zurich · malasana" so Hermes `normalize` can be checked. Debounce and the screen reducer stay in T5.

### 2026-12-11 · T4

Replaced the placeholder with the Events list. `fetchEvents` loads the public fixture, normalises it, and reports every data issue before the cache stores `Event[]`. The screen shows a skeleton, then Live and Upcoming cards soonest first, with an error state and an empty state. Search is on screen and does not filter yet. Cards do not open a detail screen yet. Android draws the type's initial in the icon tile because SF Symbols are iOS-only.

### 2026-12-11 · T5

Wired the filter reducer into the Events screen. Search waits about 200 ms, and the × clears it at once. City chips sit in the fixed header, "All cities" first. The scrolling header has the status tiles, type chips ordered by how many events use them, the result count, and the Date or Spots left sort. A filter that matches nothing keeps the tiles on screen and shows "No events match these filters".

### 2026-12-11 · T6

Added the event detail route. A card opens it, and the list stays mounted so filters and scroll survive the trip back. A cold link uses the same screen. Past events show the ended banner and "Bookings closed", never "went". Cancelled events have no availability section. Both share buttons send one message: the event sentence, then the `exp://` link on its own line.

### 2026-12-11 · T7

Wrote the README a reviewer can follow on its own: how to run, how to test, and the deep-link commands, plus the validation table, the open questions, and what comes next. Screenshots of the list, an upcoming detail, and a search with no matches are in docs/screenshots/. The AI conversation history goes out with the submission email.

### 2026-12-11 · T8–T10

The detail screen adds "17:30 your time (London)" when the phone's timezone differs from the event's. Inter loads before the splash hides, and a failed load falls back to the system font. The date-sorted list groups cards under sticky local-day headers: Today, Tomorrow, Yesterday, or "Sun 13 Dec". Spots left stays a flat list.
