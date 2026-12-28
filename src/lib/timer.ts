import { useEffect, useState } from 'react';
import type { Block } from '../api/client';

export const DEFAULTS = { FOCUS: 50 * 60, BREAK: 10 * 60 };
const KEY = 'unitfocus.timers';

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return { FOCUS: Number(saved.FOCUS) || DEFAULTS.FOCUS, BREAK: Number(saved.BREAK) || DEFAULTS.BREAK };
  } catch {
    return { ...DEFAULTS };
  }
}
export const LENGTH = load();

export function saveLengths(next: typeof DEFAULTS) {
  Object.assign(LENGTH, next);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* lasts until reload */ }
}
// A running block keeps the length it started with.
const lengthOf = (b: Block) => b.plannedSeconds || LENGTH[b.blockType];
const STALE_AFTER = 30 * 60;

const elapsed = (b: Block, now: number) => Math.max(0, (now - Date.parse(b.startedAt)) / 1000);
export const isStale = (b: Block) => elapsed(b, Date.now()) > lengthOf(b) + STALE_AFTER;

export function useRemaining(block: Block) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  return Math.max(0, Math.ceil(lengthOf(block) - elapsed(block, now)));
}
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;