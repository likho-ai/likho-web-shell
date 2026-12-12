import { useRecordingCounts } from '@likho-ai/web-sdk';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { Providers } from '../src/App';

function Counts() {
  useRecordingCounts();
  return <h1>Recordings</h1>;
}

function Login() {
  const from = (useLocation().state as { from?: string } | null)?.from;
  return <h1>Sign in{from ? `, then back to ${from}` : ''}</h1>;
}

describe('the app', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState(null, '', '/');
  });

  it('sends someone whose session ended to sign in, and remembers where they were', async () => {
    vi.stubGlobal(
      'fetch',
      async () =>
        new Response(
          JSON.stringify({
            errors: [{ message: 'Sign in first.', extensions: { code: 'unauthenticated' } }],
          }),
        ),
    );
    // The app runs in a BrowserRouter: the address the handler reads is the window's.
    window.history.replaceState(null, '', '/recordings?status=done');
    render(
      <MemoryRouter initialEntries={['/recordings?status=done']}>
        <Providers>
          <Routes>
            <Route path="/recordings" element={<Counts />} />
            <Route path="/login" element={<Login />} />
          </Routes>
        </Providers>
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole('heading', { name: 'Sign in, then back to /recordings?status=done' }),
    ).toBeInTheDocument();
  });
});
