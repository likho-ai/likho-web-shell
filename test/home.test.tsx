import { act, screen, waitFor, within } from '@testing-library/react';
import { HomePage } from '../src/pages/Home';
import { fakeApi, person, renderAt } from './helpers';

const overview = {
  calls: 1240,
  transcribed: 1198,
  failed: 3,
  minutes: 2480.5,
  realtimeFactor: 0.8,
  analysed: 640,
  score: 0.79,
  sentiments: [],
  languages: [],
};

const job = (over: Record<string, unknown>) => ({
  id: 'job_1',
  recordingId: 'rec_1',
  status: 'done',
  modelRegistryId: '',
  languagePolicy: 'auto',
  force: false,
  progressSeconds: 0,
  totalSeconds: 0,
  errorCode: '',
  errorMessage: '',
  transcriptId: '',
  createdAt: '2026-12-05T10:00:00Z',
  startedAt: null,
  finishedAt: null,
  ...over,
});

const recording = (id: string, name: string, status: string, jobs: unknown[] = []) => ({
  id,
  originalName: name,
  mediaId: '',
  sizeBytes: 0,
  sha256: '',
  durationSeconds: 1297,
  channels: 1,
  sampleRate: 16000,
  source: 'upload',
  externalId: '',
  status,
  failureReason: '',
  latestTranscriptId: '',
  detectedLanguage: 'hi',
  languageProbability: 0.7,
  callTime: new Date().toISOString(),
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  jobs,
  attributes: [],
});

function signedIn() {
  return fakeApi({
    Me: () => ({ me: person }),
    AnalyticsOverview: () => ({ analyticsOverview: overview }),
    RecordingCounts: () => ({
      recordingCounts: {
        uploading: 0,
        uploaded: 0,
        ready: 1,
        failed: 2,
        queued: 3,
        transcribing: 1,
        done: 23,
      },
    }),
    Recordings: () => ({
      recordings: {
        hasMore: false,
        endCursor: null,
        items: [
          recording('rec_1', 'demo-call.wav', 'transcribing', [
            job({ status: 'running', progressSeconds: 648.5, totalSeconds: 1297 }),
          ]),
          recording('rec_2', 'zafar.wav', 'done'),
        ],
      },
    }),
    Glossary: () => ({
      glossary: [
        {
          id: 'g1',
          term: 'हकीम सुलेमान',
          language: 'hi',
          enabled: true,
          note: '',
          isPhrase: true,
          heard: 0,
          lastHeardAt: null,
        },
        {
          id: 'g2',
          term: 'फोनपे',
          language: 'hi',
          enabled: false,
          note: '',
          isPhrase: false,
          heard: 0,
          lastHeardAt: null,
        },
      ],
    }),
    Spellings: () => ({
      spellings: [
        {
          id: 's1',
          source: 'टैम',
          target: 'time',
          isPhrase: false,
          enabled: true,
          applied: 0,
          lastAppliedAt: null,
          examples: [],
        },
        {
          id: 's2',
          source: 'कॉल बैक',
          target: 'call back',
          isPhrase: true,
          enabled: true,
          applied: 0,
          lastAppliedAt: null,
          examples: [],
        },
        {
          id: 's3',
          source: 'ओडर',
          target: 'order',
          isPhrase: false,
          enabled: true,
          applied: 0,
          lastAppliedAt: null,
          examples: [],
        },
      ],
    }),
  });
}

describe('the home page', () => {
  it('shows whoever is signed in the workspace as it is now', async () => {
    const { client } = signedIn();
    renderAt('/', <HomePage />, client);

    expect(await screen.findByRole('heading', { level: 1, name: /, Asha$/ })).toBeInTheDocument();
    expect(screen.getByText('Test workspace')).toBeInTheDocument();

    const calls = screen.getByLabelText('Calls by status');
    await waitFor(() => expect(calls).toHaveTextContent('Done23'));
    expect(calls).toHaveTextContent('Waiting3');
    expect(calls).toHaveTextContent('Transcribing1');
    expect(calls).toHaveTextContent('Failed2');
    expect(await screen.findByText('30 calls in the workspace, work in progress.')).toBeInTheDocument();

    // The call being transcribed, how far it is, and the queue behind it.
    const now = screen.getByRole('region', { name: 'Now transcribing' });
    await waitFor(() =>
      expect(within(now).getByRole('link', { name: 'demo-call.wav' })).toHaveAttribute(
        'href',
        '/recordings/rec_1',
      ),
    );
    expect(now).toHaveTextContent('50%');
    expect(now).toHaveTextContent('3 more waiting');

    const recent = await screen.findByRole('list', { name: 'Recent calls' });
    expect(within(recent).getAllByRole('listitem')).toHaveLength(2);
    expect(within(recent).getByRole('link', { name: 'zafar.wav' })).toHaveAttribute(
      'href',
      '/recordings/rec_2',
    );

    const vocabulary = screen.getByLabelText('Vocabulary in numbers');
    await waitFor(() => expect(vocabulary).toHaveTextContent('Glossary terms2'));
    expect(vocabulary).toHaveTextContent('Used as hints1');
    expect(vocabulary).toHaveTextContent('Spelling words2');
    expect(vocabulary).toHaveTextContent('Spelling phrases1');
  });

  it('shows today and yesterday in numbers, as whole local days', async () => {
    const { client, calls } = signedIn();
    renderAt('/', <HomePage />, client);
    const yesterdayNumbers = await screen.findByLabelText('Yesterday in numbers');
    await waitFor(() => expect(yesterdayNumbers).toHaveTextContent('Calls1240'));
    expect(yesterdayNumbers).toHaveTextContent('Transcribed1198');
    expect(yesterdayNumbers).toHaveTextContent('Minutes2480.5');
    expect(yesterdayNumbers).toHaveTextContent('Analysed640');
    expect(screen.getByLabelText('Today in numbers')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /^Yesterday, / })).toBeInTheDocument();
    expect(screen.getAllByText('Average score 79%')).toHaveLength(2);

    const asked = calls.filter((c) => c.name === 'AnalyticsOverview').map((c) => c.variables);
    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const tomorrow = new Date(start);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const yesterday = new Date(start);
    yesterday.setDate(yesterday.getDate() - 1);
    expect(asked).toContainEqual(
      expect.objectContaining({ since: start.toISOString(), until: tomorrow.toISOString() }),
    );
    expect(asked).toContainEqual(
      expect.objectContaining({ since: yesterday.toISOString(), until: start.toISOString() }),
    );
  });

  it('asks for the day numbers again while open, and moves the days on at midnight', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      vi.setSystemTime(new Date(2026, 11, 10, 23, 59, 42));
      const { client, calls } = signedIn();
      renderAt('/', <HomePage />, client);
      const overviews = () => calls.filter((c) => c.name === 'AnalyticsOverview').map((c) => c.variables);
      const day = (d: number) => new Date(2026, 11, d).toISOString();
      await waitFor(() => expect(overviews()).toHaveLength(2));
      expect(overviews()).toContainEqual(expect.objectContaining({ since: day(10), until: day(11) }));

      // Work is in progress, so the page refreshes every 10 s: the same day is asked for again.
      await act(() => vi.advanceTimersByTimeAsync(10_000));
      await waitFor(() => expect(overviews()).toHaveLength(4));
      expect(overviews().slice(2)).toContainEqual(
        expect.objectContaining({ since: day(10), until: day(11) }),
      );

      // Past midnight: today is the 11th, yesterday the 10th.
      await act(() => vi.advanceTimersByTimeAsync(10_000));
      await waitFor(() =>
        expect(overviews()).toContainEqual(expect.objectContaining({ since: day(11), until: day(12) })),
      );
      expect(overviews()).toContainEqual(expect.objectContaining({ since: day(10), until: day(11) }));
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows a visitor the pitch only', async () => {
    const { client, calls } = fakeApi({ Me: () => null });
    renderAt('/', <HomePage />, client);
    expect(await screen.findByRole('link', { name: 'Upload a call' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Every call.');
    expect(screen.queryByLabelText('Calls by status')).not.toBeInTheDocument();
    expect(calls.some((c) => c.name === 'AnalyticsOverview' || c.name === 'RecordingCounts')).toBe(false);
  });
});
