import * as Linking from 'expo-linking';
import { Share } from 'react-native';

import { formatCardTime, formatDateBlock } from '../domain/time';
import type { Event } from '../domain/types';

function titleWord(value: string): string {
  const lower = value.toLowerCase();
  if (lower.length === 0) return lower;
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function timeLabel(event: Event, nowMs: number): string {
  const time = formatCardTime(event, nowMs);
  if (time.endsWith(' UTC')) return time;
  return `${time} ${event.zone.city.name} time`;
}

export function shareMessage(event: Event, nowMs: number, url: string): string {
  const block = formatDateBlock(event);
  const date = `${titleWord(block.weekday)} ${block.day} ${titleWord(block.month)}`;
  const sentence = `${titleWord(event.type)} in ${event.zone.name}, ${event.zone.city.name} · ${date}, ${timeLabel(event, nowMs)}`;
  return `${sentence}\n${url}`;
}

export function shareEvent(event: Event, nowMs: number): Promise<void> {
  const url = Linking.createURL(`/event/${event.id}`);
  return Share.share({ message: shareMessage(event, nowMs, url) }).then(() => undefined);
}
