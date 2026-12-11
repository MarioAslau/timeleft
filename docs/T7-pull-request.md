# docs: add the README and submission screenshots

Branch: `feat/T7-readme`
Base: `main`

## Description

The repo had no README, so a reviewer could not run the app from the repository alone. This adds one: how to run, how to test, the deep-link commands, the decisions, the validation results, what the tests cover, the open questions, the next tickets, and the known limitations. The reasoning stays in [docs/ARCHITECTURE.md](ARCHITECTURE.md).

Screenshots of the list, an upcoming detail, and a search with no matches are in `docs/screenshots/`. The AI conversation history is sent with the submission email.

## Changelog

- Added a README with run, test, and deep-link instructions.
- Added screenshots of the list, an event, and a search with no matches.

## Related

Refs: T7
docs/IMPLEMENTATION_PLAN.md

## Acceptance criteria

- [x] A fresh `git clone`, `yarn` and `yarn start` works from the README alone.

Checked by cloning committed `main` into a temporary directory, running `yarn --frozen-lockfile` and `yarn tsc --noEmit`, then `CI=1 yarn start --port 8099`. Metro answered `packager-status:running`. Port 8099 was used because 8081 was already this project's dev server. The README's `yarn start` uses 8081.

## Manual testing

### Scenario: the README is enough
Given a new directory and Node 22
When the README's clone, `nvm use`, `yarn`, and `yarn start` steps are followed and `i` is pressed
Then Expo Go opens and the events list loads

### Scenario: a cold deep link
Given `yarn start` is running and Expo Go is closed
When `xcrun simctl openurl booted "exp://127.0.0.1:8081/--/event/evt_113"` runs
Then the detail screen opens
When back is pressed
Then the list is showing

### Scenario: a missing event
Given the simulator is booted
When the same command runs for `evt_76` and then `evt_999999`
Then both show "Event not found"

### Scenario: Android, when an emulator is connected
Given an Android emulator can reach the dev server
When `adb shell am start -a android.intent.action.VIEW -d "exp://10.0.2.2:8081/--/event/evt_113" host.exp.exponent` runs
Then the detail screen opens

### Scenario: the test commands
Given the README's test section
When `yarn test`, `yarn tsc --noEmit`, `yarn expo lint`, and `python3 scripts/profile-data.py --check` run
Then each one passes

## Screenshots

Captured from Expo Go on the iOS simulator and committed in `docs/screenshots/`. The blue button is Expo Go's developer menu.

- [x] List, default filters (`docs/screenshots/list.png`)
- [x] Upcoming detail, 41 spots left (`docs/screenshots/detail.png`)
- [x] No results for "zzz" (`docs/screenshots/state-no-results.png`)

## Pre-merge checklist

- [x] Title follows the format above
- [x] `yarn tsc --noEmit`, `yarn expo lint`, and `yarn test` passed (Node 22; `yarn test --watchman=false`: 15 suites, 110 tests; `python3 scripts/profile-data.py --check` also passed)
- [x] UI changes were run in Expo Go on the iOS simulator or Android emulator — no UI code in this PR; the three screenshots were taken in Expo Go on the iOS simulator
- [x] Validation changes keep the real-payload contract test passing, and any new data rule has a unit test — no new validation rule; the T1 contract suite still passes
- [x] Routing, share, or deep-link changes were tested with `yarn dlx uri-scheme open "exp://127.0.0.1:8081/--/event/<id>" --ios`, warm and cold start — no routing code in this PR. The README's `xcrun simctl openurl` command was used for a cold start of `evt_1197` while taking the detail screenshot
- [x] Only Expo Go compatible dependencies were added, with `yarn expo install` — no new dependencies
- [x] No secrets, API keys, or tokens in the diff or the description
- [x] `docs/ARCHITECTURE.md` updated if a decision changed — no decision changed; the folder structure now names the SDK 58 anchor and the files added in T5 and T6
- [x] `docs/IMPLEMENTATION_PLAN.md` matches what shipped (T6 Done in PR #7, T7 In review, T8–T11 Not started)
- [ ] Author ran the manual scenarios
- [x] Screenshots attached for UI changes, or the section says there is no UI change
