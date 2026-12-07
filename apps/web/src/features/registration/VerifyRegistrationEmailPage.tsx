import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MailCheck,
  ShieldCheck,
} from 'lucide-react';
import type { VerifyInstitutionEmailResultDto } from '@fsd-sdg4/contracts';
import { ApiClientError } from '@/lib/apiClient';
import '@/styles/registration.css';
import { EdvarqLogo } from '@/components/ui';
import { verifyInstitutionEmailRequest } from './registrationApi';
import { clearStoredDraft, rememberReference } from './wizardState';

function messageFor(error: unknown): string {
  if (error instanceof ApiClientError) return error.detail;
  if (error instanceof Error) return error.message;
  return 'We could not verify this email link.';
}

export function VerifyRegistrationEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [state, setState] = useState<'loading' | 'success' | 'error'>(() =>
    token === null ? 'error' : 'loading',
  );
  const [result, setResult] = useState<VerifyInstitutionEmailResultDto | null>(null);
  const [error, setError] = useState<string | null>(
    token === null ? 'This verification link is missing its secure token.' : null,
  );
  const startedRef = useRef(false);

  useEffect(() => {
    if (token === null || startedRef.current) return;
    startedRef.current = true;

    const verify = async (): Promise<void> => {
      try {
        const verified = await verifyInstitutionEmailRequest(token);
        setResult(verified);
        setState('success');
        rememberReference(verified.reference);
        clearStoredDraft();
      } catch (verifyError) {
        setError(messageFor(verifyError));
        setState('error');
      }
    };

    void verify();
  }, [token]);

  return (
    <div className="edv-registration-page">
      <div className="edv-reg-orb edv-reg-orb-a" aria-hidden="true" />
      <div className="edv-reg-orb edv-reg-orb-b" aria-hidden="true" />

      <div className="edv-reg-status-shell">
        <header className="mb-4 flex items-center justify-between gap-3 px-1">
          <EdvarqLogo size="sm" theme="light" />
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--reg-muted)]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Secure email verification
          </span>
        </header>

        <div className="edv-reg-status-card">
          <div className="edv-reg-status-hero">
            <p className="inline-flex items-center gap-2 text-[10.5px] font-bold tracking-[0.12em] uppercase text-[#9DB7E8]">
              <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Institution email verification
            </p>
            <h1 className="mt-3 font-heading-jakarta text-[26px] leading-tight font-extrabold tracking-[-0.02em] sm:text-[32px]">
              {state === 'success'
                ? 'Email verified — application submitted'
                : state === 'loading'
                  ? 'Confirming your email address'
                  : 'Verification link unavailable'}
            </h1>
            <p className="mt-2 max-w-[60ch] text-[13px] leading-relaxed text-[#B4C0DC]">
              {state === 'success'
                ? 'Your application is now in the platform review queue. The tenant and administrator invitation are created only after Super Admin approval.'
                : state === 'loading'
                  ? 'Please wait while we validate the secure one-time token from your email.'
                  : 'The link may have expired, already been used, or been copied incompletely.'}
            </p>
          </div>

          <div className="edv-reg-success">
            {state === 'loading' ? (
              <>
                <span className="edv-reg-success-icon">
                  <Loader2 className="h-9 w-9 animate-spin" aria-hidden="true" />
                </span>
                <p className="mt-4 text-sm font-semibold text-[var(--reg-ink-soft)]" role="status">
                  Verifying securely…
                </p>
              </>
            ) : null}

            {state === 'success' && result !== null ? (
              <>
                <span className="edv-reg-success-icon">
                  <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
                </span>
                <h2 className="mt-5 font-heading-jakarta text-xl font-extrabold tracking-[-0.02em] text-[var(--reg-ink)]">
                  {result.institutionName}
                </h2>
                <p className="mt-2 max-w-[52ch] text-[13px] leading-relaxed text-[var(--reg-ink-soft)]">
                  Your application is submitted and awaiting the EDVARQ platform review team. Save
                  your reference to check progress at any time.
                </p>
                <div className="mt-4 edv-reg-reference">{result.reference}</div>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  <Link
                    to={`/register/status/${result.reference}`}
                    className="edv-reg-btn edv-reg-btn-primary"
                  >
                    Track application status
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link to="/login" className="edv-reg-btn edv-reg-btn-ghost">
                    Back to sign in
                  </Link>
                </div>
              </>
            ) : null}

            {state === 'error' ? (
              <>
                <span className="edv-reg-success-icon">
                  <AlertCircle className="h-9 w-9 text-[#B42318]" aria-hidden="true" />
                </span>
                <h2 className="mt-5 font-heading-jakarta text-xl font-extrabold tracking-[-0.02em] text-[var(--reg-ink)]">
                  We could not verify this link
                </h2>
                <p className="mt-2 max-w-[54ch] text-[13px] leading-relaxed text-[var(--reg-ink-soft)]">
                  {error ??
                    'Please request a fresh verification email from your application status page.'}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  <Link to="/register/status" className="edv-reg-btn edv-reg-btn-primary">
                    Open status tracker
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link to="/register" className="edv-reg-btn edv-reg-btn-ghost">
                    Return to application
                  </Link>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
