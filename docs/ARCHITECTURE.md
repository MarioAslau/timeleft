# Architecture

Event discovery screen for a React Native + Expo app. Scope is a 2-hour take-home, so every decision below is the lean version. Each ADR notes when to revisit it.

- **Data facts** come from profiling the full payload (1,200 records) with `scripts/profile-data.py`.
- **UI** follows the signed-off design canvas "Timeleft event discovery design". Screens: list, detail, card states, loading, error, empty, no results, not found.

---

## Decisions (ADR style)

### ADR-1: Fetch once, process on the device
- **Decision:** Fetch the static JSON (~1,200 events, ~417 KB) once. Search, filters, sort and stats all run on the device.
- **Why:** At this size it's the simplest option and still fast. The endpoint has no query parameters anyway.
- **Trade-off:** It won't scale to the real "1,000+ events per city per week" case: payload size, memory and JS-thread time all grow with it.
- **Revisit when:** the API supports pagination. Then move filtering and search to the server, with cursor pagination and the list driven by `useInfiniteQuery`.

### ADR-2: TanStack Query for server state
- **Decision:** `useQuery(['events'])`. The `queryFn` fetches the public fixture at `https://raw.githubusercontent.com/MarioAslau/timeleft/main/fixtures/mobile-events.json`, runs `normaliseEvents`, forwards every issue to `reportDataIssue`, and returns `Event[]`. The cache only ever holds validated `Event[]`.
- **Why:** It gives us loading/error states, retry, refetch for pull-to-refresh and a shared cache. The detail screen and the list read the same cache, so opening a detail screen from the list costs no extra request.
- **Trade-off:** It's an extra dependency for a single endpoint, but it's what a production app would use.
- **Out of scope:** persisting to disk for offline use, and the `onlineManager` / `focusManager` wiring.

### ADR-3: Lenient validation at the API boundary
- **Decision:** Use two types. `RawEvent` is a Zod schema in which every field is nullish. `Event` is the strict domain type. `normaliseEvents(raw[]) → { events, issues }` repairs what it can and drops only records it can't use. Each record is `safeParse`d separately, so one bad record never breaks the list.
- **Why:** The real payload has nulls, empty strings, casing variants, an ID collision and impossible capacity numbers (see Validation rules).
- **Issues:** Every repair or drop is reported through `reportDataIssue(kind, id, detail)`. In dev this logs to the console; in production it would go to Sentry or analytics.
- **Purity:** `normaliseEvents` is pure and returns `{ events, issues }`. It does not log. The caller forwards each issue to `reportDataIssue`.

### ADR-4: Status comes from the date, not the API
- **Decision:** `cancelled` is taken from the API. Everything else is derived as `deriveStatus(event, now)`:
  - `now < start` → `upcoming`
  - `start ≤ now < start + 2h` → `live`
  - `now ≥ start + 2h` → `past`
- **Why:** The API's status is stale. 22 events marked "upcoming" fall between 11 Nov and 11 Dec 2026, and 7 events marked "past" have future dates.
- **Assumption:** There's no duration in the data, so the live window is a fixed **2 hours** for every type.
- **`now`:** Every domain function takes `now` as epoch milliseconds, the same unit as `Event.startsAtMs`. That keeps them pure and makes the tests deterministic. The screen reads `now` on render, on pull-to-refresh and when the screen comes into focus. A `useNow()` hook that ticks every 60 seconds is P2.

### ADR-5: Locations keyed by ID; times shown in the event's local time
- **Decision:** City filters use `city.id`, and zones display as "Soho, London". A static map from city ID to IANA timezone (`src/domain/time.ts`) formats every time, and every weekday and "Today"/"Tomorrow", in the event's own timezone.
- **Why:** The zone names Soho and Centro each exist in two cities. Times in the data are UTC only, and several events fall near midnight (for example evt_813 is Saturday 21:30 in São Paulo but already Sunday in UTC).
- **City → timezone:**

  | ID | City | Timezone | ID | City | Timezone |
  |---|---|---|---|---|---|
  | 1 | Paris | Europe/Paris | 8 | Los Angeles | America/Los_Angeles |
  | 2 | Lyon | Europe/Paris | 9 | Kraków | Europe/Warsaw |
  | 3 | Málaga | Europe/Madrid | 10 | Zürich | Europe/Zurich |
  | 4 | Madrid | Europe/Madrid | 11 | London | Europe/London |
  | 5 | São Paulo | America/Sao_Paulo | 12 | Bangkok | Asia/Bangkok |
  | 6 | Manaus | America/Manaus | 13 | Melbourne | Australia/Melbourne |
  | 7 | New York | America/New_York | 14 | Lisboa | Europe/Lisbon |

- **Unmapped city:** show the time in UTC with a "UTC" label.
- **Formatting:** `zonedParts` uses `Intl.DateTimeFormat('en-US', { timeZone }).formatToParts`. Weekday and month names come from our own arrays, so Hermes and Node match, and en-GB's "Sept" never appears. There is no timezone library.
- **Risk:** Hermes support for `Intl.DateTimeFormat({ timeZone })` passed in T0 (`Sat 27 Mar at 21:30`). T2 checks `formatToParts` on the same event. If that fails, parse `format()` output. Still no timezone library.
- **Revisit when:** the API returns a timezone (or a local time) for each event.

### ADR-6: Search filters the list; it doesn't rank it
- **Decision:**
  - Normalise text by lowercasing, trimming and stripping accents.
  - Split the query into tokens. Every token must match at least one field (Fuse logical `$and` / `$or`).
  - **Type** matches on whole words only, so "run" doesn't match brunch.
  - **Zone and city** use fuzzy matching (Fuse, threshold 0.3). A hit counts only when its score is at most 0.45, so "montmatre" matches Montmartre and "soho" does not match Shoreditch.
  - Accents are stripped with NFD and the range U+0300–U+036F, not a Unicode property escape, so it does not depend on Hermes regex support.
  - The input is debounced (about 200 ms). The Fuse index is built once per dataset over the distinct zones, and its results are intersected with the active filters.
- **Order:** results keep the **user's selected sort**.
- **Why:** For broad queries like "paris", relevance scores are nearly identical, so ranking would be noise. It would also silently override the sort control.

### ADR-7: List layout (as designed)
- **Fixed header** (never scrolls; holds the only `TextInput`, so the keyboard never drops):
  - "Events" title (30/36, bold).
  - Search field: "Search type, area or city", with a clear (×) button when it has text.
  - **City chips:** a single-select horizontal row, "All cities" first, keyed by `city.id`.
- **List header** (memoised `ListHeaderComponent`, scrolls with the list):
  1. **Status tiles = the status filter.** Four tappable tiles: Live, Upcoming, Past, Cancelled. Each shows a count and a coloured dot. There's no separate row of status chips.
     - Multi-select; the default is Live + Upcoming.
     - Selected: black fill, white text, and a ✓ in the corner. Unselected: white with a border.
     - Counts are facet counts: every active filter except status.
  2. **Type chips:** "All types" plus types derived from the data, ordered by how many events use them (Dinner, Run, Drink, then Brunch; ties are alphabetical). Single-select, like the city chips: tapping the selected type returns to all types. `other` gets no chip.
  3. **Result row:** "612 events" on the left; a "Date | Spots left" segmented sort on the right.
- **Rows:** a FlashList of memoised `EventCard`s, each a single pressable that opens `event/[id]`. On the Date sort, a sticky day header sits above each local day: "Today", "Tomorrow", "Yesterday", or "Sun 13 Dec". The header uses the event's own calendar day. Spots left has no day headers, because those rows are not in day order.
- **Sort by date:** Live, then Upcoming (soonest first), then Past (most recent first), then Cancelled.
- **Sort by spots left:** live and upcoming events with a known booking count come first, most spots left first. Then live and upcoming events that are Unknown or TBC. Then past, then cancelled. Ties use the date order.
- **Pull-to-refresh** refetches the data and refreshes `now`.
- **Trade-off:** the status filter scrolls out of view on long lists. That's acceptable because the result count and the ✓ tiles show the state at the top.

### ADR-8: Local state for filters
- **Decision:** Filter, sort and search state lives in a `useReducer` on the list screen. There's no global store.
- **Why:** Only one screen uses it. The list stays mounted under the detail screen in the stack, so the state survives navigating back.
- **Revisit when:** filters need to persist across launches or be shared through the URL.

### ADR-9: One route for the detail screen and the deep link
- **Decision:** Expo Router's `app/event/[id].tsx` is both the detail screen and the deep-link target. There's no detail endpoint, so a cold-started link runs the same `useEvents()` query and looks the event up by ID. Back returns to the list. On SDK 58 that anchor is `unstable_settings.anchor = '(tabs)'`. When the screen was opened with no history, back replaces the list route instead.
- **Layout (as designed):**
  - **Top bar:** "‹ Events" back link, and a share icon button (`accessibilityLabel="Share event"`).
  - **Ended banner** for past events: "This event has ended · Details are shown for reference."
  - **Header:** type icon tile, type as the title, status badge, and "Zone, City".
  - **When:** "Sunday 13 December 2026", then "18:30 Madrid time · in 2 days". Relative time uses calendar days in the event's timezone: today, tomorrow or yesterday, then "in N days" up to 6 days, weeks up to 34 days, months up to 364 days, then years. A live event reads "today". When the device's IANA timezone differs from the event's, a third line reads "17:30 your time (London)". The place is the device zone's city. The same zone, including Paris and Lyon sharing `Europe/Paris`, shows no extra line.
  - **Where:** zone, then "City, Country".
  - **Availability:** a large headline ("41 spots left"), a bar, and "19 of 60 booked". For past events: headline "19 of 60 booked", subline "Bookings closed".
  - **Bottom button:** "Share with a friend". There's no Book button: booking is out of scope.
- **Other states:** loading (skeleton) and "Event not found" ("This link may be out of date, or the event is no longer listed.", with a "Browse events" button).
- **Share:** `Share.share` sends one message: readable text ("Dinner in Chamberí, Madrid · Sun 13 Dec, 18:30 Madrid time") and, on the next line, `Linking.createURL('/event/<id>')`. The URL is not also passed as a separate `url` field, so iOS does not show it twice and Android still receives it.
- **Trade-off:** In Expo Go the link is `exp://<LAN-IP>:8081/--/event/<id>`, so it only works on devices that can reach the dev server. A production build would use universal links / App Links (next steps).

### ADR-10: Only Expo Go-compatible dependencies
- **Decision:** Use JS-only packages, or native packages that ship with Expo Go (`@shopify/flash-list`). Install them with `yarn expo install`.
- **Dependencies:** `@tanstack/react-query`, `zod`, `fuse.js`, `@shopify/flash-list`, `@expo-google-fonts/inter`. For testing: `jest-expo` and `@testing-library/react-native`.
- **Font:** Inter, loaded with `useFonts` as one family at 400, 600, and 700. The splash stays up until the font has loaded or the load has failed. A failure hides the splash and leaves the system font.

### ADR-11: Testing strategy
- **Domain unit tests (Jest):** normalisation (one test per rule), status, availability (including every label string), time formatting, search, filters/sort and stats. Fixtures are the real bad records copied from the payload.
- **Contract test:** run `normaliseEvents` over the committed real payload and assert 1,200 in, 1,192 out, plus the issue counts by kind.
- **Screen tests (RNTL):** the list's loading, error, empty and populated states, plus typing "brixton", toggling Past, choosing London, and clearing filters. Day headers are asserted on the date sort, and they are absent after switching to spots left. The detail screen's copy is tested the same way: an upcoming event, a past event, the two missing ids, and the your-time line with a fixed device timezone. FlashList is mocked as FlatList in the Jest setup, because FlashList renders no rows without a layout.
- **Not tested, and why:** the cold-start URL and the native share sheet are verified by hand with commands in the README. E2E testing (Maestro) is a next step.

### ADR-12: Design tokens from the Timeleft palette
- **Decision:** All colours live in `src/theme/tokens.ts`; components never use raw hex values. Brand accents each carry **one** meaning. Where a raw brand colour fails 4.5:1 contrast as text, a darker shade of the same hue is used for text only.
- **Colours:**

  | Token | Value | Use |
  |---|---|---|
  | `bg` | `#F7F3ED` | Screen background, fixed header, top bar |
  | `surfaceMuted` | `#EFE8DE` | Date block, type icon tile, segmented control, banner, Past badge |
  | `surface` | `#FFFFFF` | Cards, search field, unselected chips and tiles |
  | `skeleton` | `#E8DFD2` | Skeleton blocks, capacity track |
  | `border` / `borderStrong` | `#E6DED2` / `#D8CFC2` | Card and section borders / unselected chips and tiles |
  | `ink` | `#111111` | Text, selected chips and tiles, primary button, normal capacity fill |
  | `inkMuted` | `#666362` | Secondary text (≥ 4.9:1 on every background) |
  | `inkSubtle` | `#4A4745` | Badge text on neutral backgrounds |
  | `live` | `#FFCA2C` | Live badge background (with `ink` text), Live dot |
  | `upcomingDot` / `upcomingBg` / `upcomingText` | `#C8C65A` / `#ECEBC6` / `#4F4E05` | Olive family: Upcoming dot (on black) / detail badge |
  | `almostFullFill` / `almostFullText` | `#F08A74` / `#9C3B2B` | Coral family: bar fill / "Almost full" label |
  | `cancelledBg` / `cancelledText` / `cancelledDot` | `#FDE3DE` / `#8A2E1F` / `#FCA89B` | Coral family: Cancelled badge / tile dot |
  | `pastFill` / `pastDot` | `#8A8682` | Past capacity fill, Past dot |

- **Spacing:** 4-pt scale; screen padding 16 (list) and 20 (detail); 10 between cards; 12 between header blocks.
- **Radius:** cards and sections 16; tiles 14; inputs and buttons 12–14; chips are fully rounded (22).
- **Type:** title 30/36 bold; card title 16 semibold; body 14–15; captions and labels 12–13; section labels 12 semibold uppercase with tracking.
- **Touch targets:** every chip, tile, button and row is at least 44 pt.

---

## UI components

| Component | Notes |
|---|---|
| `EventCard` | Date block (weekday, day, month in the event's timezone) · type icon and label · badge (Live, Past or Cancelled only; none for Upcoming) · "time · Zone, City", plus " · YYYY" when not the current year · `CapacityBar` and label. Cancelled cards have no bar. One accessibility label for the whole card. |
| `CapacityBar` | 6 pt (card) or 8 pt (detail) track. Fill colour comes from the availability state. Dashed empty track for TBC or unknown. `accessibilityRole="progressbar"` with the label "19 of 60 spots booked". |
| `StatusBadge` | 22–24 pt pill. Live has a dark dot. |
| `StatusTiles` | 4-column grid. `accessibilityRole="button"`, `accessibilityState={{ selected }}`, label "Upcoming, 612 events". |
| `Chip` | 44 pt pill. `accessibilityRole="button"`, `accessibilityState={{ selected }}`. |
| `SortToggle` | Two-segment control. Each segment is a button with `selected` state. |
| `StateView` | Shared layout for error, empty, no results and not found: icon tile, title, body and one button. |
| `DayHeader` | Sticky local-day label on the date sort. Opaque cream background so cards do not show through. |

**Availability labels** (pure function `availabilityLabel(event, status)`):

| Case | Label | Bar |
|---|---|---|
| Cancelled | none | none |
| Capacity 0 | "Capacity TBC" | dashed, empty |
| `booked` unknown | "Availability unknown" | dashed, empty |
| Past | "2 of 6 booked" | grey fill |
| 0 spots left (including overbooked once clamped) | "Full" | ink, 100% |
| ≥ 80% booked | "8 left · Almost full" | coral |
| Otherwise | "41 spots left" / "1 spot left" | ink |

Rows are checked from top to bottom, and the first match wins. 80% is inclusive, so 32 of 40 is "Almost full". Every real event with one spot left is 5 of 6, so it reads "1 left · Almost full". "1 spot left" is only the row below 80%, and no real record reaches it.

**Copy for each state:**

| State | Title | Body | Action |
|---|---|---|---|
| Loading | (skeleton: 4 tiles, chips, 5 cards; header shows disabled search) | none | none |
| Error | Couldn't load events | Check your connection and try again. | Try again (primary) |
| Empty feed | No events yet | New events are added every week. Pull down to refresh, or check back soon. | Refresh (secondary) |
| No results | No events match these filters | Drops the missing part: `Nothing for "x" in London.`, `Nothing for "x".`, `Nothing in London.`, or `Nothing matches these filters.` Then `Try another spelling, or clear your filters.` when there is search text, otherwise `Try clearing your filters.` | Clear filters (secondary) |
| Not found | Event not found | This link may be out of date, or the event is no longer listed. | Browse events (primary) |

---

## Validation rules

| # | Data issue (real IDs) | Count | Rule |
|---|---|---|---|
| V1 | `type` casing/whitespace: `Dinner` evt_484, `DRINK` evt_832, `" drink "` evt_489, `"run "` evt_233 | 4 | Trim and lowercase |
| V2 | `type` is `""` (evt_308) or `null` (evt_503) | 2 | Set to `other`; shown as "Other" with a calendar icon; no type chip |
| V3 | Type values beyond the main three (`brunch` ×2) | — | Type chips are **derived from the data**, not hardcoded. Unknown types are shown title-cased |
| V4 | Duplicate ID `evt_219`: two **different** events (Paris drink, London dinner) | 1 | Keep the first and report the other as an ID collision. "First" depends on array order: backend bug |
| V5 | `zone.name: ""`: evt_280 (id 5), evt_60 (id 17) | 2 | Recover the name from `zone.id` via the other records |
| V6 | `zone.city: null`: evt_530 (zone 10), evt_569 (zone 26) | 2 | Recover the city from `zone.id` (Madrid, London) |
| V7 | `zone: null`: evt_1147, evt_951, evt_995, evt_636 | 4 | **Drop** and report |
| V8 | `date: null`: evt_894, evt_76, evt_865 | 3 | **Drop** and report |
| V9 | `status` null (evt_132, evt_845, evt_417) or missing (evt_653, evt_615, evt_892, evt_841) | 7 | Derive from the date (ADR-4) |
| V10 | `status` contradicts the date: 26 marked upcoming are past, 7 marked past are upcoming | 33 | Derivation happens in `deriveStatus` (T2). `normalise` keeps only `cancelled` from the API status |
| V11 | `booked: null`: evt_559, evt_327, evt_414 | 3 | "Availability unknown"; sorted last |
| V12 | `booked > capacity`: evt_87, evt_361, evt_996, evt_1128 | 4 | Clamp to capacity, show "Full", report |
| V13 | `capacity: 0`: evt_41, evt_172, evt_114 | 3 | "Capacity TBC"; never divide by it; sorted last |
| V14 | Fallback when recovery (V5, V6) fails | — | Drop and report |

**Result: 1,200 in, 1,192 out** (7 dropped, 1 ID collision).

---

## Folder structure

```
README.md                    how to run, test, and open a deep link
docs/screenshots/            list, detail, and no-results
app/                         Expo Router
  _layout.tsx                QueryClientProvider, Stack, unstable_settings.anchor
  +html.tsx                  web document shell
  +not-found.tsx
  (tabs)/_layout.tsx         single "Events" tab (template's 2nd tab removed)
  (tabs)/index.tsx           list screen
  event/[id].tsx             detail screen + deep-link target
src/
  api/
    schema.ts                Zod RawEvent
    fetchEvents.ts           fetch + normaliseEvents
    useEvents.ts             useQuery hook
  domain/                    pure TS, no React; every time-based fn takes `now`
    types.ts                 Event, EventStatus, Availability
    normalise.ts             validation rules V1–V14
    status.ts                deriveStatus
    availability.ts          availabilityLabel (table above)
    time.ts                  city→timezone map, formatEventTime, your time, day headings
    search.ts                normaliseText, buildIndex, search
    filters.ts               reducer, applyFilters, sort
    stats.ts                 facet counts by status
    __tests__/
  theme/tokens.ts            ADR-12
  components/                EventCard, CapacityBar, StatusBadge, Chip, SortToggle, StateView, EventsSkeleton
  features/events/           FixedHeader, ListHeader, StatusTiles, DayHeader, copy, useEventFilters
  features/event-detail/     DetailSections, DetailSkeleton, EndedBanner, copy
  lib/                       reportDataIssue, share, useDebouncedValue
__tests__/                   list and detail screen tests
fixtures/
  mobile-events.json         snapshot of the real payload (contract test)
  bad-records.json           the anomalous records, verbatim
scripts/profile-data.py      evidence for the validation rules
```

---

## Open questions for product

1. **Duration:** how long does each event type last? This decides the "live" window, currently 2 hours for everything.
2. **Past and cancelled:** should past events be browsable at all? Should a cancelled event be visible to people who hadn't booked it?
3. **Status source:** does the backend own status (in which case the feed is stale and that should be fixed), or should clients derive it?
4. **ID uniqueness:** `evt_219` is two different events. Shared links depend on IDs being unique.
5. **Timezone:** can the API send the event's timezone or local time? Otherwise the city map has to be kept in sync by hand.
6. **Overbooking and capacity 0:** are these real states (waitlist, capacity not set yet) or bad data?
7. **Availability vs popularity:** is the priority "can I still get in" (spots left) or "what's popular" (fill %)? The "Almost full" threshold is currently 80%.
8. **Scale:** the "1,000+ events per city per week" figure needs a paginated, filterable API. What's the API roadmap?
9. **Detail screen content:** there's no description, address, price or host in the data. What should the detail screen offer beyond the list row?
10. **Default city:** should the list default to the user's city instead of "All cities"?
