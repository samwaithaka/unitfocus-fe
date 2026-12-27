import { auth } from '../auth/firebase';
import { LENGTH } from '../lib/timer';
import type { components } from './schema';

type S = components['schemas'];
export type Task = Required<S['Task']>;
export type Block = Required<S['Block']>;
export type User = Required<S['User']>;

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8080';
export const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export class ApiError extends Error {
  constructor(message: string, public status?: number) { super(message); }
}

let askToSignIn: () => Promise<void>;
let pending: Promise<void> | null = null;
export const setReauth = (fn: () => Promise<void>) => { askToSignIn = fn; };

async function send(method: string, path: string, body: unknown, refresh: boolean) {
  try {
    const token = await auth.currentUser?.getIdToken(refresh);
    return await fetch(BASE + path, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Can’t reach the server. Check your connection and try again.');
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res = await send(method, path, body, false);
  if (res.status === 401) res = await send(method, path, body, true);
  if (res.status === 401) {
    pending ??= askToSignIn().finally(() => { pending = null; });
    await pending;
    res = await send(method, path, body, true);
  }
  const json = await res.json().catch(() => null);
  if (res.ok && json?.responseCode === '000') return json.data as T;
  throw new ApiError(json?.responseMessage || `Request failed (${res.status}).`, res.status);
}

export const api = {
  me: () => request<User>('GET', '/api/v1/users/me'),
  register: (b: Omit<S['UserDto'], 'timeZone'>) =>
    request<User>('POST', '/api/v1/users', { ...b, timeZone: timeZone() } satisfies S['UserDto']),
  tasks: () => request<Task[]>('GET', '/api/v1/tasks'),
  createTask: (b: S['TaskDto']) => request<Task>('POST', '/api/v1/tasks', b),
  activeBlock: async () => (await request<Block | null>('GET', '/api/v1/blocks/active')) ?? null,
  startBlock: (taskId: number, blockType: Block['blockType']) =>
    request<Block>('POST', '/api/v1/blocks', {
      taskId, blockType, plannedSeconds: LENGTH[blockType], timeZone: timeZone(),
    } satisfies S['BlockDto']),
  finishBlock: (id: number, status: 'COMPLETED' | 'ABANDONED') =>
    request<Block>('PUT', `/api/v1/blocks/${id}/finish?status=${status}`),
  addImpulse: (blockId: number, note: string) =>
    request<S['Impulse']>('POST', `/api/v1/blocks/${blockId}/impulses`, { note }),
};
