import { useQuery } from '@tanstack/react-query';
import { api, type Block } from '../api/client';
import { ErrorText } from '../components/ui';
import { duration, title } from '../lib/format';

const seconds = (b: Block) => b.status === 'ACTIVE' ? Math.max(0, (Date.now() - Date.parse(b.startedAt)) / 1000) : b.durationSeconds ?? 0;
const bounds = () => {
  const from = new Date(); from.setHours(0, 0, 0, 0);
  const to = new Date(from); to.setDate(to.getDate() + 1);
  return [from.toISOString(), to.toISOString()] as const;
};

export function Today() {
  const blocks = useQuery({ queryKey: ['today'], queryFn: () => api.blocks(...bounds()), refetchInterval: 60_000 });
  const tasks = useQuery({ queryKey: ['tasks'], queryFn: api.tasks });
  const total = blocks.data?.filter(b => b.blockType === 'FOCUS').reduce((n, b) => n + seconds(b), 0);
  return (
    <main>
      <h1>Today</h1>
      {blocks.isPending && <p>Loading…</p>}
      {blocks.error && <><ErrorText error={blocks.error} /><button onClick={() => blocks.refetch()}>Try again</button></>}
      {total !== undefined && <section className="card"><h2>{duration(total)}</h2><p>of focus time today</p></section>}
      {blocks.data?.length === 0 && <p>No blocks yet. Your first one is a click away.</p>}
      <ul className="card">{blocks.data?.map(b => (
        <li key={b.id}>
          <span>{tasks.data?.find(t => t.id === b.taskId)?.title ?? 'Task'}<br />
            <small>{new Date(b.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {title(b.blockType)} · {title(b.status)}</small></span>
          <b>{duration(seconds(b))}</b>
        </li>
      ))}</ul>
    </main>
  );
}
