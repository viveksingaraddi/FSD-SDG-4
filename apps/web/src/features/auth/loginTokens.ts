/**
 * Edvarq Login Design System Tokens
 * Colors, role accents, typography, spacing (8px grid), radii, and motion curves.
 */

export type LoginRoleId = 'SCHOOL_ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';

export interface RoleConfig {
  id: LoginRoleId;
  label: string;
  shortLabel: string;
  accent: string;
  accentSoft: string;
  accentBorder: string;
  subtitle: string;
  diagramCaption: string;
  identifierLabel: string;
  identifierPlaceholder: string;
  identifierType: 'email' | 'text';
  identifierInputMode: 'email' | 'text';
  identifierAutoComplete: string;
}

export const LOGIN_COLORS = {
  navy950: '#070D1F',
  navy900: '#0B1530',
  navy800: '#13214A',
  blue600: '#2457E6',
  blue500: '#2F6BFF',
  cyan400: '#22D3EE',
  surface50: '#F5F8FF',
  surface0: '#FFFFFF',
  border: '#DDE5F4',
  ink900: '#0B1530',
  ink600: '#3F4D6D',
  ink500: '#5B6B8C',
  inkOnDark: '#B4C0DC',
  danger: '#D92D20',
  success: '#12B76A',
  warning: '#F79009',
} as const;

export const ROLE_ACCENTS = {
  SUPER_ADMIN: '#7C5CFF',
  SCHOOL_ADMIN: '#2F6BFF',
  TEACHER: '#22D3EE',
  STUDENT: '#F59E0B',
  PARENT: '#10B981',
} as const;

export const LOGIN_TYPOGRAPHY = {
  headingFamily: "'Plus Jakarta Sans', Inter, system-ui, -apple-system, sans-serif",
  bodyFamily: "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  h1Desktop: '2.5rem', // 40px
  h1Mobile: '2.25rem', // 36px
  subtitle: '1rem', // 16px
  label: '0.875rem', // 14px
  input: '1rem', // 16px (prevents iOS zoom)
  helper: '0.8125rem', // 13px
  eyebrow: '0.75rem', // 12px
} as const;

export const LOGIN_SPACING = {
  pageDesktop: '48px',
  pageMobile: '20px',
  cardRadius: '28px',
  controlHeight: '52px',
  controlRadius: '14px',
  fieldGap: '24px',
  groupGap: '40px',
  formMaxWidth: '400px',
  formInnerPadding: '56px',
} as const;

export const LOGIN_MOTION = {
  ease: [0.22, 1, 0.36, 1] as const,
  hoverDuration: 0.18,
  switchDuration: 0.2,
  crossFadeDuration: 0.15,
  revealDuration: 0.45,
} as const;

export const ROLE_CONFIG_MAP: Record<LoginRoleId, RoleConfig> = {
  SCHOOL_ADMIN: {
    id: 'SCHOOL_ADMIN',
    label: 'School Admin',
    shortLabel: 'Admin',
    accent: ROLE_ACCENTS.SCHOOL_ADMIN,
    accentSoft: 'rgba(47, 107, 255, 0.12)',
    accentBorder: 'rgba(47, 107, 255, 0.45)',
    subtitle: 'Sign in to oversee campus operations and setup.',
    diagramCaption: 'Campus setup, staff & student provisioning',
    identifierLabel: 'Institutional email',
    identifierPlaceholder: 'name@school.edu',
    identifierType: 'email',
    identifierInputMode: 'email',
    identifierAutoComplete: 'username',
  },
  TEACHER: {
    id: 'TEACHER',
    label: 'Teacher',
    shortLabel: 'Teacher',
    accent: ROLE_ACCENTS.TEACHER,
    accentSoft: 'rgba(34, 211, 238, 0.14)',
    accentBorder: 'rgba(34, 211, 238, 0.5)',
    subtitle: 'Sign in to manage your classes and attendance.',
    diagramCaption: 'Classes, attendance, grading & feedback',
    identifierLabel: 'Institutional email',
    identifierPlaceholder: 'name@school.edu',
    identifierType: 'email',
    identifierInputMode: 'email',
    identifierAutoComplete: 'username',
  },
  STUDENT: {
    id: 'STUDENT',
    label: 'Student',
    shortLabel: 'Student',
    accent: ROLE_ACCENTS.STUDENT,
    accentSoft: 'rgba(245, 158, 11, 0.14)',
    accentBorder: 'rgba(245, 158, 11, 0.5)',
    subtitle: 'Sign in to view courses, tasks, and progress.',
    diagramCaption: 'Courses, assignments, timetable & progress',
    identifierLabel: 'Student ID or school email',
    identifierPlaceholder: 'STU-2026-0412 or name@school.edu',
    identifierType: 'text',
    identifierInputMode: 'text',
    identifierAutoComplete: 'username',
  },
  PARENT: {
    id: 'PARENT',
    label: 'Parent',
    shortLabel: 'Parent',
    accent: ROLE_ACCENTS.PARENT,
    accentSoft: 'rgba(16, 185, 129, 0.14)',
    accentBorder: 'rgba(16, 185, 129, 0.48)',
    subtitle: 'Sign in to follow attendance and family updates.',
    diagramCaption: 'Attendance alerts, grades & school messages',
    identifierLabel: 'Mobile number or email',
    identifierPlaceholder: '+1 (555) 234-5678 or parent@example.com',
    identifierType: 'text',
    identifierInputMode: 'text',
    identifierAutoComplete: 'username',
  },
};

export const LOGIN_ROLES: readonly RoleConfig[] = [
  ROLE_CONFIG_MAP.SCHOOL_ADMIN,
  ROLE_CONFIG_MAP.TEACHER,
  ROLE_CONFIG_MAP.STUDENT,
  ROLE_CONFIG_MAP.PARENT,
] as const;

export const SELECTED_ROLE_STORAGE_KEY = 'edvarq.auth.selectedRole';
export const REMEMBERED_EMAIL_STORAGE_KEY = 'edvarq.auth.rememberedEmail';
