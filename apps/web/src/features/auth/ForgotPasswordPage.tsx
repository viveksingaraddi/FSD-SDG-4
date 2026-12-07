import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { emailSchema, otpCodeSchema } from '@fsd-sdg4/validation';
import { ArrowLeft, CheckCircle2, KeyRound, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  Alert,
  Button,
  Card,
  EdvarqMark,
  FormField,
  Heading,
  Input,
  PasswordInput,
  Text,
} from '@/components/ui';
import { ApiClientError } from '@/lib/apiClient';
import { requestPasswordResetOtp, resetPasswordWithToken, verifyPasswordResetOtp } from './authApi';

type RecoveryStep = 'EMAIL' | 'OTP' | 'RESET';

interface PasswordCriteria {
  hasMinLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
}

const RESEND_COOLDOWN_SECONDS = 30;

export function ForgotPasswordPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState<RecoveryStep>('EMAIL');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  const otpInputId = useId();

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = globalThis.setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => globalThis.clearTimeout(timer);
  }, [resendCooldown]);

  const criteria: PasswordCriteria = useMemo(
    () => ({
      hasMinLength: newPassword.length >= 12,
      hasUpper: /[A-Z]/.test(newPassword),
      hasLower: /[a-z]/.test(newPassword),
      hasNumber: /[0-9]/.test(newPassword),
      hasSpecial: /[^A-Za-z0-9]/.test(newPassword),
    }),
    [newPassword],
  );

  const isPasswordValid =
    criteria.hasMinLength &&
    criteria.hasUpper &&
    criteria.hasLower &&
    criteria.hasNumber &&
    criteria.hasSpecial;

  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  const handleRequestOtp = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const parsedEmail = emailSchema.safeParse(email.trim());
    if (!parsedEmail.success) {
      setErrorMessage(parsedEmail.error.issues[0]?.message ?? 'Enter a valid institutional email.');
      return;
    }

    setIsSubmitting(true);
    try {
      const normalized = parsedEmail.data;
      const res = await requestPasswordResetOtp(normalized);
      setEmail(normalized);
      setInfoMessage(res.message);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setStep('OTP');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.detail || 'Unable to process password reset request.');
      } else {
        setErrorMessage('An unexpected error occurred. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isSubmitting) return;
    setErrorMessage(null);
    setInfoMessage(null);
    setIsSubmitting(true);
    try {
      const res = await requestPasswordResetOtp(email);
      setOtp('');
      setInfoMessage(res.message);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.detail || 'Unable to resend OTP.');
      } else {
        setErrorMessage('An unexpected error occurred while resending OTP.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const parsedOtp = otpCodeSchema.safeParse(otp.trim());
    if (!parsedOtp.success) {
      setErrorMessage(
        parsedOtp.error.issues[0]?.message ?? 'Enter the 6-digit numeric OTP sent to your email.',
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await verifyPasswordResetOtp({ email, otp: parsedOtp.data });
      setResetToken(result.resetToken);
      setInfoMessage('OTP verified. Establish your new private password below.');
      setStep('RESET');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.detail || 'Invalid or expired verification OTP.');
      } else {
        setErrorMessage('Unable to verify OTP. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!isPasswordValid) {
      setErrorMessage('Your new password does not meet all security requirements.');
      return;
    }

    if (!passwordsMatch) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      await resetPasswordWithToken({ token: resetToken, newPassword });
      navigate('/login', {
        replace: true,
        state: {
          email,
          passwordReset: true,
        },
      });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.detail || 'Unable to reset password. Request a new OTP.');
      } else {
        setErrorMessage('An unexpected error occurred while resetting your password.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const stepIndex = step === 'EMAIL' ? 1 : step === 'OTP' ? 2 : 3;

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[var(--color-surface-canvas)] px-4 py-10">
      <main id="main-content" tabIndex={-1} className="w-full max-w-md outline-none">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3">
            <EdvarqMark size={48} />
          </div>
          <Heading level={1} size="h1">
            Reset your password
          </Heading>
          <Text variant="small" className="mt-1.5 text-[var(--color-text-secondary)]">
            Verify your identity via Gmail one-time code to recover access to any EDVARQ portal.
          </Text>
        </div>

        {/* Step Indicator */}
        <ol
          aria-label="Password recovery progress"
          className="mb-4 grid grid-cols-3 gap-2 text-center text-xs font-medium"
        >
          {[
            { num: 1, label: '1. Email' },
            { num: 2, label: '2. Gmail OTP' },
            { num: 3, label: '3. New Password' },
          ].map((item) => {
            const active = stepIndex === item.num;
            const completed = stepIndex > item.num;
            return (
              <li
                key={item.num}
                aria-current={active ? 'step' : undefined}
                className={`rounded-[var(--radius-md)] border px-2 py-1.5 ${
                  active
                    ? 'border-[var(--color-brand-accent)] bg-[var(--color-brand-accent-subtle)] text-[var(--color-brand-accent-dark)]'
                    : completed
                      ? 'border-emerald-200 bg-[var(--color-semantic-success-bg)] text-[var(--color-semantic-success-fg)]'
                      : 'border-[var(--color-border-default)] bg-[var(--color-surface-card)] text-[var(--color-text-muted)]'
                }`}
              >
                {item.label}
              </li>
            );
          })}
        </ol>

        <Card padding="lg">
          {errorMessage && (
            <Alert
              variant="danger"
              title="Verification issue"
              className="mb-4"
              onDismiss={() => setErrorMessage(null)}
            >
              {errorMessage}
            </Alert>
          )}

          {infoMessage && !errorMessage && (
            <Alert
              variant="info"
              title={step === 'OTP' ? 'Check your Gmail inbox' : 'Identity verified'}
              className="mb-4"
              onDismiss={() => setInfoMessage(null)}
            >
              {infoMessage}
            </Alert>
          )}

          {step === 'EMAIL' && (
            <form
              onSubmit={(e) => void handleRequestOtp(e)}
              noValidate
              className="flex flex-col gap-4"
            >
              <div className="flex items-center gap-2 text-sm font-medium text-[var(--color-text-primary)]">
                <Mail className="h-4 w-4 text-[var(--color-brand-accent)]" aria-hidden="true" />
                <span>Enter your registered institutional or parent email</span>
              </div>

              <FormField label="Account email" required>
                {(controlProps) => (
                  <Input
                    {...controlProps}
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@school.edu"
                  />
                )}
              </FormField>

              <Button type="submit" fullWidth loading={isSubmitting} className="mt-1">
                {isSubmitting ? 'Sending verification OTP...' : 'Send 6-Digit Gmail OTP'}
              </Button>
            </form>
          )}

          {step === 'OTP' && (
            <form
              onSubmit={(e) => void handleVerifyOtp(e)}
              noValidate
              className="flex flex-col gap-4"
            >
              <div className="flex items-center gap-2 text-sm font-medium text-[var(--color-text-primary)]">
                <ShieldCheck
                  className="h-4 w-4 text-[var(--color-brand-accent)]"
                  aria-hidden="true"
                />
                <span>
                  Enter the 6-digit OTP sent to{' '}
                  <strong className="font-semibold text-[var(--color-text-primary)]">
                    {email}
                  </strong>
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor={otpInputId}
                  className="text-sm font-medium text-[var(--color-text-primary)]"
                >
                  6-Digit Verification OTP{' '}
                  <span aria-hidden="true" className="text-[var(--color-semantic-danger-fg)]">
                    *
                  </span>
                </label>
                <Input
                  id={otpInputId}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="text-center font-mono text-xl tracking-[0.5em]"
                />
                <span className="text-xs text-[var(--color-text-muted)]">
                  Code expires in 10 minutes. Maximum 5 attempts allowed.
                </span>
              </div>

              <Button type="submit" fullWidth loading={isSubmitting} disabled={otp.length !== 6}>
                {isSubmitting ? 'Verifying OTP...' : 'Verify OTP & Continue'}
              </Button>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep('EMAIL');
                    setOtp('');
                    setErrorMessage(null);
                    setInfoMessage(null);
                  }}
                  className="font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] underline underline-offset-2 cursor-pointer"
                >
                  Use a different email
                </button>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || isSubmitting}
                  onClick={() => void handleResendOtp()}
                  className="inline-flex items-center gap-1 font-medium text-[var(--color-brand-accent)] hover:text-[var(--color-brand-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {step === 'RESET' && (
            <form
              onSubmit={(e) => void handleResetPassword(e)}
              noValidate
              className="flex flex-col gap-4"
            >
              <div className="flex items-center gap-2 text-sm font-medium text-[var(--color-text-primary)]">
                <KeyRound className="h-4 w-4 text-[var(--color-brand-accent)]" aria-hidden="true" />
                <span>Create a strong new password for {email}</span>
              </div>

              <FormField label="New password" required>
                {(controlProps) => (
                  <PasswordInput
                    {...controlProps}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 12 characters"
                  />
                )}
              </FormField>

              <FormField
                label="Confirm new password"
                required
                error={
                  confirmPassword.length > 0 && !passwordsMatch
                    ? 'Passwords do not match'
                    : undefined
                }
              >
                {(controlProps) => (
                  <PasswordInput
                    {...controlProps}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    hasError={confirmPassword.length > 0 && !passwordsMatch}
                  />
                )}
              </FormField>

              {/* Password policy checklist */}
              <ul
                aria-label="Password security requirements"
                className="space-y-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-canvas)] p-3 text-xs"
              >
                {[
                  { met: criteria.hasMinLength, label: 'At least 12 characters' },
                  { met: criteria.hasUpper, label: 'At least one uppercase letter (A-Z)' },
                  { met: criteria.hasLower, label: 'At least one lowercase letter (a-z)' },
                  { met: criteria.hasNumber, label: 'At least one digit (0-9)' },
                  { met: criteria.hasSpecial, label: 'At least one special character (!@#$...)' },
                ].map((req) => (
                  <li
                    key={req.label}
                    className={`flex items-center gap-2 ${
                      req.met
                        ? 'font-medium text-[var(--color-semantic-success-fg)]'
                        : 'text-[var(--color-text-muted)]'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{req.label}</span>
                  </li>
                ))}
              </ul>

              <Button
                type="submit"
                fullWidth
                loading={isSubmitting}
                disabled={!isPasswordValid || !passwordsMatch}
              >
                {isSubmitting ? 'Updating password...' : 'Reset Password & Sign In'}
              </Button>
            </form>
          )}

          <div className="mt-5 border-t border-[var(--color-border-default)] pt-4 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-brand-accent)] hover:text-[var(--color-brand-accent-hover)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to sign in</span>
            </Link>
          </div>
        </Card>

        <p className="mt-6 text-center text-[11px] text-[var(--color-text-muted)]">
          The Edvarq name is a working brand pending trademark and domain clearance.
        </p>
      </main>
    </div>
  );
}

export default ForgotPasswordPage;
