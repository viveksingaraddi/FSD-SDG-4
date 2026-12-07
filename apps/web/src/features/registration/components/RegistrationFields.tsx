import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  ReactNode,
} from 'react';

interface BaseFieldProps {
  id: string;
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  required?: boolean | undefined;
  className?: string | undefined;
}

function describedBy(id: string, hint?: string, error?: string): string | undefined {
  return (
    [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') ||
    undefined
  );
}

function FieldShell({
  id,
  label,
  error,
  hint,
  required,
  className,
  children,
}: BaseFieldProps & { children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="edv-reg-label">
        <span>{label}</span>
        {required ? (
          <span className="edv-reg-required" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint !== undefined ? (
        <p id={`${id}-hint`} className="edv-reg-hint">
          {hint}
        </p>
      ) : null}
      {error !== undefined ? (
        <p id={`${id}-error`} role="alert" className="edv-reg-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export interface TextFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'>, BaseFieldProps {}

export function TextField({
  id,
  label,
  error,
  hint,
  required,
  className,
  ...inputProps
}: TextFieldProps) {
  return (
    <FieldShell
      id={id}
      label={label}
      error={error}
      hint={hint}
      required={required}
      className={className}
    >
      <input
        id={id}
        aria-invalid={error !== undefined ? 'true' : 'false'}
        aria-describedby={describedBy(id, hint, error)}
        className="edv-reg-input"
        {...inputProps}
      />
    </FieldShell>
  );
}

export interface TextAreaFieldProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'className'>, BaseFieldProps {}

export function TextAreaField({
  id,
  label,
  error,
  hint,
  required,
  className,
  ...textareaProps
}: TextAreaFieldProps) {
  return (
    <FieldShell
      id={id}
      label={label}
      error={error}
      hint={hint}
      required={required}
      className={className}
    >
      <textarea
        id={id}
        aria-invalid={error !== undefined ? 'true' : 'false'}
        aria-describedby={describedBy(id, hint, error)}
        className="edv-reg-textarea"
        {...textareaProps}
      />
    </FieldShell>
  );
}

export interface SelectFieldProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'className'>, BaseFieldProps {
  options: { value: string; label: string }[];
  placeholder?: string | undefined;
}

export function SelectField({
  id,
  label,
  error,
  hint,
  required,
  className,
  options,
  placeholder,
  ...selectProps
}: SelectFieldProps) {
  return (
    <FieldShell
      id={id}
      label={label}
      error={error}
      hint={hint}
      required={required}
      className={className}
    >
      <select
        id={id}
        aria-invalid={error !== undefined ? 'true' : 'false'}
        aria-describedby={describedBy(id, hint, error)}
        className="edv-reg-select"
        {...selectProps}
      >
        {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}
