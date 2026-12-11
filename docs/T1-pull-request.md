# feat(validation): normalise the event payload

Branch: `feat/T1-validation`
Base: `main`

## Description

The feed is messy, so the app now turns the raw payload into a strict `Event` list before anything else can use it. [ADR-3](ARCHITECTURE.md) keeps a lenient Zod `RawEvent` (every field nullish) and a strict domain `Event`. `normaliseEvents` is pure: it returns `{ events, issues }` and does not log. A later caller (T4) forwards each issue to `reportDataIssue`, which warns in dev only.

`startsAtMs` is epoch milliseconds so later tickets can sort and compare without parsing dates again. The API status is not stored. `cancelled` is `status === 'cancelled'`. Live, upcoming and past stay in T2's `deriveStatus`, because that needs `now` ([ADR-4](ARCHITECTURE.md)). V10 is therefore a documentation clarification, not a new decision.

A non-array payload throws `InvalidPayloadError`. Records that fail `safeParse`, have no zone, have no parseable date, or repeat an id already kept are dropped. Empty zone names and null cities are recovered from other records with the same zone id. If that recovery fails, the record is dropped.

## Changelog

CHANGELOG entry: null

Nothing on screen changed. The not-found copy is the same sentence; the apostrophe is now a string so the new Expo ESLint config accepts it.

## Related

Refs: T1
docs/IMPLEMENTATION_PLAN.md

## Acceptance criteria

- [x] One unit test per rule, using the real records from `bad-records.json`.
- [x] Contract test: the full payload gives 1,200 in and 1,192 out. The issue counts match the table: 7 dropped, 1 ID collision, 2 zone names recovered, 2 cities recovered, 6 type normalisations, and so on.
- [x] Any non-array payload is rejected with a typed error.

V14 has no real record, so that one test uses a synthetic zone id with an empty name.

## Manual testing

### Scenario: the contract holds on the real payload
Given the committed `fixtures/mobile-events.json`
When `normaliseEvents` runs on it
Then 1,200 records go in, 1,192 events come out, ids are unique, and `evt_76` is absent

### Scenario: a bad payload is rejected
Given a payload that is not an array (`null`, `{}`, `"x"`, or `42`)
When `normaliseEvents` runs
Then it throws `InvalidPayloadError` and creates no events

### Scenario: a rule change is caught
Given V12 clamping is skipped in `src/domain/normalise.ts`
When the V12 test and the contract test run
Then both fail
And the change is reverted afterwards

### Scenario: the Events screen still opens
Given the app is started with `yarn start` on Node 22
When Expo Go opens the Events tab
Then the cream Events screen is unchanged

## Screenshots

No UI change. The Events screen is the T0 placeholder.

## Pre-merge checklist

- [x] Title follows the format above
- [x] `yarn tsc --noEmit`, `yarn expo lint`, and `yarn test` passed (Node 22, `yarn test --watchman=false`: 4 suites, 22 tests)
- [ ] UI changes were run in Expo Go on the iOS simulator or Android emulator — no UI change; the "screen still opens" check is still for the author
- [x] Validation changes keep the real-payload contract test passing, and any new data rule has a unit test
- [x] Routing, share, or deep-link changes were tested with `yarn dlx uri-scheme open "exp://127.0.0.1:8081/--/event/<id>" --ios`, warm and cold start — does not apply; no route changes
- [x] Only Expo Go compatible dependencies were added, with `yarn expo install` (`@types/node` for the fixture reads, and the Expo ESLint default: `eslint` and `eslint-config-expo`)
- [x] No secrets, API keys, or tokens in the diff or the description
- [x] `docs/ARCHITECTURE.md` updated if a decision changed — clarified only: `normaliseEvents` stays pure, and V10 derivation stays in `deriveStatus`
- [x] `docs/IMPLEMENTATION_PLAN.md` matches what shipped
- [ ] Author ran the manual scenarios
- [x] Screenshots attached for UI changes, or the section says there is no UI change
