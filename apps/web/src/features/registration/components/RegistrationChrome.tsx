import { motion, useReducedMotion } from 'framer-motion';
import { Check, FileCheck2, ShieldCheck, Sparkles } from 'lucide-react';
import { EdvarqLogo } from '@/components/ui';
import type { RegistrationStepDefinition } from '../wizardState';
import { REGISTRATION_SCENES } from '../RegistrationScene';

interface RegistrationShowcaseProps {
  step: number;
  steps: RegistrationStepDefinition[];
}

export function RegistrationShowcase({ step, steps }: RegistrationShowcaseProps) {
  const prefersReducedMotion = useReducedMotion();
  const Scene = REGISTRATION_SCENES[step] ?? REGISTRATION_SCENES[0];
  const activeStep = steps[step] ?? steps[0]!;

  return (
    <aside className="edv-reg-showcase" aria-label="EDVARQ institution onboarding overview">
      <div className="edv-reg-showcase-inner">
        <div className="flex items-center justify-between gap-3">
          <EdvarqLogo theme="dark" size="sm" />
          <span className="edv-reg-showcase-eyebrow">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Institutional onboarding
          </span>
        </div>

        <div className="mt-4 space-y-3">
          <h1 className="edv-reg-showcase-title">
            Build your institution&apos;s
            <span className="edv-reg-showcase-title-accent">connected campus.</span>
          </h1>
          <p className="edv-reg-showcase-copy">
            A guided, security-first application for schools and districts joining EDVARQ. Your
            tenant is created only after the platform team verifies and approves your institution.
          </p>
        </div>

        <div className="edv-reg-showcase-scene" key={step}>
          <Scene />
        </div>

        <div className="mt-1 flex items-center gap-2 text-[11px] font-semibold text-[#C9DBFF]">
          <span className="inline-flex h-6 items-center rounded-full bg-white/10 px-2.5 text-[10px] tracking-[0.08em] uppercase">
            Step {step + 1} of {steps.length}
          </span>
          <span className="truncate text-[#B4C0DC]">{activeStep.title}</span>
        </div>

        <div className="edv-reg-showcase-steps" aria-hidden="true">
          {steps.map((item, index) => {
            const state = index < step ? 'done' : index === step ? 'active' : 'todo';
            return (
              <div key={item.id} className="edv-reg-showcase-step" data-state={state}>
                <span className="edv-reg-showcase-step-bar">
                  <motion.span
                    initial={false}
                    animate={{ scaleX: index <= step ? 1 : 0 }}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.42,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{ transformOrigin: 'left center' }}
                  />
                </span>
                <span className="edv-reg-showcase-step-label">{item.shortLabel}</span>
              </div>
            );
          })}
        </div>

        <div className="edv-reg-showcase-trust">
          <span className="edv-reg-trust-pill">
            <ShieldCheck className="h-3.5 w-3.5 text-[#22D3EE]" aria-hidden="true" />
            Isolated tenant
          </span>
          <span className="edv-reg-trust-pill">
            <FileCheck2 className="h-3.5 w-3.5 text-[#7AA2FF]" aria-hidden="true" />
            Document verification
          </span>
          <span className="edv-reg-trust-pill">
            <Check className="h-3.5 w-3.5 text-[#5FE3B5]" aria-hidden="true" />
            Human review
          </span>
        </div>
      </div>
    </aside>
  );
}

interface RegistrationProgressProps {
  step: number;
  steps: RegistrationStepDefinition[];
  completedSteps: number;
  saveState: 'idle' | 'saving' | 'saved' | 'error';
}

export function RegistrationProgress({
  step,
  steps,
  completedSteps,
  saveState,
}: RegistrationProgressProps) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="edv-reg-step-kicker">
          <span className="inline-flex h-1.5 w-1.5 rounded-full bg-[#2F6BFF]" aria-hidden="true" />
          Institution application
        </p>
        <SaveIndicator state={saveState} />
      </div>

      <div
        className="edv-reg-progress"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={steps.length}
        aria-valuenow={step + 1}
        aria-label={`Application progress: step ${step + 1} of ${steps.length}, ${steps[step]?.title ?? ''}`}
      >
        {steps.map((item, index) => (
          <span key={item.id} className="edv-reg-progress-segment">
            <span style={{ transform: `scaleX(${index <= step ? 1 : 0})` }} />
          </span>
        ))}
      </div>

      <div className="edv-reg-progress-meta">
        <span>
          Step <strong>{step + 1}</strong> of {steps.length} · {steps[step]?.title}
        </span>
        <span className="hidden sm:inline">{completedSteps} completed</span>
      </div>

      <div className="edv-reg-mobile-steps" aria-hidden="true">
        {steps.map((item, index) => {
          const state = index < step ? 'done' : index === step ? 'active' : 'todo';
          return (
            <span key={item.id} className="edv-reg-mobile-step" data-state={state}>
              {index + 1}. {item.shortLabel}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function SaveIndicator({ state }: { state: 'idle' | 'saving' | 'saved' | 'error' }) {
  const label =
    state === 'saving'
      ? 'Autosaving draft…'
      : state === 'saved'
        ? 'Draft saved'
        : state === 'error'
          ? 'Autosave paused'
          : 'Autosave ready';
  return (
    <span className="edv-reg-save-indicator" aria-live="polite">
      <span className="edv-reg-save-dot" data-state={state} aria-hidden="true" />
      {label}
    </span>
  );
}
