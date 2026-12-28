import { auth } from '../auth/firebase';
import { LENGTH } from '../lib/timer';
import type { components } from './schema';

type S = components['schemas'];
type Full<T> = T extends (infer U)[] ? Full<U>[] : T extends object ? { [K in keyof T]-?: Full<T[K]> } : T;
type Get<K extends keyof S> = Full<S[K]>;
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
  blocks: (from: string, to: string) => request<Block[]>('GET', `/api/v1/blocks?${new URLSearchParams({ from, to })}`),
  updateMe: (b: S['UserDto']) => request<User>('PUT', '/api/v1/users/me', b),
  deleteMe: () => request<unknown>('DELETE', '/api/v1/users/me'),
  updateTask: (id: number, b: S['TaskDto']) => request<Task>('PUT', `/api/v1/tasks/${id}`, b),
  archiveTask: (id: number) => request<unknown>('DELETE', `/api/v1/tasks/${id}`),
  remarks: (id: number) => request<Get<'TaskRemark'>[]>('GET', `/api/v1/tasks/${id}/remarks`),
  addRemark: (id: number, note: string) => request<unknown>('POST', `/api/v1/tasks/${id}/remarks`, { note }),
  unresolved: () => request<Get<'Impulse'>[]>('GET', '/api/v1/impulses/unresolved'),
  resolve: (id: number) => request<unknown>('PUT', `/api/v1/impulses/${id}/resolve`),
  streak: () => request<Get<'StreakSummary'>>('GET', '/api/v1/stats/streak'),
  history: (from: string, to: string) => request<Get<'Streak'>[]>('GET', `/api/v1/stats/streak/history?from=${from}&to=${to}`),
  weekly: () => request<Get<'Weekly'>>('GET', '/api/v1/stats/weekly'),
  records: () => request<Get<'Records'>>('GET', '/api/v1/stats/records'),
  sessions: () => request<Get<'Sessions'>>('GET', '/api/v1/stats/sessions?days=28'),
  exemptions: () => request<Get<'StreakExemption'>[]>('GET', '/api/v1/streak-exemptions'),
  addExemption: (b: S['ExemptionRequest']) => request<unknown>('POST', '/api/v1/streak-exemptions', b),
  removeExemption: (date: string) => request<unknown>('DELETE', `/api/v1/streak-exemptions/${date}`),
  workingDays: (workingDays: string[]) =>
    request<unknown>('PUT', '/api/v1/users/me/working-days', { workingDays } as S['WorkingDays']),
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
