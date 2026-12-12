/** How a call becomes Hinglish, in four steps: on the home page for visitors and people signed in. */
import { AudioLines, Languages, PenLine, Upload } from 'lucide-react';

const steps = [
  {
    title: 'Upload',
    body: 'A call recording in any format. From the browser, a script, or the dialer.',
    icon: Upload,
  },
  {
    title: 'Detect the language',
    body: 'Hindi, Urdu or English, with the model’s probabilities kept for every call.',
    icon: Languages,
  },
  {
    title: 'Write the script layer',
    body: 'What was said, in Devanagari, every second of the call.',
    example: 'नमस्ते, आपका ऑर्डर कल तक पहुँच जाएगा',
    icon: AudioLines,
  },
  {
    title: 'Write the Hinglish',
    body: 'The same words in the Roman letters people type in chat, with your spellings.',
    example: 'namaste, aapka order kal tak pahunch jayega',
    icon: PenLine,
  },
];

export function Steps() {
  return (
    <section aria-labelledby="steps">
      <h2 id="steps" className="text-2xl font-bold">
        From sound to Hinglish in four steps
      </h2>
      <ol className="mt-6 grid gap-4 md:grid-cols-2">
        {steps.map((step, i) => (
          <li
            key={step.title}
            className="m-step group rounded-card border border-line bg-surface p-6 shadow-card transition-transform duration-300 hover:-translate-y-1"
          >
            <div className="flex items-center gap-3">
              <span
                aria-hidden
                className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-[#7c3aed] to-[#f43f5e] text-white transition-transform duration-300 group-hover:scale-110"
              >
                <step.icon size={20} />
              </span>
              <p className="text-sm font-semibold text-ink-3">Step {i + 1}</p>
            </div>
            <h3 className="mt-3 text-lg font-bold">{step.title}</h3>
            <p className="mt-1 text-ink-2">{step.body}</p>
            {step.example && (
              <p
                className="mt-3 rounded-input bg-surface-2 px-3 py-2 font-medium"
                lang={i === 2 ? 'hi' : undefined}
              >
                {step.example}
              </p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
