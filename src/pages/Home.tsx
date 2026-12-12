import { Button } from '@likho-ai/ui';
import { useMe } from '@likho-ai/web-sdk';
import { useRef } from 'react';
import { Link } from 'react-router';
import { Dashboard } from '../components/Dashboard';
import { LiveDemo } from '../components/LiveDemo';
import { Steps } from '../components/Steps';
import { useHomeMotion } from '../lib/motion';

export function HomePage() {
  const me = useMe();
  // Whoever is signed in sees the workspace as it is now; a visitor sees what Likho does.
  if (me.data) return <Dashboard name={me.data.name || me.data.email} workspace={me.data.workspace.name} />;
  return <Pitch />;
}

function Pitch() {
  const scope = useRef<HTMLDivElement>(null);
  useHomeMotion(scope);
  return (
    <div ref={scope} className="space-y-16">
      <section className="grid items-center gap-10 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="m-rise text-sm font-semibold uppercase tracking-wide text-eyebrow">
            Hindi, Urdu and English calls
          </p>
          <h1 className="mt-3 text-[clamp(44px,6.2vw,84px)] font-extrabold leading-[1.02] tracking-[-0.035em]">
            <span className="m-rise inline-block headline-gradient-1">Every call.</span>
            <br />
            <span className="m-rise inline-block headline-gradient-2">Every word.</span>
            <br />
            <span className="m-rise inline-block">Written in Hinglish.</span>
          </h1>
          <p className="m-rise mt-5 max-w-xl text-lg text-ink-2">
            Likho turns call recordings into text a team can read, search and correct. Every line is kept
            twice: as spoken, and in Hinglish.
          </p>
          <div className="m-rise mt-7 flex flex-wrap gap-3">
            <Button variant="primary" asChild>
              <Link to="/login">Upload a call</Link>
            </Button>
            <Button asChild>
              <Link to="/recordings">See the recordings</Link>
            </Button>
          </div>
        </div>
        <div className="flex justify-center">
          <LiveDemo />
        </div>
      </section>

      <Steps />
    </div>
  );
}
