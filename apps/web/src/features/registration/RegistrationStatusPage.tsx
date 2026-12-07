import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  FileSearch,
  Loader2,
  RotateCcw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { InstitutionApplicationStatusDto } from '@fsd-sdg4/contracts';
import { ApiClientError } from '@/lib/apiClient';
import '@/styles/registration.css';
import { APPLICATION_STATUS_META, EDITABLE_STATUSES, formatDateTime } from './registrationLabels';
import {
  fetchInstitutionApplicationStatusRequest,
  resendInstitutionVerificationRequest,
} from './registrationApi';
import { loadRememberedReference, loadStoredDraft } from './wizardState';
import { EdvarqLogo } from '@/components/ui';

function errorMessage(error: unknown): string {
  if (error instanceof ApiClientError) return error.detail;
  if (error instanceof Error) return error.message;
  return 'Unable to load the application status.';
}

export function RegistrationStatusPage() {
  const { reference: routeReference } = useParams<{ reference: string }>();
  const storedDraft = loadStoredDraft();
  const [referenceInput, setReferenceInput] = useState(
    routeReference ?? loadRememberedReference() ?? storedDraft?.reference ?? '',
  );
  const [status, setStatus] = useState<InstitutionApplicationStatusDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  const loadStatus = useCallback(async (reference: string): Promise<void> => {
    const normalized = reference.trim().toUpperCase();
    if (normalized.length === 0) {
      setError('Enter your application reference to continue.');
      return;
    }
    setLoading(true);
    setError(null);
    setResendNotice(null);
    try {
      const data = await fetchInstitutionApplicationStatusRequest(normalized);
      setStatus(data);
    } catch (loadError) {
      setStatus(null);
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (routeReference !== undefined) {
      setReferenceInput(routeReference);
      void loadStatus(routeReference);
    }
  }, [routeReference, loadStatus]);

  const canResume =
    storedDraft !== null &&
    status !== null &&
    storedDraft.reference === status.reference &&
    EDITABLE_STATUSES.includes(status.status);

  const meta = status !== null ? APPLICATION_STATUS_META[status.status] : null;
  const canResendVerification =
    status?.status === 'EMAIL_VERIFICATION_PENDING' &&
    storedDraft !== null &&
    storedDraft.reference === status.reference;

  const handleResend = async (): Promise<void> => {
    if (storedDraft === null || status === null) return;
    setResending(true);
    setResendNotice(null);
    try {
      const result = await resendInstitutionVerificationRequest(
        storedDraft.reference,
        storedDraft.draftToken,
      );
      setResendNotice(
        result.verificationUrl !== undefined
          ? `A fresh verification email was created. Development link: ${result.verificationUrl}`
          : result.delivered
            ? 'A fresh verification email has been sent.'
            : 'A fresh verification link was created, but delivery could not be confirmed.',
      );
    } catch (resendError) {
      setResendNotice(errorMessage(resendError));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="edv-registration-page">
      <div className="edv-reg-orb edv-reg-orb-a" aria-hidden="true" />
      <div className="edv-reg-orb edv-reg-orb-b" aria-hidden="true" />

      <div className="edv-reg-status-shell">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-3">
            <EdvarqLogo size="sm" theme="light" />
            <span className="hidden text-[11.5px] font-semibold text-[var(--reg-muted)] sm:inline">
              Institution application tracking
            </span>
          </div>
          <Link
            to="/login"
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[var(--reg-ink-soft)] hover:text-[var(--reg-blue)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to sign in
          </Link>
        </header>

        <div className="edv-reg-status-card">
          <div className="edv-reg-status-hero">
            <p className="inline-flex items-center gap-2 text-[10.5px] font-bold tracking-[0.12em] uppercase text-[#9DB7E8]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Secure application tracker
            </p>
            <h1 className="mt-3 font-heading-jakarta text-[26px] leading-tight font-extrabold tracking-[-0.02em] sm:text-[32px]">
              Follow your institution&apos;s application
            </h1>
            <p className="mt-2 max-w-[60ch] text-[13px] leading-relaxed text-[#B4C0DC]">
              Enter the reference issued when your draft was created. Status updates are recorded as
              the platform team verifies documents and reviews your institution.
            </p>

            <form
              className="mt-5 flex flex-col gap-2 sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault();
                void loadStatus(referenceInput);
              }}
            >
              <label htmlFor="application-reference" className="sr-only">
                Application reference
              </label>
              <input
                id="application-reference"
                value={referenceInput}
                onChange={(event) => setReferenceInput(event.target.value.toUpperCase())}
                placeholder="EDV-2026-AB12CD"
                autoComplete="off"
                spellCheck={false}
                className="min-h-[46px] flex-1 rounded-xl border border-white/20 bg-white/10 px-3.5 font-mono text-sm font-semibold tracking-[0.05em] text-white placeholder:text-[#7E93BD] focus:border-[#7AA2FF] focus:ring-3 focus:ring-[#2F6BFF]/30 focus:outline-none"
              />
              <button type="submit" className="edv-reg-btn edv-reg-btn-primary" disabled={loading}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Search className="h-4 w-4" aria-hidden="true" />
                )}
                Check status
              </button>
            </form>
          </div>

          <div className="p-5 sm:p-7">
            {error !== null ? (
              <div className="edv-reg-alert" data-tone="error" role="alert">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p className="m-0">{error}</p>
              </div>
            ) : null}

            {status === null && error === null && !loading ? (
              <div className="flex flex-col items-center px-4 py-8 text-center">
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[var(--reg-blue)]">
                  <FileSearch className="h-6 w-6" aria-hidden="true" />
                </span>
                <h2 className="mt-3 text-base font-extrabold text-[var(--reg-ink)]">
                  No application loaded yet
                </h2>
                <p className="mt-1 max-w-md text-[12.5px] leading-relaxed text-[var(--reg-ink-soft)]">
                  Use the reference from your submission confirmation email. References look like
                  <span className="mx-1 font-mono font-bold text-[#173A8F]">EDV-2026-AB12CD</span>.
                </p>
                {storedDraft !== null ? (
                  <Link to="/register" className="edv-reg-btn edv-reg-btn-ghost mt-4">
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    Resume saved draft
                  </Link>
                ) : null}
              </div>
            ) : null}

            {status !== null && meta !== null ? (
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold tracking-[0.1em] uppercase text-[var(--reg-muted)]">
                      {status.reference}
                    </p>
                    <h2 className="mt-1 font-heading-jakarta text-xl font-extrabold tracking-[-0.02em] text-[var(--reg-ink)]">
                      {status.institutionName}
                    </h2>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--reg-ink-soft)]">
                      {meta.description}
                    </p>
                  </div>
                  <span className="edv-reg-status-badge" data-tone={meta.tone}>
                    {status.status === 'EMAIL_VERIFICATION_PENDING' ? (
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : status.status === 'APPROVED' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Circle className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                    )}
                    {meta.label}
                  </span>
                </div>

                <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#E2EAF8] bg-[#FBFDFF] p-3">
                    <p className="text-[10.5px] font-bold tracking-[0.06em] uppercase text-[var(--reg-muted)]">
                      Email verification
                    </p>
                    <p className="mt-1 text-[12.5px] font-bold text-[var(--reg-ink)]">
                      {status.emailVerified ? 'Verified' : 'Pending'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E2EAF8] bg-[#FBFDFF] p-3">
                    <p className="text-[10.5px] font-bold tracking-[0.06em] uppercase text-[var(--reg-muted)]">
                      Documents
                    </p>
                    <p className="mt-1 text-[12.5px] font-bold text-[var(--reg-ink)]">
                      {status.documentsCount} uploaded
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E2EAF8] bg-[#FBFDFF] p-3">
                    <p className="text-[10.5px] font-bold tracking-[0.06em] uppercase text-[var(--reg-muted)]">
                      Last update
                    </p>
                    <p className="mt-1 text-[12.5px] font-bold text-[var(--reg-ink)]">
                      {formatDateTime(status.updatedAt)}
                    </p>
                  </div>
                </div>

                {status.reviewMessage !== null && status.reviewMessage.length > 0 ? (
                  <div className="edv-reg-alert mt-4" data-tone="info">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="m-0 font-bold">Message from the review team</p>
                      <p className="m-0 mt-1 whitespace-pre-wrap">{status.reviewMessage}</p>
                    </div>
                  </div>
                ) : null}

                <div className="mt-5">
                  <h3 className="edv-reg-section-title">Application timeline</h3>
                  <ol className="edv-reg-timeline">
                    {status.timeline.map((entry, index) => {
                      const isLast = index === status.timeline.length - 1;
                      const isFinal = status.status === 'APPROVED' || status.status === 'REJECTED';
                      const state = isLast ? (isFinal ? 'done' : 'current') : 'done';
                      return (
                        <li
                          key={`${entry.status}-${entry.at ?? index}`}
                          className="edv-reg-timeline-item"
                          data-state={state}
                        >
                          <span className="edv-reg-timeline-marker">
                            <span className="edv-reg-timeline-dot">
                              {state === 'current' ? (
                                <Clock className="h-3 w-3" aria-hidden="true" />
                              ) : (
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              )}
                            </span>
                          </span>
                          <div>
                            <p className="edv-reg-timeline-title">{entry.label}</p>
                            <p className="edv-reg-timeline-desc">{entry.description}</p>
                            <span className="edv-reg-timeline-time">
                              {formatDateTime(entry.at)}
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                {resendNotice !== null ? (
                  <div className="edv-reg-alert mt-4" data-tone="info">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="break-all">{resendNotice}</span>
                  </div>
                ) : null}

                <div className="mt-5 flex flex-wrap gap-2">
                  {canResume ? (
                    <Link to="/register" className="edv-reg-btn edv-reg-btn-primary">
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      Resume application
                    </Link>
                  ) : null}
                  {canResendVerification ? (
                    <button
                      type="button"
                      className="edv-reg-btn edv-reg-btn-ghost"
                      onClick={() => void handleResend()}
                      disabled={resending}
                    >
                      {resending ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      )}
                      Resend verification email
                    </button>
                  ) : null}
                  {status.status === 'APPROVED' ? (
                    <Link to="/login" className="edv-reg-btn edv-reg-btn-primary">
                      Continue to sign in
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  ) : null}
                </div>

                <p className="mt-4 text-[11px] leading-relaxed text-[var(--reg-muted)]">
                  Keep this reference safe — it is the only credential required to view this public
                  status page.
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
