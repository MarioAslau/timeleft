#!/usr/bin/env python3
"""Profile the committed events payload against the architecture validation table.

The reference instant is pinned. Wall-clock time would move the V10 counts
after 11 Dec 2026, and those counts are the evidence in ARCHITECTURE.md.
"""

import argparse
import json
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

REFERENCE_NOW = datetime(2026, 12, 11, 12, 0, tzinfo=timezone.utc)
ROOT = Path(__file__).resolve().parents[1]
DEFAULT_PAYLOAD = ROOT / "fixtures" / "mobile-events.json"
DEFAULT_BAD_RECORDS = ROOT / "fixtures" / "bad-records.json"

EXPECTED = {
    "records": 1200,
    "id_collisions": 1,
    "V1": 4,
    "V2": 2,
    "V3": 2,
    "V4": 2,
    "V5": 2,
    "V6": 2,
    "V7": 4,
    "V8": 3,
    "V9": 7,
    "V10_upcoming_but_past": 26,
    "V10_past_but_upcoming": 7,
    "V11": 3,
    "V12": 4,
    "V13": 3,
}


def parse_date(value):
    if not isinstance(value, str) or not value:
        return None
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def is_v1(event):
    event_type = event.get("type")
    if not isinstance(event_type, str) or event_type.strip() == "":
        return False
    return event_type != event_type.strip().lower()


def classify(events, now):
    id_counts = Counter(event.get("id") for event in events)
    groups = {rule: [] for rule in (
        "V1", "V2", "V3", "V4", "V5", "V6", "V7", "V8", "V9", "V10", "V11", "V12", "V13",
    )}
    v10_upcoming_but_past = []
    v10_past_but_upcoming = []

    for event in events:
        if is_v1(event):
            groups["V1"].append(event)
        if event.get("type") in ("", None):
            groups["V2"].append(event)
        event_type = event.get("type")
        if isinstance(event_type, str) and event_type.strip().lower() == "brunch":
            groups["V3"].append(event)
        if id_counts[event.get("id")] > 1:
            groups["V4"].append(event)

        zone = event.get("zone")
        if zone is None:
            groups["V7"].append(event)
        elif isinstance(zone, dict):
            if zone.get("name") == "":
                groups["V5"].append(event)
            if zone.get("city") is None:
                groups["V6"].append(event)

        if event.get("date") is None:
            groups["V8"].append(event)

        if "status" not in event or event.get("status") is None:
            groups["V9"].append(event)

        start = parse_date(event.get("date"))
        status = event.get("status")
        if start is not None and status == "upcoming" and start < now:
            v10_upcoming_but_past.append(event)
            groups["V10"].append(event)
        elif start is not None and status == "past" and start >= now:
            v10_past_but_upcoming.append(event)
            groups["V10"].append(event)

        if event.get("booked") is None:
            groups["V11"].append(event)

        booked = event.get("booked")
        capacity = event.get("capacity")
        if isinstance(booked, (int, float)) and isinstance(capacity, (int, float)) and booked > capacity:
            groups["V12"].append(event)
        if capacity == 0:
            groups["V13"].append(event)

    collision_ids = sorted(event_id for event_id, count in id_counts.items() if count > 1)
    counts = {
        "records": len(events),
        "id_collisions": len(collision_ids),
        "V1": len(groups["V1"]),
        "V2": len(groups["V2"]),
        "V3": len(groups["V3"]),
        "V4": len(groups["V4"]),
        "V5": len(groups["V5"]),
        "V6": len(groups["V6"]),
        "V7": len(groups["V7"]),
        "V8": len(groups["V8"]),
        "V9": len(groups["V9"]),
        "V10_upcoming_but_past": len(v10_upcoming_but_past),
        "V10_past_but_upcoming": len(v10_past_but_upcoming),
        "V11": len(groups["V11"]),
        "V12": len(groups["V12"]),
        "V13": len(groups["V13"]),
    }
    return groups, counts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("payload", nargs="?", type=Path, default=DEFAULT_PAYLOAD)
    parser.add_argument("--check", action="store_true", help="exit non-zero if counts drift")
    parser.add_argument("--write-bad-records", type=Path, nargs="?", const=DEFAULT_BAD_RECORDS)
    args = parser.parse_args()

    events = json.loads(args.payload.read_text())
    if not isinstance(events, list):
        print("payload is not an array", file=sys.stderr)
        return 1

    groups, counts = classify(events, REFERENCE_NOW)

    print(f"reference now: {REFERENCE_NOW.isoformat()}")
    print(f"records: {counts['records']}")
    print(f"id collisions: {counts['id_collisions']}")
    for rule in ("V1", "V2", "V3", "V4", "V5", "V6", "V7", "V8", "V9", "V11", "V12", "V13"):
        print(f"{rule}: {counts[rule]}")
    print(f"V10 upcoming marked but already past: {counts['V10_upcoming_but_past']}")
    print(f"V10 past marked but still upcoming: {counts['V10_past_but_upcoming']}")

    if args.write_bad_records is not None:
        payload = {"referenceNow": REFERENCE_NOW.strftime("%Y-%m-%dT%H:%M:%SZ"), **groups}
        args.write_bad_records.parent.mkdir(parents=True, exist_ok=True)
        args.write_bad_records.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n")
        print(f"wrote {args.write_bad_records}")

    if args.check:
        mismatches = [
            f"{key}: expected {expected}, got {counts[key]}"
            for key, expected in EXPECTED.items()
            if counts[key] != expected
        ]
        if mismatches:
            print("profile check failed:", file=sys.stderr)
            for line in mismatches:
                print(f"  {line}", file=sys.stderr)
            return 1
        print("profile check passed")

    return 0


if __name__ == "__main__":
    sys.exit(main())
