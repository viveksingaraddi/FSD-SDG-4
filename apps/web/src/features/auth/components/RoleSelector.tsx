import { useRef, type KeyboardEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BookOpen, Building2, GraduationCap, Users } from 'lucide-react';
import { LOGIN_MOTION, LOGIN_ROLES, type LoginRoleId } from '../loginTokens';

interface RoleSelectorProps {
  value: LoginRoleId;
  onChange: (role: LoginRoleId) => void;
}

const ROLE_ICONS: Record<LoginRoleId, typeof Building2> = {
  SCHOOL_ADMIN: Building2,
  TEACHER: BookOpen,
  STUDENT: GraduationCap,
  PARENT: Users,
};

export function RoleSelector({ value, onChange }: RoleSelectorProps) {
  const prefersReducedMotion = useReducedMotion();
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const total = LOGIN_ROLES.length;
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      nextIndex = (index + 1) % total;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      nextIndex = (index - 1 + total) % total;
    } else if (event.key === 'Home') {
      event.preventDefault();
      nextIndex = 0;
    } else if (event.key === 'End') {
      event.preventDefault();
      nextIndex = total - 1;
    }

    if (nextIndex !== null) {
      const nextRole = LOGIN_ROLES[nextIndex];
      if (nextRole) {
        onChange(nextRole.id);
        buttonRefs.current[nextIndex]?.focus();
      }
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label="Select your workspace role"
      className="grid grid-cols-2 gap-2 sm:grid-cols-4"
    >
      {LOGIN_ROLES.map((role, index) => {
        const isSelected = value === role.id;
        const Icon = ROLE_ICONS[role.id];

        return (
          <button
            key={role.id}
            ref={(el) => {
              buttonRefs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onChange(role.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`relative flex min-h-[52px] cursor-pointer flex-col items-center justify-center gap-1 rounded-[14px] border px-2 py-2 text-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue-500)] ${
              isSelected
                ? 'border-transparent text-[var(--ink-900)]'
                : 'border-[var(--border)] bg-[var(--surface-0)] text-[var(--ink-600)] hover:border-[#B6C5E3] hover:bg-[var(--surface-50)]'
            }`}
          >
            {isSelected && (
              <motion.span
                layoutId="edv-role-active-pill"
                aria-hidden="true"
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: LOGIN_MOTION.switchDuration, ease: LOGIN_MOTION.ease }
                }
                className="pointer-events-none absolute inset-0 rounded-[14px] border-[1.5px] bg-[var(--surface-50)] shadow-xs"
                style={{
                  borderColor: role.accent,
                  boxShadow: `0 4px 14px -4px ${role.accentSoft}`,
                }}
              />
            )}

            <span className="relative z-10 flex items-center justify-center">
              <Icon
                className="h-4 w-4 transition-colors duration-150"
                style={{ color: isSelected ? role.accent : 'var(--ink-500)' }}
                aria-hidden="true"
              />
            </span>
            <span className="relative z-10 text-[12px] leading-tight font-semibold whitespace-nowrap">
              {role.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
