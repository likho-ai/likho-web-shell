/**
 * The mascot listening to a call and writing it twice: sound, then the line as spoken in
 * Devanagari, then the same words in Hinglish. Loops through a few lines. Without motion it shows
 * the first line, whole.
 */
import { Mascot } from '@likho-ai/ui';
import { useGSAP } from '@gsap/react';
import { useRef } from 'react';
import { gsap, motionAllowed } from '../lib/motion';

const LINES = [
  {
    script: 'जी, मैं हकीम सुलेमान जी के दवाखाने से बात कर रहा हूँ',
    roman: 'ji, main Hakim Suleman ji ke dawakhane se baat kar raha hoon',
  },
  {
    script: 'आपका ऑर्डर चार से पाँच दिन में आ जाएगा',
    roman: 'aapka order chaar se paanch din mein aa jayega',
  },
  { script: 'सेहत का ख़याल रखिएगा', roman: 'sehat ka khayal rakhiyega' },
];

const BARS = 28;

export function LiveDemo({ listening = false }: { listening?: boolean }) {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!motionAllowed()) return;
      const bars = gsap.utils.toArray<HTMLElement>('.demo-bar');
      // Sound: every bar breathes at its own pace.
      bars.forEach((bar) => {
        gsap.fromTo(
          bar,
          { scaleY: 0.25 },
          {
            scaleY: () => gsap.utils.random(0.45, 1),
            duration: () => gsap.utils.random(0.25, 0.6),
            ease: 'sine.inOut',
            yoyo: true,
            repeat: -1,
            repeatRefresh: true,
          },
        );
      });

      const script = scope.current!.querySelector<HTMLElement>('.demo-script')!;
      const roman = scope.current!.querySelector<HTMLElement>('.demo-roman')!;
      const tl = gsap.timeline({ repeat: -1 });
      for (const line of LINES) {
        tl.set([script, roman], { text: '' })
          .to(script, { duration: 1.6, text: { value: line.script, delimiter: ' ' }, ease: 'none' }, '+=0.4')
          .to(roman, { duration: 1.4, text: { value: line.roman, delimiter: ' ' }, ease: 'none' }, '+=0.25')
          .to({}, { duration: 2.2 })
          .to([script, roman], { autoAlpha: 0, duration: 0.3 })
          .set([script, roman], { autoAlpha: 1, text: '' });
      }
    },
    { scope },
  );

  return (
    <div ref={scope} className="m-rise relative w-full max-w-md">
      <div
        aria-hidden
        className="absolute -inset-6 -z-10 rounded-[40px] bg-[radial-gradient(closest-side,rgba(124,58,237,0.22),transparent)] blur-2xl"
      />
      <div className="rounded-card border border-line bg-surface p-6 shadow-card">
        <div className="flex items-center gap-4">
          <div className="m-float shrink-0">
            <Mascot pose={listening ? 'listening' : 'idle'} size={96} decorative />
          </div>
          <p className="rounded-input bg-surface-2 px-3 py-2 text-sm" lang="hi">
            आप बोलिए, मैं लिख लेता हूँ।
          </p>
        </div>
        <div aria-hidden className="mt-5 flex h-10 items-center gap-[3px]">
          {Array.from({ length: BARS }, (_, i) => (
            <span
              key={i}
              className="demo-bar h-full flex-1 origin-center rounded-full bg-gradient-to-t from-[#7c3aed] to-[#f43f5e]"
              style={{ transform: `scaleY(${0.3 + 0.6 * Math.abs(Math.sin(i * 0.7))})` }}
            />
          ))}
        </div>
        <figure className="mt-5 space-y-2" aria-label="An example line, written twice">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-3">As spoken</p>
          <p className="demo-script min-h-[3rem] font-medium" lang="hi">
            {LINES[0]!.script}
          </p>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-3">Hinglish</p>
          <p className="demo-roman min-h-[3rem] font-medium text-accent">{LINES[0]!.roman}</p>
        </figure>
      </div>
    </div>
  );
}
