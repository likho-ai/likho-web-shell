/**
 * The home page of whoever is signed in: the state of the workspace now, without a query to type.
 * The counts and the queue refresh on their own while calls are waiting or being transcribed.
 */
import { Button, Meter, StatusChip } from '@likho-ai/ui';
import {
  type AnalyticsWindow,
  lastDays,
  useAnalyticsOverview,
  useGlossary,
  useRecordingCounts,
  useRecordings,
  useSpellings,
  yesterday,
} from '@likho-ai/web-sdk';
import { useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useHomeMotion } from '../lib/motion';
import { LiveDemo } from './LiveDemo';
import { Steps } from './Steps';

/** While work is waiting or running; otherwise new uploads still show within half a minute. */
const BUSY_REFRESH_MS = 10_000;
const IDLE_REFRESH_MS = 30_000;
const RECENT = 6;

const one = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 5) return 'Good evening';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function duration(seconds: number) {
  const s = Math.round(seconds);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')} min`;
}

function when(iso: string, now = new Date()) {
  const at = new Date(iso);
  const minutes = Math.round((now.getTime() - at.getTime()) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const sameDay = at.toDateString() === now.toDateString();
  const time = at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  if (sameDay) return `today, ${time}`;
  return at.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + `, ${time}`;
}

/** The day a call was made, with the year when it is not this year. */
function callDay(iso: string, now = new Date()) {
  const at = new Date(iso);
  return at.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    ...(at.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
  });
}

type ChipStatus = 'new' | 'queued' | 'transcribing' | 'done' | 'failed';
const CHIP: Record<string, { status: ChipStatus; label?: string }> = {
  done: { status: 'done' },
  failed: { status: 'failed' },
  queued: { status: 'queued' },
  transcribing: { status: 'transcribing' },
  ready: { status: 'new', label: 'Ready' },
  uploaded: { status: 'new', label: 'Uploaded' },
  uploading: { status: 'new', label: 'Uploading' },
};

function Card({
  title,
  id,
  action,
  children,
}: {
  title: string;
  id: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="m-rise rounded-card border border-line bg-surface p-6 shadow-card transition-shadow duration-300 hover:shadow-lg"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={id} className="text-lg font-bold">
          {title}
        </h2>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Numbers({
  items,
  label,
  busy,
}: {
  items: { label: string; value: string }[];
  label: string;
  busy: boolean;
}) {
  return (
    <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4" aria-label={label}>
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-sm text-ink-2">{item.label}</dt>
          <dd className="m-count mt-1 text-2xl font-bold tabular-nums" aria-busy={busy}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** One window of call time in numbers: today, or yesterday. */
function Day({
  title,
  id,
  window,
  label,
}: {
  title: string;
  id: string;
  window: AnalyticsWindow;
  label: string;
}) {
  const overview = useAnalyticsOverview(window);
  const o = overview.data;
  const items = [
    { label: 'Calls', value: o ? String(o.calls) : '–' },
    { label: 'Transcribed', value: o ? String(o.transcribed) : '–' },
    { label: 'Minutes', value: o ? one(o.minutes) : '–' },
    { label: 'Analysed', value: o ? String(o.analysed) : '–' },
  ];
  const score = o && o.analysed > 0 ? `${Math.round(100 * o.score)}%` : null;
  return (
    <Card
      title={title}
      id={id}
      action={score && <span className="text-sm text-ink-2">Average score {score}</span>}
    >
      {overview.isError ? (
        <p role="alert" className="text-sm text-[var(--likho-status-failed-ink)]">
          {overview.error.message}
        </p>
      ) : (
        <Numbers items={items} label={label} busy={overview.isPending} />
      )}
    </Card>
  );
}

export function Dashboard({ name, workspace }: { name: string; workspace: string }) {
  const queries = useQueryClient();
  const counts = useRecordingCounts();
  const recent = useRecordings(undefined, RECENT);
  const glossary = useGlossary();
  const spellings = useSpellings();
  // The windows move on at midnight: the polling below notices the new date.
  const [date, setDate] = useState(() => new Date().toDateString());
  const today = useMemo(() => lastDays(1, new Date(date)), [date]);
  const before = useMemo(() => yesterday(new Date(date)), [date]);

  const c = counts.data;
  const waiting = c ? c.queued + c.uploaded : 0;
  const busy = c ? waiting + c.transcribing > 0 : false;

  useEffect(() => {
    const timer = setInterval(
      () => {
        setDate(new Date().toDateString());
        void queries.invalidateQueries({ queryKey: ['recordings'] });
        void queries.invalidateQueries({ queryKey: ['analytics', 'overview'] });
      },
      busy ? BUSY_REFRESH_MS : IDLE_REFRESH_MS,
    );
    return () => clearInterval(timer);
  }, [busy, queries]);

  const calls = recent.data?.pages[0]?.items ?? [];
  const running = calls
    .flatMap((r) => r.jobs.filter((j) => j.status === 'running').map((j) => ({ recording: r, job: j })))
    .at(0);

  const total = c ? c.done + c.failed + c.queued + c.transcribing + c.ready + c.uploaded + c.uploading : 0;
  const statusItems = [
    { label: 'Done', value: c ? String(c.done) : '–' },
    { label: 'Waiting', value: c ? String(waiting) : '–' },
    { label: 'Transcribing', value: c ? String(c.transcribing) : '–' },
    { label: 'Failed', value: c ? String(c.failed) : '–' },
  ];

  const g = glossary.data;
  const s = spellings.data;
  const vocabulary = [
    { label: 'Glossary terms', value: g ? String(g.length) : '–' },
    { label: 'Used as hints', value: g ? String(g.filter((t) => t.enabled).length) : '–' },
    { label: 'Spelling words', value: s ? String(s.filter((x) => !x.isPhrase).length) : '–' },
    { label: 'Spelling phrases', value: s ? String(s.filter((x) => x.isPhrase).length) : '–' },
  ];

  const scope = useRef<HTMLDivElement>(null);
  const numbersKey =
    c && g && s ? [c.done, c.queued, c.transcribing, c.failed, g.length, s.length].join() : '';
  useHomeMotion(scope, numbersKey);

  return (
    <div ref={scope} className="space-y-6">
      <header className="grid items-center gap-8 pb-2 md:grid-cols-[1.25fr_1fr]">
        <div>
          <p className="m-rise text-sm font-semibold uppercase tracking-wide text-eyebrow">{workspace}</p>
          <h1 className="m-rise mt-1 text-4xl font-extrabold tracking-tight md:text-5xl">
            {greeting()}, {name.split(' ')[0]}
          </h1>
          <p className="m-rise mt-3 text-2xl font-extrabold leading-tight tracking-[-0.02em] md:text-3xl">
            <span className="headline-gradient-1">Every call.</span>{' '}
            <span className="headline-gradient-2">Every word.</span> Written in Hinglish.
          </p>
          <p className="m-rise mt-3 text-ink-2">
            {c ? `${total} calls in the workspace${busy ? ', work in progress' : ', nothing waiting'}.` : ' '}
          </p>
          <div className="m-rise mt-5 flex flex-wrap gap-3">
            <Button variant="primary" asChild>
              <Link to="/recordings?upload=1">Upload a call</Link>
            </Button>
            <Button asChild>
              <Link to="/recordings">All recordings</Link>
            </Button>
          </div>
        </div>
        <div className="flex justify-center md:justify-end">
          <LiveDemo listening={busy} />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card
          title="Calls"
          id="calls-title"
          action={
            <Link to="/recordings" className="text-sm font-medium hover:underline">
              Open the list →
            </Link>
          }
        >
          {counts.isError ? (
            <p role="alert" className="text-sm text-[var(--likho-status-failed-ink)]">
              {counts.error.message}
            </p>
          ) : (
            <Numbers items={statusItems} label="Calls by status" busy={counts.isPending} />
          )}
        </Card>

        <Card title="Now transcribing" id="now-title">
          {running ? (
            <div className="space-y-3">
              <Link
                to={`/recordings/${running.recording.id}`}
                className="block truncate font-medium hover:underline"
              >
                {running.recording.originalName}
              </Link>
              <Meter
                label={`${duration(running.job.progressSeconds)} of ${duration(running.job.totalSeconds || running.recording.durationSeconds)}`}
                value={
                  (running.job.totalSeconds || running.recording.durationSeconds) > 0
                    ? running.job.progressSeconds /
                      (running.job.totalSeconds || running.recording.durationSeconds)
                    : 0
                }
                valueText={`${Math.round(
                  (100 * running.job.progressSeconds) /
                    Math.max(1, running.job.totalSeconds || running.recording.durationSeconds),
                )}%`}
              />
              <p className="text-sm text-ink-2">
                {waiting > 0
                  ? `${waiting} more waiting. Calls are transcribed one at a time.`
                  : 'Nothing else waiting.'}
              </p>
            </div>
          ) : (
            <p className="text-ink-2">
              {c && c.transcribing > 0
                ? 'A call is being transcribed.'
                : waiting > 0
                  ? `${waiting} waiting to start.`
                  : 'Nothing in the queue: a new call starts right away.'}
            </p>
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Day title="Today" id="today-title" window={today} label="Today in numbers" />
        <Day
          title={`Yesterday, ${new Date(before.since).toLocaleDateString(undefined, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}`}
          id="yesterday-title"
          window={before}
          label="Yesterday in numbers"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card
          title="Recent calls"
          id="recent-title"
          action={
            <Link to="/insights" className="text-sm font-medium hover:underline">
              The last two weeks →
            </Link>
          }
        >
          {recent.isError ? (
            <p role="alert" className="text-sm text-[var(--likho-status-failed-ink)]">
              {recent.error.message}
            </p>
          ) : calls.length === 0 ? (
            <p className="text-ink-2">
              {recent.isPending ? 'Loading…' : 'No calls yet. Upload the first one.'}
            </p>
          ) : (
            <ul className="divide-y divide-line" aria-label="Recent calls">
              {calls.map((r) => {
                const chip = CHIP[r.status] ?? { status: 'new' as const };
                return (
                  <li key={r.id} className="flex items-center gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <Link to={`/recordings/${r.id}`} className="block truncate font-medium hover:underline">
                        {r.originalName}
                      </Link>
                      <p className="text-sm text-ink-3">
                        {duration(r.durationSeconds)}
                        {/* When the call was made can be long before it was added (an import of old calls). */}
                        {r.callTime && ` · called ${callDay(r.callTime)}`} · added {when(r.createdAt)}
                      </p>
                    </div>
                    <StatusChip status={chip.status} label={chip.label} />
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card
          title="Vocabulary"
          id="vocabulary-title"
          action={
            <Link to="/vocabulary" className="text-sm font-medium hover:underline">
              Open →
            </Link>
          }
        >
          <dl className="grid grid-cols-2 gap-4" aria-label="Vocabulary in numbers">
            {vocabulary.map((item) => (
              <div key={item.label}>
                <dt className="text-sm text-ink-2">{item.label}</dt>
                <dd className="m-count mt-1 text-2xl font-bold tabular-nums">{item.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-ink-2">
            Glossary terms help the model hear names; spellings fix how words are written in Hinglish.
          </p>
        </Card>
      </div>

      <div className="pt-10">
        <Steps />
      </div>
    </div>
  );
}
