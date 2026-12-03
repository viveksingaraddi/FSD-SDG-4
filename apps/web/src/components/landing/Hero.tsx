import { Link } from 'react-router-dom';
import { ArrowRight, Play } from 'lucide-react';
import { SectionReveal } from './SectionReveal';
import { WavyButton } from './WavyButton';
import { DashboardPreview } from './DashboardPreview';

/**
 * Hero section — split layout with headline, supporting copy, dual CTAs and an
 * animated product-dashboard composition on the right.
 */
export function Hero() {
  return (
    <section
      id="hero"
      className="relative px-4 sm:px-6 lg:px-8 pt-20 pb-32 lg:pt-32 lg:pb-40 overflow-hidden"
    >
      {/* Ambient background glow */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div
          className="absolute top-[-12%] left-[-8%] w-[600px] h-[600px] rounded-full bg-[#2563eb]/10 blur-[120px] animate-edv-blob"
        />
        <div
          className="absolute bottom-[-12%] right-[-8%] w-[520px] h-[520px] rounded-full bg-[#0f172a]/12 blur-[100px] animate-edv-blob"
          style={{ animationDelay: '-4s' }}
        />
      </div>

      <div className="mx-auto max-w-[1320px]">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-16 items-center">
          {/* Left: editorial content */}
          <div className="lg:col-span-7 relative z-10">
            <SectionReveal delay={0} className="mb-6">
              <div
                className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-brand-accent-subtle)] px-3 py-1 text-[11px] font-semibold text-[var(--color-brand-accent)] uppercase tracking-wider"
              >
                Intelligent Education Management
              </div>
            </SectionReveal>

            <SectionReveal delay={0.1}>
              <h1 className="mt-2 mb-6 text-[2.5rem] lg:text-[4.25rem] font-black leading-[1.02] tracking-[-0.045em] text-[var(--color-text-primary)]">
                Education, Connected.{' '}
                <span className="text-[var(--color-brand-accent)]">
                  Every Student, Empowered.
                </span>
              </h1>
            </SectionReveal>

            <SectionReveal delay={0.2}>
              <p className="mb-10 text-lg lg:text-xl leading-relaxed text-[var(--color-text-secondary)] max-w-xl">
                One intelligent platform connecting school operations, classroom learning, student
                progress and family engagement.
              </p>
            </SectionReveal>

            <SectionReveal delay={0.3} className="flex flex-col sm:flex-row gap-4">
              <WavyButton href="/login">
                Explore Edvarq <ArrowRight className="h-4 w-4 shrink-0" />
              </WavyButton>
              <Link
                to="#how-it-works"
                className="inline-flex min-h-[48px] items-center justify-center rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-white px-6 py-3 text-sm font-medium text-[var(--color-text-primary)] transition-colors duration-[var(--transition-base)] hover:bg-[var(--color-surface-sunken)] hover:text-[var(--color-brand-accent)] focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
              >
                <Play className="h-4 w-4 shrink-0 mr-2" /> See How It Works
              </Link>
            </SectionReveal>
          </div>

          {/* Right: animated product-dashboard composition */}
          <div className="lg:col-span-5 relative z-10">
            <SectionReveal delay={0.2} className="min-h-[420px]">
              <DashboardPreview />
            </SectionReveal>
          </div>
        </div>
      </div>
    </section>
  );
}
