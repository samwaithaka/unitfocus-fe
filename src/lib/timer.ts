import { useEffect, useState } from 'react';
import type { Block } from '../api/client';

export const LENGTH = { FOCUS: 25 * 60, BREAK: 5 * 60 };
const STALE_AFTER = 30 * 60;

const elapsed = (b: Block, now: number) => Math.max(0, (now - Date.parse(b.startedAt)) / 1000);
export const isStale = (b: Block) => elapsed(b, Date.now()) > LENGTH[b.blockType] + STALE_AFTER;

export function useRemaining(block: Block) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  return Math.max(0, Math.ceil(LENGTH[block.blockType] - elapsed(block, now)));
}
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
