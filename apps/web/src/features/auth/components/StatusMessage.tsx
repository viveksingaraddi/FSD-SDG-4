import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  WifiOff,
  X,
} from 'lucide-react';

export type StatusVariant =
  | 'error'
  | 'locked'
  | 'success'
  | 'warning'
  | 'offline'
  | 'invite-expired';

export interface StatusMessageProps {
  variant: StatusVariant;
  title: string;
  message: string;
  retryAfterSeconds?: number | undefined;
  onRetryReady?: (() => void) | undefined;
  onDismiss?: (() => void) | undefined;
}

const VARIANT_STYLES: Record<
  StatusVariant,
  {
    container: string;
    iconColor: string;
    titleColor: string;
    bodyColor: string;
    Icon: typeof AlertCircle;
    liveRole: 'alert' | 'status';
  }
> = {
  error: {
    container: 'border-[#FECDCA] bg-[#FEF3F2]',
    iconColor: 'text-[var(--danger)]',
    titleColor: 'text-[#912018]',
    bodyColor: 'text-[#B42318]',
    Icon: AlertCircle,
    liveRole: 'alert',
  },
  locked: {
    container: 'border-[#FEDF89] bg-[#FFFAEB]',
    iconColor: 'text-[#B54708]',
    titleColor: 'text-[#7A2E0E]',
    bodyColor: 'text-[#93370D]',
    Icon: Clock,
    liveRole: 'alert',
  },
  'invite-expired': {
    container: 'border-[#FEDF89] bg-[#FFFAEB]',
    iconColor: 'text-[#B54708]',
    titleColor: 'text-[#7A2E0E]',
    bodyColor: 'text-[#93370D]',
    Icon: Info,
    liveRole: 'alert',
  },
  warning: {
    container: 'border-[#FEDF89] bg-[#FFFAEB]',
    iconColor: 'text-[#B54708]',
    titleColor: 'text-[#7A2E0E]',
    bodyColor: 'text-[#93370D]',
    Icon: Clock,
    liveRole: 'status',
  },
  offline: {
    container: 'border-[var(--border)] bg-[var(--surface-50)]',
    iconColor: 'text-[var(--ink-600)]',
    titleColor: 'text-[var(--ink-900)]',
    bodyColor: 'text-[var(--ink-600)]',
    Icon: WifiOff,
    liveRole: 'alert',
  },
  success: {
    container: 'border-[#A6F4C5] bg-[#ECFDF3]',
    iconColor: 'text-[#027A48]',
    titleColor: 'text-[#05603A]',
    bodyColor: 'text-[#027A48]',
    Icon: CheckCircle2,
    liveRole: 'status',
  },
};

export function StatusMessage({
  variant,
  title,
  message,
  retryAfterSeconds,
  onRetryReady,
  onDismiss,
}: StatusMessageProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(retryAfterSeconds ?? 0);

  useEffect(() => {
    setSecondsLeft(retryAfterSeconds ?? 0);
  }, [retryAfterSeconds]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          onRetryReady?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secondsLeft, onRetryReady]);

  const style = VARIANT_STYLES[variant];
  const Icon = style.Icon;

  return (
    <div
      role={style.liveRole}
      aria-live={style.liveRole === 'alert' ? 'assertive' : 'polite'}
      className={`flex items-start gap-3 rounded-[14px] border px-3.5 py-3 text-[13px] leading-snug ${style.container}`}
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconColor}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className={`font-semibold ${style.titleColor}`}>{title}</p>
        <p className={`mt-0.5 ${style.bodyColor}`}>{message}</p>
        {variant === 'locked' && secondsLeft > 0 && (
          <p className={`mt-1 font-medium tabular-nums ${style.titleColor}`}>
            Try again in {secondsLeft}s
          </p>
        )}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={`Dismiss ${title}`}
          className={`-m-1 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-black/5 ${style.iconColor}`}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
