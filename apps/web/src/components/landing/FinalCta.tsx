import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SectionReveal } from './SectionReveal';
import { WavyButton } from './WavyButton';

/**
 * Final CTA — visually powerful closing section with an animated gradient
 * lighting effect behind it.
 */
export function FinalCta() {
  return (
    <section
      id="final-cta"
      className="relative px-4 sm:px-6 lg:px-8 py-24 lg:py-32 overflow-hidden"
    >
      {/* Animated gradient lighting behind the CTA */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div
          className="absolute top-[-10%] left-[-10%] w-[700px] h-[700px] rounded-full bg-[#2563eb]/20 blur-[140px] animate-edv-blob"
        />
        <div
          className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-[#0f172a]/15 blur-[120px] animate-edv-blob"
          style={{ animationDelay: '-3s' }}
        />
        <div
          className="absolute top-[40%] left-[20%] w-[400px] h-[400px] rounded-full bg-[#1d4ed8]/15 blur-[110px] animate-edv-blob"
          style={{ animationDelay: '-6s' }}
        />
      </div>

      <div className="mx-auto max-w-[920px]">
        <div
          className="relative rounded-[var(--radius-2xl)] border border-[var(--color-border-default)] bg-white/90 backdrop-blur-md shadow-2xl p-8 sm:p-12 lg:p-16 text-center"
        >
          <div className="absolute inset-0 -z-10 rounded-[var(--radius-2xl)] bg-gradient-to-tr from-[var(--color-brand-accent-subtle)] to-transparent opacity-60 blur-[80px]" />

          <SectionReveal>
            <h2 className="text-[1.75rem] lg:text-[2.75rem] font-bold tracking-[-0.02em] text-[var(--color-text-primary)] mb-4">
              Build a Better Connected Learning Experience.
            </h2>
          </SectionReveal>

          <SectionReveal delay={0.1}>
            <p className="mb-8 text-lg text-[var(--color-text-secondary)] leading-relaxed max-w-2xl mx-auto">
              Bring your entire educational ecosystem together with Edvarq — one intelligent
              platform for operations, learning, progress and family engagement.
            </p>
          </SectionReveal>

          <SectionReveal delay={0.2} className="flex flex-col sm:flex-row gap-4 justify-center">
            <WavyButton href="/login">
              Get Started <ArrowRight className="h-4 w-4 shrink-0" />
            </WavyButton>
            <Link
              to="#platform-capabilities"
              className="inline-flex min-h-[48px] items-center justify-center rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-white px-6 py-3 text-sm font-medium text-[var(--color-text-primary)] transition-colors duration-[var(--transition-base)] hover:bg-[var(--color-surface-sunken)] hover:text-[var(--color-brand-accent)] focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
            >
              Explore the Platform
            </Link>
          </SectionReveal>
        </div>
      </div>
    </section>
  );
}
