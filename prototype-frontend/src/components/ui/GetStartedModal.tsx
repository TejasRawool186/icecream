import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';

interface GetStartedModalProps {
  open: boolean;
  onClose: () => void;
}

const ROLES = ['New Engineer', 'Engineering Manager', 'Product & Design'] as const;
type OnboardingRole = (typeof ROLES)[number];

export function GetStartedModal({ open, onClose }: GetStartedModalProps) {
  const [role, setRole] = useState<OnboardingRole>('New Engineer');
  const [email, setEmail] = useState('');
  const [projectName, setProjectName] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const emailInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    const timer = window.setTimeout(() => {
      emailInputRef.current?.focus();
    }, 60);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(timer);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);
    if (!emailValid) {
      setError('Enter a valid work email address to prepare your workspace preview.');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  const handleResetAndClose = () => {
    setSubmitted(false);
    setError('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="get-started-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07194D]/75 p-4 backdrop-blur-sm"
      onClick={handleResetAndClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-[#B8EDFF]/25 bg-[#F5FCFF] p-6 sm:p-8 text-[#07194D] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleResetAndClose}
          aria-label="Close onboarding dialog"
          className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#153D8A] transition-colors hover:bg-[#153D8A]/10 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {!submitted ? (
          <>
            <p className="text-xs font-medium text-[#153D8A]">
              ICECREAM · Interactive Onboarding Preview
            </p>
            <h2
              id="get-started-title"
              className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#07194D] text-balance"
            >
              Get the scoop on your next project
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#153D8A]/85">
              Choose your role and project details to generate a tailored onboarding preview plan.
              This interactive landing page runs locally with no external account creation.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <div>
                <span className="block text-sm font-semibold text-[#07194D]">Your role</span>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {ROLES.map((item) => {
                    const active = role === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setRole(item)}
                        className={`rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'border-[#07194D] bg-[#07194D] text-[#F5FCFF]'
                            : 'border-[#153D8A]/20 bg-white text-[#153D8A] hover:border-[#153D8A]/50'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="ice-email" className="block text-sm font-semibold text-[#07194D]">
                  Work email
                </label>
                <input
                  ref={emailInputRef}
                  id="ice-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="you@company.com"
                  className="mt-1.5 w-full rounded-lg border border-[#153D8A]/25 bg-white px-3.5 py-2.5 text-sm text-[#07194D] placeholder:text-[#153D8A]/45 focus:border-[#153D8A] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ice-project" className="block text-sm font-semibold text-[#07194D]">
                  First repository or project name (optional)
                </label>
                <input
                  id="ice-project"
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g. northstar-labs/relay-platform"
                  className="mt-1.5 w-full rounded-lg border border-[#153D8A]/25 bg-white px-3.5 py-2.5 text-sm text-[#07194D] placeholder:text-[#153D8A]/45 focus:border-[#153D8A] focus:outline-none"
                />
              </div>

              {error && (
                <p role="alert" className="text-sm font-medium text-[#B42318]">
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="rounded-lg border border-[#153D8A]/20 px-4 py-2.5 text-sm font-semibold text-[#153D8A] hover:bg-[#153D8A]/5 whitespace-nowrap cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#07194D] px-5 py-2.5 text-sm font-semibold text-[#F5FCFF] transition-colors hover:bg-[#153D8A] whitespace-nowrap cursor-pointer"
                >
                  Prepare Workspace Preview
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="py-2">
            <div className="flex items-center gap-2.5 text-[#0F766E]">
              <CheckCircle2 className="h-6 w-6 shrink-0" />
              <span className="text-sm font-semibold">Preview Blueprint Ready (Local Demo)</span>
            </div>
            <h3 className="mt-3 font-display text-2xl font-bold text-[#07194D]">
              Starter track for {role}
            </h3>
            <p className="mt-2 text-sm text-[#153D8A]/85">
              Configured locally for <span className="font-semibold text-[#07194D]">{email}</span>
              {projectName.trim() ? (
                <>
                  {' '}
                  targeting{' '}
                  <span className="font-mono text-xs font-medium text-[#07194D]">
                    {projectName.trim()}
                  </span>
                </>
              ) : null}
              . No external email was sent.
            </p>

            <ol className="mt-5 space-y-2.5 border-t border-[#153D8A]/12 pt-4 text-sm text-[#07194D]">
              <li>1. Connect docs, wiki URLs, and primary repository in Ingestion.</li>
              <li>2. Review extracted architecture boundaries and glossary terms.</li>
              <li>3. Practice core concepts across the 8 interactive quiz formats.</li>
              <li>4. Trace entry points and track milestones toward first commit.</li>
            </ol>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <a
                href="#ingestion"
                onClick={handleResetAndClose}
                className="rounded-lg bg-[#FFB84E] px-5 py-2.5 text-sm font-semibold text-[#07194D] hover:bg-[#ffc773] whitespace-nowrap"
              >
                Try the Live Interactive Demo
              </a>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="rounded-lg border border-[#153D8A]/20 px-4 py-2.5 text-sm font-semibold text-[#153D8A] hover:bg-[#153D8A]/5 whitespace-nowrap cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
