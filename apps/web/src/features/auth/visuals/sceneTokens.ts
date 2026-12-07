/**
 * Palette + motion tokens for the login role-scenes.
 *
 * Deliberately small: every scene draws from a six-colour brand set plus the
 * role accent (and skin tones). All artwork is original inline SVG.
 */
import { ROLE_ACCENTS, type LoginRoleId } from '../loginTokens';

export const SCENE_VIEWBOX = {
  width: 560,
  height: 460,
} as const;

/**
 * Palette values resolve through CSS custom properties (declared in
 * `login-visuals.css`) so scenes can be recoloured without touching artwork.
 */
export const SCENE_PALETTE = {
  navy: 'var(--edv-navy)',
  navyDeep: 'var(--edv-navy-deep)',
  navySoft: 'var(--edv-navy-soft)',
  white: 'var(--edv-white)',
  indigo: 'var(--edv-indigo)',
  coral: 'var(--edv-coral)',
  yellow: 'var(--edv-yellow)',
  mint: 'var(--edv-mint)',
  skinWarm: 'var(--edv-skin-warm)',
  skinTan: 'var(--edv-skin-tan)',
  skinDeep: 'var(--edv-skin-deep)',
  skinRich: 'var(--edv-skin-rich)',
} as const;

export type SceneAccentRole = LoginRoleId;

export interface SceneMeta {
  accent: string;
  glow: string;
  description: string;
}

export const SCENE_META: Record<LoginRoleId, SceneMeta> = {
  SCHOOL_ADMIN: {
    accent: ROLE_ACCENTS.SCHOOL_ADMIN,
    glow: 'rgba(47, 107, 255, 0.26)',
    description:
      'Flat illustration of three school administrators beside a dashboard. The screen shows an attendance bar chart, a weekly timetable grid and a staff list, with a school-building card floating nearby.',
  },
  TEACHER: {
    accent: ROLE_ACCENTS.TEACHER,
    glow: 'rgba(34, 211, 238, 0.24)',
    description:
      'Flat illustration of a teacher pointing at a large board with an assignment rubric and a graded tick. A student holds a notebook, while a graded badge and class-list card float around them.',
  },
  STUDENT: {
    accent: ROLE_ACCENTS.STUDENT,
    glow: 'rgba(245, 158, 11, 0.24)',
    description:
      'Flat illustration of a student with a backpack working at a laptop. An eighty-two percent progress ring, a graduation-cap card, a stack of books and a glowing lightbulb float nearby.',
  },
  PARENT: {
    accent: ROLE_ACCENTS.PARENT,
    glow: 'rgba(16, 185, 129, 0.24)',
    description:
      'Flat illustration of a parent and child looking at a tablet that shows the weekly attendance register. A message-from-teacher bubble and a notification bell card float beside them.',
  },
};

export const SCENE_MOTION = {
  ease: 'cubic-bezier(0.22, 1, 0.36, 1)',
  crossfadeMs: 300,
  reducedFadeMs: 200,
  staggerMs: 80,
  gearSeconds: 20,
  leafSeconds: 3.6,
  planeSeconds: 8,
  floatSeconds: 6,
  parallax: {
    backdrop: 4,
    cards: 10,
    people: 2,
  },
} as const;
