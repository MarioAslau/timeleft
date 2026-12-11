# Timeleft

A mobile event list for Timeleft. It loads one public feed, checks every record on the device, and shows what is on soonest, grouped by the event's local day. Tap a card for the time, the place, and a link you can share. When the phone's timezone differs from the event's, the detail screen also shows that time.

The app runs in Expo Go. The stack is Expo SDK 58, Expo Router, TanStack Query, Zod, Fuse.js, and FlashList. The UI uses Inter.

## How to run

You need:

- Node 22. This repo has an `.nvmrc`, so `nvm use` selects it.
- Yarn 1 (`packageManager` is `yarn@1.22.22`).
- Expo Go on a phone, or the iOS Simulator, or an Android emulator.

```bash
git clone https://github.com/MarioAslau/timeleft.git
cd timeleft
nvm use
yarn
yarn start
```

Press `i` for the iOS Simulator, `a` for the Android emulator, or scan the QR code with Expo Go. The list loads from the public fixture on GitHub, so the phone or simulator needs a network connection.

## How to test

```bash
yarn test
yarn tsc --noEmit
yarn expo lint
python3 scripts/profile-data.py --check
```

If Jest cannot start Watchman, run `yarn test --watchman=false`.

## Deep links

Start the dev server first. These open an event in Expo Go. `evt_113` is a real event. `evt_76` was dropped during validation, and `evt_999999` is not in the feed: both show "Event not found".

iOS Simulator:

```bash
xcrun simctl openurl booted "exp://127.0.0.1:8081/--/event/evt_113"
```

Android emulator (`10.0.2.2` is the emulator's address for the computer running Metro):

```bash
adb shell am start -a android.intent.action.VIEW -d "exp://10.0.2.2:8081/--/event/evt_113" host.exp.exponent
```

On a physical phone, replace the host with the LAN address printed by `yarn start`. An Expo Go link only works on a device that can reach that dev server.

## Decisions

The reasoning is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). The ticket order is in [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md).

- The app fetches the feed once and does the filtering, sorting, and validation on the device.
- Validation is lenient: a bad field is repaired or the record is dropped, and the rest of the feed still shows.
- Status comes from the event date. The API status is kept only when it says cancelled.
- Times are shown in the event's city. On the detail screen, a different phone timezone adds a line such as "17:30 your time (London)".
- The Date sort groups cards under a sticky day header: Today, Tomorrow, Yesterday, or "Sun 13 Dec". Spots left leaves the list flat.
- Search narrows the list. It does not reorder it.
- `app/event/[id].tsx` is both the detail screen and the deep-link target.
- The UI font is Inter. If it fails to load, the splash still hides and the system font is used.

The blue button in the corner of these shots is Expo Go's developer menu.

![Events list grouped by local day](docs/screenshots/list.png)

![Detail for a dinner in Chamberí, with your time in London](docs/screenshots/detail.png)

![No events match a search for zzz](docs/screenshots/state-no-results.png)

## Validation results

The committed payload is 1,200 records in and 1,192 events out. Seven records are dropped (four with no zone, three with no date) and one duplicate id is discarded.

| Issue | Count |
|---|---|
| `zone_missing` | 4 |
| `date_missing` | 3 |
| `id_collision` | 1 |
| `zone_name_recovered` | 2 |
| `city_recovered` | 2 |
| `type_normalised` | 6 |
| `status_missing` | 7 |
| `overbooked_clamped` | 4 |
| `booked_unknown` | 3 |
| `capacity_unset` | 3 |

`schema_invalid` and `zone_unrecoverable` are 0 on this payload. The rule behind each count is the V1–V14 table in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#validation-rules).

## What was tested and why

Domain functions are pure and take `now` as epoch milliseconds, so status, availability, time, search, filters, and stats are unit-tested against the awkward records in the real feed. A contract test runs `normaliseEvents` over `fixtures/mobile-events.json` and asserts 1,200 in, 1,192 out, and the issue counts above. Screen tests (React Native Testing Library) cover the list's loading, error, empty, and populated states, the filters, and the detail copy: an upcoming event, a past event, and the two missing ids. The your-time line is tested with a fixed device timezone. Day headers are tested on the date sort, and they are absent after switching to spots left.

The latest run is 15 suites and 118 tests.

Two things are checked by hand, with the commands above: a cold-start URL, and the native share sheet. An end-to-end suite is a next step.

## Ambiguities

These are open product questions. The longer version is [Open questions for product](docs/ARCHITECTURE.md#open-questions-for-product).

1. How long does each event type last? The live window is 2 hours for every type until that is known.
2. Should past events stay browsable, and should a cancelled event stay visible to someone who had not booked?
3. Does the backend own status, or should every client derive it from the date?
4. `evt_219` is two different events. Shared links need unique ids.
5. Can the API send the event's timezone? The city-to-timezone map is maintained by hand.
6. Are overbooking and a capacity of 0 real states, or bad data?
7. Is the priority "can I still get in" or "what is popular"? "Almost full" is 80% booked.
8. The "1,000+ events per city per week" scale needs a paginated API. What is the roadmap?
9. The feed has no description, address, price, or host. What else should the detail screen show?
10. Should the list open on the user's city instead of "All cities"?

## What's next

If there is time:

- **Polish.** Dark mode (or pin light mode), large type that must not clip a card, and list performance with release-like settings.

After that:

- A clock that ticks every 60 seconds, so a live event becomes past while the screen is open.
- "More events in this zone" on the detail screen.
- Persist the query cache for offline use and a fast cold start.
- Universal links and App Links in a development build, with a web page for shared links.
- Send data-quality reports to Sentry.
- A paginated, filterable API.
- End-to-end tests: browse, filter, open, share, and a cold deep link.
- Persist the filters, or put them in the URL so a filtered view can be shared.
- A booking flow. The detail screen has room for a Book button above Share.

## Known limitations

- An Expo Go link only works for a device on the same network as the dev server.
- There is no booking.
- The live window is assumed to be 2 hours for every event type.
- If Inter fails to load, the UI uses the system font.
- An event does not move from live to past on its own while the list is open.
- Android draws the event type's initial in the icon tile. SF Symbols are iOS-only.

## AI conversation history

The conversation history for this project is attached to the submission email.
