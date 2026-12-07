import { useEffect, useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { UserRole } from '@fsd-sdg4/contracts';
import { z } from '@fsd-sdg4/validation';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
  Users,
} from 'lucide-react';
import { Button, EdvarqLogo, Modal } from '@/components/ui';
import { ApiClientError } from '@/lib/apiClient';
import { createZodResolver } from '@/lib/zodResolver';
import type { AuthUser } from '../authApi';
import { getRoleHomePath, useAuth } from '../AuthContext';
import {
  LOGIN_MOTION,
  REMEMBERED_EMAIL_STORAGE_KEY,
  ROLE_CONFIG_MAP,
  type LoginRoleId,
} from '../loginTokens';
import { PasswordField } from './PasswordField';
import { RoleSelector } from './RoleSelector';
import { StatusMessage } from './StatusMessage';

interface LoginFormProps {
  selectedRole: LoginRoleId;
  onSelectRole: (role: LoginRoleId) => void;
}

const ROLE_WORKSPACE_META: Record<
  UserRole,
  { label: string; description: string; icon: typeof ShieldCheck }
> = {
  SUPER_ADMIN: {
    label: 'Super Admin Portal',
    description: 'Platform governance, institutions & system oversight',
    icon: ShieldCheck,
  },
  SCHOOL_ADMIN: {
    label: 'School Administrator Portal',
    description: 'Campus onboarding, staff, students & academic setup',
    icon: Building2,
  },
  TEACHER: {
    label: 'Teacher Portal',
    description: 'Classes, attendance, assignments & student grading',
    icon: BookOpen,
  },
  STUDENT: {
    label: 'Student Portal',
    description: 'Courses, submissions, timetable & progress tracking',
    icon: GraduationCap,
  },
  PARENT: {
    label: 'Parent / Guardian Portal',
    description: 'Attendance updates, academic progress & messages',
    icon: Users,
  },
};

function readRememberedEmail(): string {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return '';
    return window.localStorage.getItem(REMEMBERED_EMAIL_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

function writeRememberedEmail(email: string | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (email) {
      window.localStorage.setItem(REMEMBERED_EMAIL_STORAGE_KEY, email);
    } else {
      window.localStorage.removeItem(REMEMBERED_EMAIL_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors in private/restricted browsers
  }
}

function buildLoginSchema(role: LoginRoleId, useParentOtp: boolean) {
  const isEmailOnly = role === 'SCHOOL_ADMIN' || role === 'TEACHER';
  return z.object({
    email: isEmailOnly
      ? z.string().trim().email('Please enter a valid email address')
      : z.string().trim().min(3, 'Please enter your ID, email, or mobile number'),
    password:
      role === 'PARENT' && useParentOtp
        ? z.string().optional().default('')
        : z.string().min(1, 'Password is required'),
    otp:
      role === 'PARENT' && useParentOtp
        ? z
            .string()
            .trim()
            .regex(/^\d{6}$/, 'Enter the 6-digit verification code')
        : z.string().optional().default(''),
  });
}

type LoginFormValues = {
  email: string;
  password: string;
  otp: string;
};

export function LoginForm({ selectedRole, onSelectRole }: LoginFormProps) {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const prefersReducedMotion = useReducedMotion();

  const identifierId = useId();
  const identifierErrorId = `${identifierId}-error`;
  const otpId = useId();
  const otpHintId = `${otpId}-hint`;
  const otpErrorId = `${otpId}-error`;
  const rememberId = useId();

  const locationState = location.state as {
    from?: { pathname?: string };
    email?: string;
    activated?: boolean;
    passwordReset?: boolean;
    sessionExpired?: boolean;
    inviteExpired?: boolean;
  } | null;

  const isExpiredQuery =
    searchParams.get('session') === 'expired' || searchParams.get('reason') === 'expired';
  const isInviteExpiredQuery =
    searchParams.get('invite') === 'expired' || Boolean(locationState?.inviteExpired);

  const initialRemembered = readRememberedEmail();
  const [rememberMe, setRememberMe] = useState<boolean>(Boolean(initialRemembered));
  const [parentUseOtp, setParentUseOtp] = useState<boolean>(false);
  const [otpSent, setOtpSent] = useState<boolean>(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [rateLimitSeconds, setRateLimitSeconds] = useState<number>(0);
  const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );
  const [activationSuccess, setActivationSuccess] = useState<boolean>(
    Boolean(locationState?.activated),
  );
  const [passwordResetSuccess, setPasswordResetSuccess] = useState<boolean>(
    Boolean(locationState?.passwordReset),
  );
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState<boolean>(
    Boolean(locationState?.sessionExpired || isExpiredQuery),
  );
  const [inviteExpiredNotice, setInviteExpiredNotice] = useState<boolean>(isInviteExpiredQuery);
  const [pendingWorkspaceUser, setPendingWorkspaceUser] = useState<AuthUser | null>(null);
  const [registerModalOpen, setRegisterModalOpen] = useState<boolean>(false);
  const [supportModalOpen, setSupportModalOpen] = useState<boolean>(false);

  const formRef = useRef<HTMLFormElement | null>(null);
  const otpAbortRef = useRef<AbortController | null>(null);
  const redirectTimerRef = useRef<number | null>(null);

  const roleConfig = ROLE_CONFIG_MAP[selectedRole];
  const isEmailRole = selectedRole === 'SCHOOL_ADMIN' || selectedRole === 'TEACHER';
  const isOtpMode = selectedRole === 'PARENT' && parentUseOtp;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    clearErrors,
    formState: { errors, touchedFields, isSubmitting },
  } = useForm<LoginFormValues>({
    mode: 'onTouched',
    reValidateMode: 'onBlur',
    resolver: createZodResolver(buildLoginSchema(selectedRole, parentUseOtp)),
    defaultValues: {
      email: locationState?.email ?? initialRemembered,
      password: '',
      otp: '',
    },
  });

  const watchedEmail = watch('email');
  const isEmailValidOnBlur =
    Boolean(touchedFields.email) &&
    !errors.email &&
    (isEmailRole
      ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(watchedEmail.trim())
      : watchedEmail.trim().length >= 3);

  // Track browser online/offline state
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Cleanup redirect timer on unmount
  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
      otpAbortRef.current?.abort();
    };
  }, []);

  // WebOTP progressive enhancement when parent OTP mode is active
  useEffect(() => {
    if (!isOtpMode || typeof window === 'undefined' || !('OTPCredential' in window)) {
      return;
    }

    otpAbortRef.current?.abort();
    const ac = new AbortController();
    otpAbortRef.current = ac;

    type OtpCredentialsContainer = CredentialsContainer & {
      get(options: {
        otp: { transport: string[] };
        signal: AbortSignal;
      }): Promise<{ code?: string } | null>;
    };

    (navigator.credentials as OtpCredentialsContainer)
      .get({ otp: { transport: ['sms'] }, signal: ac.signal })
      .then((otp) => {
        if (otp?.code) {
          setValue('otp', otp.code, { shouldValidate: true });
          formRef.current?.requestSubmit();
        }
      })
      .catch(() => {
        // Ignore AbortError or unsupported transport errors
      });

    return () => {
      ac.abort();
    };
  }, [isOtpMode, setValue]);

  const handleRoleChange = (nextRole: LoginRoleId) => {
    onSelectRole(nextRole);
    clearErrors();
    setServerError(null);
    if (nextRole !== 'PARENT') {
      setParentUseOtp(false);
      setOtpSent(false);
    }
  };

  const fromState = locationState?.from?.pathname;

  const onSubmit = async (values: LoginFormValues) => {
    if (rateLimitSeconds > 0 || isOffline) return;

    otpAbortRef.current?.abort();
    setServerError(null);
    setSessionExpiredNotice(false);
    writeRememberedEmail(rememberMe ? values.email.trim().toLowerCase() : null);

    try {
      const signedInUser = await login({
        email: values.email.trim(),
        password: isOtpMode ? (values.otp ?? '') : (values.password ?? ''),
      });

      const authorizedRoles =
        signedInUser.roles && signedInUser.roles.length > 1 ? signedInUser.roles : null;

      if (authorizedRoles) {
        setPendingWorkspaceUser(signedInUser);
        return;
      }

      setSubmitSuccess(true);
      const target =
        fromState && fromState !== '/login' ? fromState : getRoleHomePath(signedInUser.role);

      if (prefersReducedMotion) {
        navigate(target, { replace: true });
      } else {
        redirectTimerRef.current = window.setTimeout(() => {
          navigate(target, { replace: true });
        }, 280);
      }
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.status === 429) {
          setRateLimitSeconds(30);
          setServerError(null);
        } else {
          // Never reveal whether an email exists; use safe generic fallback if detail is absent
          setServerError(
            error.detail || "We couldn't sign you in. Check your details and try again.",
          );
        }
      } else {
        setServerError("We couldn't sign you in. Check your details and try again.");
      }
    }
  };

  const handleSelectWorkspace = (role: UserRole) => {
    navigate(getRoleHomePath(role), { replace: true });
  };

  const handleSwitchAccount = async () => {
    setPendingWorkspaceUser(null);
    await logout();
  };

  if (pendingWorkspaceUser && pendingWorkspaceUser.roles) {
    return (
      <div className="mx-auto w-full max-w-[400px] space-y-6">
        <div className="flex items-center justify-between">
          <EdvarqLogo size="sm" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#A6F4C5] bg-[#ECFDF3] px-3 py-1 text-xs font-semibold text-[#027A48]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Signed in as {pendingWorkspaceUser.email}</span>
          </div>
          <h1
            id="login-heading"
            className="font-heading-jakarta text-[32px] font-extrabold text-[var(--ink-900)]"
          >
            Select Your Workspace
          </h1>
          <p className="text-base text-[var(--ink-600)]">
            Your account is authorized for multiple roles. Choose a portal to continue.
          </p>
        </div>

        <div className="space-y-2.5" role="list" aria-label="Authorized workspaces">
          {pendingWorkspaceUser.roles.map((role) => {
            const meta = ROLE_WORKSPACE_META[role];
            const Icon = meta.icon;
            return (
              <button
                key={role}
                type="button"
                onClick={() => handleSelectWorkspace(role)}
                className="group flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface-0)] p-3.5 text-left transition-all hover:border-[var(--blue-500)] hover:bg-[var(--surface-50)] focus-visible:outline-2 focus-visible:outline-[var(--blue-500)]"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[var(--surface-50)] text-[var(--blue-600)] transition-colors group-hover:bg-[var(--blue-600)] group-hover:text-white">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink-900)]">{meta.label}</p>
                    <p className="text-[13px] text-[var(--ink-600)]">{meta.description}</p>
                  </div>
                </div>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-[var(--ink-500)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--blue-600)]"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={() => void handleSwitchAccount()}
            className="cursor-pointer text-sm font-medium text-[var(--ink-600)] hover:text-[var(--ink-900)] hover:underline underline-offset-2"
          >
            Sign in with a different account
          </button>
        </div>
      </div>
    );
  }

  const IdentifierIcon =
    selectedRole === 'STUDENT' ? UserRound : selectedRole === 'PARENT' ? Phone : Mail;

  return (
    <div className="mx-auto w-full max-w-[400px]">
      {/* 1. Top Bar: Logo + Need help? */}
      <div className="flex items-center justify-between gap-4">
        <EdvarqLogo size="sm" />
        <button
          type="button"
          onClick={() => setSupportModalOpen(true)}
          aria-label="Need help? Support & help"
          className="edv-link-underline inline-flex min-h-[44px] cursor-pointer items-center text-sm font-medium text-[var(--ink-600)] transition-colors hover:text-[var(--blue-600)]"
        >
          Need help?
        </button>
      </div>

      {/* 2. Eyebrow + H1 + Dynamic Subtitle */}
      <div className="mt-4 space-y-1.5">
        <p className="text-xs font-semibold tracking-[0.12em] text-[var(--blue-600)] uppercase">
          Workspace Sign In
        </p>
        <h1
          id="login-heading"
          className="font-heading-jakarta text-[32px] leading-[1.1] font-extrabold text-[var(--ink-900)] sm:text-[36px]"
        >
          Welcome back
        </h1>
        <div className="min-h-[22px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={selectedRole}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -3 }}
              transition={{ duration: LOGIN_MOTION.crossFadeDuration, ease: LOGIN_MOTION.ease }}
              className="text-[15px] text-[var(--ink-600)]"
            >
              {roleConfig.subtitle}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      {/* 3. Multi-Role Selector */}
      <div className="mt-4">
        <RoleSelector value={selectedRole} onChange={handleRoleChange} />
      </div>

      {/* Status & Error Live Region */}
      <div className="space-y-2 [&:not(:empty)]:mt-3" aria-live="polite">
        {isOffline && (
          <StatusMessage
            variant="offline"
            title="You appear to be offline"
            message="Check your internet connection before signing in."
          />
        )}

        {activationSuccess && !serverError && (
          <StatusMessage
            variant="success"
            title="Account Activated"
            message="Your account has been successfully activated. Sign in below with your new password to access your portal."
            onDismiss={() => setActivationSuccess(false)}
          />
        )}

        {passwordResetSuccess && !serverError && (
          <StatusMessage
            variant="success"
            title="Password Reset Successful"
            message="Your password has been updated. Sign in below using your new password."
            onDismiss={() => setPasswordResetSuccess(false)}
          />
        )}

        {sessionExpiredNotice && !serverError && (
          <StatusMessage
            variant="warning"
            title="Session Expired"
            message="Your session has expired for security. Please sign in again to continue."
            onDismiss={() => setSessionExpiredNotice(false)}
          />
        )}

        {inviteExpiredNotice && !serverError && (
          <StatusMessage
            variant="invite-expired"
            title="Invitation Expired"
            message="That activation link has expired. Ask your School Administrator to issue a new invite."
            onDismiss={() => setInviteExpiredNotice(false)}
          />
        )}

        {rateLimitSeconds > 0 && (
          <StatusMessage
            variant="locked"
            title="Too many sign-in attempts"
            message="For your security, sign-in is temporarily paused."
            retryAfterSeconds={rateLimitSeconds}
            onRetryReady={() => setRateLimitSeconds(0)}
          />
        )}

        {serverError && (
          <StatusMessage
            variant="error"
            title="Sign-in failed"
            message={serverError}
            onDismiss={() => setServerError(null)}
          />
        )}
      </div>

      {/* 4. Sign-In Form */}
      <form
        ref={formRef}
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        aria-labelledby="login-heading"
        className="mt-4 flex flex-col gap-4"
      >
        {/* Role-adaptive Identifier Field */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={identifierId} className="text-sm font-semibold text-[var(--ink-900)]">
            {roleConfig.identifierLabel}
          </label>
          <motion.div
            key={errors.email?.message ? `id-err-${errors.email.message}` : 'id-ok'}
            animate={
              errors.email?.message && !prefersReducedMotion
                ? { x: [0, -4, 4, -3, 3, 0] }
                : { x: 0 }
            }
            transition={{ duration: 0.28 }}
            className="relative flex items-center"
          >
            <IdentifierIcon
              className="pointer-events-none absolute left-3.5 h-[18px] w-[18px] text-[var(--ink-500)]"
              aria-hidden="true"
            />
            <input
              id={identifierId}
              type={roleConfig.identifierType}
              inputMode={roleConfig.identifierInputMode}
              autoComplete={roleConfig.identifierAutoComplete}
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              enterKeyHint="next"
              required
              placeholder={roleConfig.identifierPlaceholder}
              aria-invalid={errors.email ? 'true' : 'false'}
              aria-describedby={errors.email ? identifierErrorId : undefined}
              {...register('email')}
              className={`h-[48px] w-full rounded-[14px] border bg-[var(--surface-0)] pr-10 pl-10 text-base text-[var(--ink-900)] placeholder:text-[var(--ink-500)] transition-all duration-150 focus:border-[var(--blue-500)] focus:ring-[3px] focus:ring-[#2F6BFF]/25 focus:outline-none ${
                errors.email
                  ? 'border-[var(--danger)] focus:border-[var(--danger)] focus:ring-[#D92D20]/20'
                  : 'border-[var(--border)] hover:border-[#B6C5E3]'
              }`}
            />
            {isEmailValidOnBlur && (
              <CheckCircle2
                className="pointer-events-none absolute right-3.5 h-[18px] w-[18px] text-[var(--success)]"
                aria-hidden="true"
              />
            )}
          </motion.div>
          {errors.email?.message && (
            <p
              id={identifierErrorId}
              role="alert"
              className="flex items-start gap-1.5 text-[13px] leading-snug font-medium text-[var(--danger)]"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.email.message}</span>
            </p>
          )}
        </div>

        {/* Password or Parent One-Time Code (reserved min-height prevents layout jump) */}
        <div className="min-h-[84px]">
          <AnimatePresence mode="wait" initial={false}>
            {isOtpMode ? (
              <motion.div
                key="parent-otp"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: LOGIN_MOTION.crossFadeDuration }}
                className="flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={otpId} className="text-sm font-semibold text-[var(--ink-900)]">
                    One-time code
                  </label>
                  <button
                    type="button"
                    onClick={() => setOtpSent(true)}
                    className="cursor-pointer text-xs font-semibold text-[var(--blue-600)] hover:underline underline-offset-2"
                  >
                    {otpSent ? 'Resend code' : 'Send code'}
                  </button>
                </div>
                <p id={otpHintId} className="text-[13px] text-[var(--ink-600)]">
                  {otpSent
                    ? 'Enter the 6-digit code sent to your mobile or email.'
                    : 'We will send a 6-digit code to your registered mobile or email.'}
                </p>
                <input
                  id={otpId}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="\d{6}"
                  maxLength={6}
                  enterKeyHint="done"
                  required
                  placeholder="123456"
                  aria-invalid={errors.otp ? 'true' : 'false'}
                  aria-describedby={errors.otp ? `${otpHintId} ${otpErrorId}` : otpHintId}
                  {...register('otp')}
                  className={`h-[52px] w-full rounded-[14px] border bg-[var(--surface-0)] px-4 font-mono text-base tracking-[0.3em] text-[var(--ink-900)] placeholder:tracking-normal placeholder:text-[var(--ink-500)] transition-all duration-150 focus:border-[var(--blue-500)] focus:ring-[3px] focus:ring-[#2F6BFF]/25 focus:outline-none ${
                    errors.otp
                      ? 'border-[var(--danger)] focus:border-[var(--danger)] focus:ring-[#D92D20]/20'
                      : 'border-[var(--border)] hover:border-[#B6C5E3]'
                  }`}
                />
                {errors.otp?.message && (
                  <p
                    id={otpErrorId}
                    role="alert"
                    className="flex items-start gap-1.5 text-[13px] leading-snug font-medium text-[var(--danger)]"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{errors.otp.message}</span>
                  </p>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="password-field"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: LOGIN_MOTION.crossFadeDuration }}
              >
                <PasswordField error={errors.password?.message} {...register('password')} />
              </motion.div>
            )}
          </AnimatePresence>

          {selectedRole === 'PARENT' && (
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setParentUseOtp((prev) => !prev);
                  clearErrors(['password', 'otp']);
                }}
                className="cursor-pointer text-[13px] font-semibold text-[var(--blue-600)] hover:underline underline-offset-2"
              >
                {parentUseOtp ? 'Use password instead' : 'Use one-time code instead'}
              </button>
            </div>
          )}
        </div>

        {/* 5. Remember my email + Forgot password? */}
        <div className="flex items-center justify-between gap-3">
          <label
            htmlFor={rememberId}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm font-medium text-[var(--ink-600)] select-none"
          >
            <span className="relative flex h-5 w-5 items-center justify-center">
              <input
                id={rememberId}
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="peer h-5 w-5 cursor-pointer appearance-none rounded-[6px] border border-[var(--border)] bg-[var(--surface-0)] transition-colors checked:border-[var(--blue-600)] checked:bg-[var(--blue-600)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue-500)]"
              />
              <motion.svg
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute h-3.5 w-3.5 text-white"
                initial={false}
                animate={rememberMe ? { scale: 1, opacity: 1 } : { scale: 0.5, opacity: 0 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 500, damping: 24 }
                }
              >
                <path
                  d="M3.5 8.5L6.5 11.5L12.5 5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </motion.svg>
            </span>
            <span>Remember my email</span>
          </label>

          <Link
            to="/forgot-password"
            className="edv-link-underline inline-flex min-h-[44px] items-center text-sm font-semibold text-[var(--blue-600)]"
          >
            Forgot password?
          </Link>
        </div>

        {/* 6. Primary Sign In Button */}
        <button
          type="submit"
          disabled={isSubmitting || rateLimitSeconds > 0 || isOffline || submitSuccess}
          aria-busy={isSubmitting}
          className="edv-login-btn-primary inline-flex h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] px-5 text-base font-semibold text-white disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue-500)]"
        >
          {submitSuccess ? (
            <>
              <Check className="h-5 w-5" aria-hidden="true" />
              <span>Signed in</span>
            </>
          ) : isSubmitting ? (
            <>
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
                aria-hidden="true"
              />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <span>Sign in</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      {/* 7. Divider + Quiet Two-Column Secondary Row */}
      <div className="mt-5 border-t border-[var(--border)] pt-4">
        <div className="grid grid-cols-1 gap-2 text-[13px] sm:grid-cols-2 sm:items-center">
          <div className="text-[var(--ink-600)]">
            Have an invite?{' '}
            <Link
              to="/accept-invitation"
              className="edv-link-underline font-semibold text-[var(--blue-600)]"
            >
              Activate account
            </Link>
          </div>
          <div className="sm:text-right">
            <button
              type="button"
              onClick={() => setRegisterModalOpen(true)}
              className="edv-link-underline cursor-pointer font-semibold text-[var(--ink-600)] hover:text-[var(--blue-600)]"
            >
              Register your institution
            </button>
          </div>
        </div>

        {/* 8. Security Footer Line */}
        <p className="mt-3 flex items-center justify-center gap-1.5 text-[12px] text-[var(--ink-500)]">
          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Protected by encrypted sessions and role-based access.</span>
        </p>
      </div>

      {/* Institution Registration & Onboarding Guide Modal */}
      <Modal
        open={registerModalOpen}
        onClose={() => setRegisterModalOpen(false)}
        title="Register Your Institution"
        description="How schools and districts onboard onto the EDVARQ connected platform."
        size="md"
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="ghost" onClick={() => setRegisterModalOpen(false)}>
              Close
            </Button>
            <Link
              to="/accept-invitation"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[14px] border border-[var(--border-strong)] bg-white px-4 py-2 text-sm font-semibold text-[var(--ink-700)] hover:bg-[var(--surface-sunken)]"
            >
              <span>Activate Admin Invitation</span>
            </Link>
            <Link
              to="/register"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[14px] bg-[var(--blue-600)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--blue-500)]"
            >
              <span>Start institution application</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        }
      >
        <div className="space-y-3 text-sm text-[var(--ink-600)]">
          <p>
            EDVARQ uses zero-trust tenant provisioning so each school workspace is isolated from day
            one:
          </p>
          <ol className="list-decimal space-y-2 pl-5 text-[13px] leading-relaxed text-[var(--ink-900)]">
            <li>
              <strong>Apply online:</strong> Complete the guided institution application with your
              campus details, lead administrator, and verification documents.
            </li>
            <li>
              <strong>Verify &amp; review:</strong> Confirm the administrator email address, then
              the EDVARQ platform team reviews the application and documents.
            </li>
            <li>
              <strong>Tenant activation:</strong> After approval we provision your isolated tenant
              and issue an encrypted School Administrator invitation. Open it on the{' '}
              <Link
                to="/accept-invitation"
                className="font-semibold text-[var(--blue-600)] hover:underline"
              >
                Account Activation
              </Link>{' '}
              page.
            </li>
            <li>
              <strong>Guided campus setup:</strong> After signing in, School Administrators complete
              academic terms, grades, subjects, and staff/student imports in the School Onboarding
              wizard.
            </li>
          </ol>
          <div className="rounded-[12px] border border-[var(--border-default)] bg-[var(--surface-sunken)] p-3 text-[12.5px] leading-relaxed">
            Already started an application?{' '}
            <Link
              to="/register/status"
              className="font-semibold text-[var(--blue-600)] hover:underline"
            >
              Track its status
            </Link>{' '}
            with your application reference.
          </div>
        </div>
      </Modal>

      {/* Sign-In Support & Help Modal */}
      <Modal
        open={supportModalOpen}
        onClose={() => setSupportModalOpen(false)}
        title="Sign-In Support & Help"
        description="Quick recovery options for your Edvarq workspace account."
        size="sm"
        footer={
          <Button variant="secondary" onClick={() => setSupportModalOpen(false)}>
            Got it
          </Button>
        }
      >
        <div className="space-y-3 text-[13px] leading-relaxed text-[var(--ink-600)]">
          <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-50)] p-3.5">
            <p className="font-semibold text-[var(--ink-900)]">Forgot your password?</p>
            <p className="mt-0.5">
              Reset it securely using a 6-digit email verification OTP on{' '}
              <Link
                to="/forgot-password"
                className="font-semibold text-[var(--blue-600)] hover:underline"
              >
                Forgot password
              </Link>
              .
            </p>
          </div>
          <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-50)] p-3.5">
            <p className="font-semibold text-[var(--ink-900)]">First-time user with an invite?</p>
            <p className="mt-0.5">
              Use your institutional invitation token at{' '}
              <Link
                to="/accept-invitation"
                className="font-semibold text-[var(--blue-600)] hover:underline"
              >
                Activate account
              </Link>{' '}
              before signing in.
            </p>
          </div>
          <p className="text-[13px] text-[var(--ink-500)]">
            If your account is suspended or you need a new invitation, please contact your School
            Administrator.
          </p>
        </div>
      </Modal>
    </div>
  );
}
