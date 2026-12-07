import { forwardRef, useId, useState, type InputHTMLAttributes, type KeyboardEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, AlertTriangle, Eye, EyeOff, Lock } from 'lucide-react';

export interface PasswordFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  error?: string | undefined;
}

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField(
    {
      label = 'Password',
      error,
      id: providedId,
      name = 'password',
      placeholder = 'Enter your password',
      autoComplete = 'current-password',
      onKeyDown,
      onKeyUp,
      className = '',
      ...rest
    },
    ref,
  ) {
    const generatedId = useId();
    const inputId = providedId ?? generatedId;
    const errorId = `${inputId}-error`;
    const capsLockId = `${inputId}-capslock`;

    const [showPassword, setShowPassword] = useState(false);
    const [capsLockOn, setCapsLockOn] = useState(false);
    const prefersReducedMotion = useReducedMotion();

    const handleKeyCheck = (event: KeyboardEvent<HTMLInputElement>) => {
      if (typeof event.getModifierState === 'function') {
        setCapsLockOn(event.getModifierState('CapsLock'));
      }
    };

    const describedByIds = [error ? errorId : null, capsLockOn ? capsLockId : null]
      .filter(Boolean)
      .join(' ');

    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={inputId} className="text-sm font-semibold text-[var(--ink-900)]">
            {label}
          </label>
          {capsLockOn && (
            <span
              id={capsLockId}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#B54708]"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-[var(--warning)]" aria-hidden="true" />
              <span>Caps Lock is on</span>
            </span>
          )}
        </div>

        <motion.div
          key={error ? `err-${error}` : 'ok'}
          animate={error && !prefersReducedMotion ? { x: [0, -4, 4, -3, 3, 0] } : { x: 0 }}
          transition={{ duration: 0.28 }}
          className="relative flex items-center"
        >
          <Lock
            className="pointer-events-none absolute left-3.5 h-[18px] w-[18px] text-[var(--ink-500)]"
            aria-hidden="true"
          />
          <input
            ref={ref}
            id={inputId}
            name={name}
            type={showPassword ? 'text' : 'password'}
            autoComplete={autoComplete}
            enterKeyHint="done"
            required
            placeholder={placeholder}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={describedByIds || undefined}
            onKeyDown={(e) => {
              handleKeyCheck(e);
              onKeyDown?.(e);
            }}
            onKeyUp={(e) => {
              handleKeyCheck(e);
              onKeyUp?.(e);
            }}
            className={`h-[48px] w-full rounded-[14px] border bg-[var(--surface-0)] pr-12 pl-10 text-base text-[var(--ink-900)] placeholder:text-[var(--ink-500)] transition-all duration-150 focus:border-[var(--blue-500)] focus:ring-[3px] focus:ring-[#2F6BFF]/25 focus:outline-none ${
              error
                ? 'border-[var(--danger)] focus:border-[var(--danger)] focus:ring-[#D92D20]/20'
                : 'border-[var(--border)] hover:border-[#B6C5E3]'
            } ${className}`.trim()}
            {...rest}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            className="absolute right-1 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[10px] text-[var(--ink-600)] transition-colors hover:bg-[var(--surface-50)] hover:text-[var(--ink-900)] focus-visible:outline-2 focus-visible:outline-[var(--blue-500)]"
          >
            {showPassword ? (
              <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>
        </motion.div>

        {error && (
          <p
            id={errorId}
            role="alert"
            className="flex items-start gap-1.5 text-[13px] leading-snug font-medium text-[var(--danger)]"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  },
);
