import { useEffect, useRef, useState } from 'react';
import { motionAllowed } from '@lib/motion';

export type PresenceState = 'idle' | 'entering' | 'leaving';

export interface PresenceEntry<T> {
  item: T;
  key: string;
  state: PresenceState;
}

interface Snapshot<T> {
  signature: string;
  entries: PresenceEntry<T>[];
}

function merge<T>(
  previous: readonly PresenceEntry<T>[],
  items: readonly T[],
  getKey: (item: T) => string,
  animate: boolean,
): PresenceEntry<T>[] {
  const before = new Map(previous.map((entry) => [entry.key, entry]));
  const next: PresenceEntry<T>[] = items.map((item) => {
    const key = getKey(item);
    const known = before.get(key);
    const state: PresenceState = known
      ? known.state === 'entering'
        ? 'entering'
        : 'idle'
      : animate
        ? 'entering'
        : 'idle';
    return { item, key, state };
  });
  if (!animate) return next;
  const present = new Set(next.map((entry) => entry.key));
  let anchor: string | undefined;
  for (const entry of previous) {
    if (present.has(entry.key)) {
      anchor = entry.key;
      continue;
    }
    const at = anchor === undefined ? 0 : next.findIndex((candidate) => candidate.key === anchor) + 1;
    next.splice(at, 0, { ...entry, state: 'leaving' });
    present.add(entry.key);
    anchor = entry.key;
  }
  return next;
}

export function usePresenceList<T>(
  items: readonly T[],
  getKey: (item: T) => string,
  exitMs: number,
): PresenceEntry<T>[] {
  const signature = items.map(getKey).join('\u0000');
  const [snapshot, setSnapshot] = useState<Snapshot<T>>(() => ({
    signature,
    entries: items.map((item) => ({ item, key: getKey(item), state: 'idle' })),
  }));
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  let entries = snapshot.entries;
  if (snapshot.signature !== signature) {
    entries = merge(snapshot.entries, items, getKey, motionAllowed());
    setSnapshot({ signature, entries });
  }

  useEffect(() => {
    const pending = timers.current;
    const leaving = new Set(
      snapshot.entries.filter((entry) => entry.state === 'leaving').map((entry) => entry.key),
    );
    for (const [key, timer] of pending) {
      if (leaving.has(key)) continue;
      clearTimeout(timer);
      pending.delete(key);
    }
    for (const key of leaving) {
      if (pending.has(key)) continue;
      pending.set(
        key,
        setTimeout(() => {
          pending.delete(key);
          setSnapshot((current) => ({
            ...current,
            entries: current.entries.filter((entry) => entry.key !== key || entry.state !== 'leaving'),
          }));
        }, exitMs),
      );
    }
  }, [snapshot.entries, exitMs]);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending.values()) clearTimeout(timer);
      pending.clear();
    };
  }, []);

  const latest = new Map(items.map((item) => [getKey(item), item]));
  return entries.map((entry) => {
    const item = latest.get(entry.key);
    return item === undefined || entry.state === 'leaving' ? entry : { ...entry, item };
  });
}
