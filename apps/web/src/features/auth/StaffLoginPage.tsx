import { useId, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Lock, Mail, ShieldCheck } from 'lucide-react';
import '@/styles/login.css';
import { EdvarqLogo } from '@/components/ui';
import { ApiClientError } from '@/lib/apiClient';
import { getRoleHomePath, useAuth } from './AuthContext';
import { PasswordField } from './components/PasswordField';
import { StatusMessage } from './components/StatusMessage';

export function StaffLoginPage() {
  const { isAuthenticated, isLoading, user, login } = useAuth();
  const navigate = useNavigate();

  const emailId = useId();
  const mfaId = useId();

  const [step, setStep] = useState<'credentials' | 'mfa'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isLoading && isAuthenticated && user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  const handleCredentialsSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !email.includes('@')) {
      setError('Enter your platform staff email address.');
      return;
    }
    if (!password) {
      setError('Enter your password to continue.');
      return;
    }
    setStep('mfa');
  };

  const handleMfaSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!/^\d{6}$/.test(mfaCode.trim())) {
      setError('Enter the 6-digit authenticator code.');
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await login({ email: email.trim(), password });
      navigate(getRoleHomePath(signedInUser.role), { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.detail || "We couldn't verify your staff credentials.");
      } else {
        setError("We couldn't verify your staff credentials.");
      }
      setStep('credentials');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh w-full flex-col justify-between bg-[var(--surface-50)] p-5 sm:p-8 lg:p-12">
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-[460px] flex-1 items-center justify-center outline-none"
      >
        <div className="w-full rounded-[28px] border border-[var(--border)] bg-[var(--surface-0)] p-7 shadow-[0_24px_60px_-20px_rgba(11,21,48,0.14)] sm:p-10">
          <div className="flex items-center justify-between gap-3">
            <EdvarqLogo size="sm" />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#7C5CFF]/30 bg-[#7C5CFF]/10 px-3 py-1 text-xs font-semibold text-[#5B3DF5]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Platform Staff</span>
            </span>
          </div>

          <div className="mt-6 space-y-2">
            <p className="text-xs font-semibold tracking-[0.12em] text-[#7C5CFF] uppercase">
              Restricted Access
            </p>
            <h1 className="font-heading-jakarta text-[32px] leading-[1.15] font-extrabold text-[var(--ink-900)]">
              {step === 'credentials' ? 'Staff Sign In' : 'Two-Factor Verification'}
            </h1>
            <p className="text-base text-[var(--ink-600)]">
              {step === 'credentials'
                ? 'Sign in with your platform governance credentials.'
                : 'Enter the 6-digit verification code from your authenticator app.'}
            </p>
          </div>

          {error && (
            <div className="mt-5">
              <StatusMessage
                variant="error"
                title="Verification failed"
                message={error}
                onDismiss={() => setError(null)}
              />
            </div>
          )}

          {step === 'credentials' ? (
            <form onSubmit={handleCredentialsSubmit} noValidate className="mt-6 space-y-5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor={emailId} className="text-sm font-semibold text-[var(--ink-900)]">
                  Staff email
                </label>
                <div className="relative flex items-center">
                  <Mail
                    className="pointer-events-none absolute left-3.5 h-[18px] w-[18px] text-[var(--ink-500)]"
                    aria-hidden="true"
                  />
                  <input
                    id={emailId}
                    type="email"
                    autoComplete="username"
                    spellCheck={false}
                    autoCapitalize="none"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="staff@edvarq.org"
                    className="h-[52px] w-full rounded-[14px] border border-[var(--border)] bg-[var(--surface-0)] pr-4 pl-10 text-base text-[var(--ink-900)] placeholder:text-[var(--ink-500)] focus:border-[var(--blue-500)] focus:ring-[3px] focus:ring-[#2F6BFF]/25 focus:outline-none"
                  />
                </div>
              </div>

              <PasswordField
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />

              <button
                type="submit"
                className="edv-login-btn-primary inline-flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 text-base font-semibold text-white"
              >
                <span>Continue to MFA</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleMfaSubmit} noValidate className="mt-6 space-y-5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor={mfaId} className="text-sm font-semibold text-[var(--ink-900)]">
                  Authenticator code
                </label>
                <input
                  id={mfaId}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="\d{6}"
                  maxLength={6}
                  required
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="123456"
                  className="h-[52px] w-full rounded-[14px] border border-[var(--border)] bg-[var(--surface-0)] px-4 font-mono text-base tracking-[0.3em] text-[var(--ink-900)] placeholder:tracking-normal placeholder:text-[var(--ink-500)] focus:border-[var(--blue-500)] focus:ring-[3px] focus:ring-[#2F6BFF]/25 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="edv-login-btn-primary inline-flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 text-base font-semibold text-white disabled:opacity-65"
              >
                <span>{submitting ? 'Verifying...' : 'Verify & Sign in'}</span>
              </button>

              <button
                type="button"
                onClick={() => setStep('credentials')}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 text-sm font-medium text-[var(--ink-600)] hover:text-[var(--ink-900)]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to credentials</span>
              </button>
            </form>
          )}

          <div className="mt-8 border-t border-[var(--border)] pt-5 text-center">
            <Link
              to="/login"
              className="edv-link-underline text-sm font-semibold text-[var(--blue-600)]"
            >
              Return to workspace sign in
            </Link>
            <p className="mt-4 flex items-center justify-center gap-1.5 text-[13px] text-[var(--ink-500)]">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Hardware-backed MFA &amp; audit-logged staff sessions.</span>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default StaffLoginPage;
