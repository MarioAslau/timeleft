/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';

import { Share } from 'react-native';
import * as Linking from 'expo-linking';

import { normaliseEvents } from '../../domain/normalise';
import type { Event } from '../../domain/types';
import { shareEvent, shareMessage } from '../share';

jest.mock('expo-linking', () => ({
  createURL: jest.fn((path: string) => `exp://test/--${path}`),
}));

function readFixture(name: string): unknown {
  return JSON.parse(readFileSync(join(process.cwd(), 'fixtures', name), 'utf8'));
}

const NOW_MS = Date.parse((readFixture('bad-records.json') as { referenceNow: string }).referenceNow);
const events = new Map(normaliseEvents(readFixture('mobile-events.json')).events.map((event) => [event.id, event]));

function eventById(id: string): Event {
  const event = events.get(id);
  if (!event) throw new Error(`missing ${id}`);
  return event;
}

describe('shareMessage', () => {
  it('describes evt_1197 and appends the url', () => {
    const url = 'exp://127.0.0.1:8081/--/event/evt_1197';
    expect(shareMessage(eventById('evt_1197'), NOW_MS, url)).toBe(
      `Dinner in Chamberí, Madrid · Sun 13 Dec, 18:30 Madrid time\n${url}`,
    );
  });

  it('keeps the next year in the time', () => {
    const message = shareMessage(eventById('evt_1170'), NOW_MS, 'exp://test/--/event/evt_1170');
    expect(message).toContain('01:00 · 2027');
    expect(message).toContain('Paris time');
  });
});

describe('shareEvent', () => {
  it('shares the message with the created url and no separate url field', async () => {
    const createURL = Linking.createURL as jest.Mock;
    createURL.mockClear();
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction, activityType: undefined });

    await shareEvent(eventById('evt_1197'), NOW_MS);

    expect(createURL).toHaveBeenCalledWith('/event/evt_1197');
    expect(share).toHaveBeenCalledWith({
      message: shareMessage(eventById('evt_1197'), NOW_MS, 'exp://test/--/event/evt_1197'),
    });

    share.mockRestore();
  });
});
