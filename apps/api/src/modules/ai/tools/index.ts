import type { UserRole } from '@prisma/client';
import { z } from '@fsd-sdg4/validation';
import type { AiSuggestedPromptDto } from '@fsd-sdg4/contracts';
import { hasPermission } from '../../identity/permissions.js';
import type { AiActor, AiToolDefinition, LlmToolSchema } from '../ai.types.js';
import {
  getAssignmentStatusTool,
  getAttendanceSummaryTool,
  getClassPerformanceTool,
  getParentChildSummaryTool,
  getStudentProgressTool,
} from './analytics.tools.js';
import {
  getAuditSummaryTool,
  getInstitutionOverviewTool,
  getLearningResourcesTool,
  getPendingInvitationsTool,
  getPlatformRegistrationSummaryTool,
  getPlatformUsageSummaryTool,
  getSchoolActivitySummaryTool,
} from './platform.tools.js';
import { createAssignmentDraftTool } from './action.tools.js';
import {
  getParentLinkedChildrenTool,
  getPendingAssignmentsTool,
  getUpcomingDeadlinesTool,
  searchAuthorizedStudentsTool,
} from './discovery.tools.js';

/**
 * The complete allowlist. A tool is usable only when BOTH the role and at
 * least one required permission match; authorization is re-checked on every
 * invocation and again at action-confirmation time.
 */
export const ALL_AI_TOOLS: readonly AiToolDefinition[] = [
  getAttendanceSummaryTool,
  getClassPerformanceTool,
  getStudentProgressTool,
  getAssignmentStatusTool,
  getParentChildSummaryTool,
  getPendingInvitationsTool,
  getPlatformRegistrationSummaryTool,
  getPlatformUsageSummaryTool,
  getAuditSummaryTool,
  getInstitutionOverviewTool,
  getSchoolActivitySummaryTool,
  getLearningResourcesTool,
  createAssignmentDraftTool,
  searchAuthorizedStudentsTool,
  getParentLinkedChildrenTool,
  getUpcomingDeadlinesTool,
  getPendingAssignmentsTool,
];

export function getToolsForActor(actor: AiActor): AiToolDefinition[] {
  return ALL_AI_TOOLS.filter(
    (tool) =>
      tool.roles.includes(actor.role) &&
      tool.permissions.some((permission) => hasPermission(actor.role, permission)),
  );
}

export function getToolByName(name: string): AiToolDefinition | undefined {
  return ALL_AI_TOOLS.find((tool) => tool.name === name);
}

export function isToolAllowedForActor(tool: AiToolDefinition, actor: AiActor): boolean {
  return (
    tool.roles.includes(actor.role) &&
    tool.permissions.some((permission) => hasPermission(actor.role, permission))
  );
}

export function getLlmToolSchemas(tools: readonly AiToolDefinition[]): LlmToolSchema[] {
  return tools.map((tool) => {
    const jsonSchema = z.toJSONSchema(tool.inputSchema) as Record<string, unknown>;
    const { $schema: _schema, ...parameters } = jsonSchema;
    return {
      name: tool.name,
      description: tool.description,
      parameters,
    };
  });
}

export const AI_SUGGESTED_PROMPTS: Record<UserRole, readonly AiSuggestedPromptDto[]> = {
  SUPER_ADMIN: [
    {
      id: 'sa-registrations',
      label: 'Registration pipeline',
      prompt: 'Summarise institution registrations and highlight anything awaiting review.',
    },
    {
      id: 'sa-usage',
      label: 'Platform usage',
      prompt: 'Show platform adoption and usage trends across institutions.',
    },
    {
      id: 'sa-audit',
      label: 'Audit activity',
      prompt: 'Summarise platform audit activity over the last 30 days.',
    },
    {
      id: 'sa-invitations',
      label: 'Pending invitations',
      prompt: 'List pending and expired invitations by role.',
    },
  ],
  SCHOOL_ADMIN: [
    {
      id: 'admin-attendance',
      label: 'Attendance overview',
      prompt:
        'Summarise attendance across the school for the last 30 days and flag low-attendance classes.',
    },
    {
      id: 'admin-overview',
      label: 'Institution overview',
      prompt: 'Give me an operational overview of the institution.',
    },
    {
      id: 'admin-completion',
      label: 'Assignment completion',
      prompt: 'Summarise assignment completion and overdue work across classes.',
    },
    {
      id: 'admin-activity',
      label: 'Recent activity',
      prompt: 'What academic activity and audit events were recorded this month?',
    },
  ],
  TEACHER: [
    {
      id: 'teacher-performance',
      label: 'Class performance',
      prompt: 'Summarise performance across my classes and highlight areas that need attention.',
    },
    {
      id: 'teacher-support',
      label: 'Students needing support',
      prompt:
        'Based on attendance and assessment data, which students in my classes may benefit from additional academic support? Explain the evidence and keep recommendations for my review.',
    },
    {
      id: 'teacher-lesson',
      label: 'Draft a lesson plan',
      prompt:
        'Draft a 45-minute lesson plan on a topic I teach. Ask me for the class and topic if needed.',
    },
    {
      id: 'teacher-quiz',
      label: 'Generate a quiz',
      prompt: 'Create a short quiz with an answer key for one of my subjects.',
    },
    {
      id: 'teacher-assignment',
      label: 'Draft an assignment',
      prompt: 'Help me draft an assignment for one of my classes.',
    },
  ],
  STUDENT: [
    {
      id: 'student-explain',
      label: 'Explain a concept',
      prompt:
        'Explain a concept I am studying, using a simple example and a short practice question.',
    },
    {
      id: 'student-deadlines',
      label: 'My deadlines',
      prompt: 'Summarise my pending assignments and upcoming deadlines.',
    },
    {
      id: 'student-progress',
      label: 'My progress',
      prompt: 'Summarise my attendance, assignment completion, and assessment performance.',
    },
    {
      id: 'student-study-plan',
      label: 'Build a study plan',
      prompt: 'Build a realistic study plan for this week based on my subjects and deadlines.',
    },
    {
      id: 'student-resources',
      label: 'Learning resources',
      prompt: 'Recommend learning resources for my current subjects.',
    },
  ],
  PARENT: [
    {
      id: 'parent-progress',
      label: "Child's progress",
      prompt: "Summarise my child's academic progress and attendance.",
    },
    {
      id: 'parent-assignments',
      label: 'Pending assignments',
      prompt: 'Show my child’s pending assignments and upcoming assessments.',
    },
    {
      id: 'parent-feedback',
      label: 'Teacher feedback',
      prompt: 'Explain the most recent teacher feedback for my child.',
    },
    {
      id: 'parent-support',
      label: 'Support at home',
      prompt:
        'Suggest constructive ways I can support learning at home, based on my child’s records.',
    },
  ],
};

interface PageSuggestionGroup {
  prefix: string;
  prompts: Partial<Record<UserRole, readonly AiSuggestedPromptDto[]>>;
}

/**
 * Page-aware prompt suggestions. The assistant receives the current route and
 * surfaces the most relevant questions first, followed by the role defaults.
 * Matching uses the longest path prefix, so specific pages win over dashboards.
 */
const AI_PAGE_SUGGESTIONS: readonly PageSuggestionGroup[] = [
  // ── Super Admin ──────────────────────────────────────────────────────────
  {
    prefix: '/super-admin/institution-requests',
    prompts: {
      SUPER_ADMIN: [
        {
          id: 'page-sa-reg-queue',
          label: 'Review queue',
          prompt:
            'Summarise institution registration requests awaiting review and flag any incomplete applications.',
        },
        {
          id: 'page-sa-reg-verify',
          label: 'Verification status',
          prompt:
            'Show pending email verifications and registration review status counts across institutions.',
        },
      ],
    },
  },
  {
    prefix: '/super-admin/schools',
    prompts: {
      SUPER_ADMIN: [
        {
          id: 'page-sa-school-activity',
          label: 'Institution activity',
          prompt:
            'Generate an activity summary for institutions, highlighting low-engagement schools.',
        },
        {
          id: 'page-sa-school-health',
          label: 'Platform issues',
          prompt: 'Identify platform-level issues or anomalies from recent institution activity.',
        },
      ],
    },
  },
  {
    prefix: '/super-admin/governance',
    prompts: {
      SUPER_ADMIN: [
        {
          id: 'page-sa-governance',
          label: 'Governance questions',
          prompt:
            'Explain the platform governance rules for institution approval and data retention.',
        },
        {
          id: 'page-sa-governance-audit',
          label: 'Audit activity',
          prompt: 'Summarise platform audit activity over the last 30 days.',
        },
      ],
    },
  },
  {
    prefix: '/super-admin',
    prompts: {
      SUPER_ADMIN: [
        {
          id: 'page-sa-overview',
          label: 'Platform overview',
          prompt: 'Give me a platform-wide overview of schools, users, and registration trends.',
        },
        {
          id: 'page-sa-issues',
          label: 'Platform issues',
          prompt: 'What platform-level issues should I be aware of right now?',
        },
      ],
    },
  },

  // ── School Admin ─────────────────────────────────────────────────────────
  {
    prefix: '/admin/students',
    prompts: {
      SCHOOL_ADMIN: [
        {
          id: 'page-admin-find-student',
          label: 'Find a student',
          prompt: 'Help me find a student by name or student ID within my institution.',
        },
        {
          id: 'page-admin-student-attendance',
          label: 'Attendance concerns',
          prompt: 'Which students have low attendance and may need follow-up?',
        },
      ],
    },
  },
  {
    prefix: '/admin/staff',
    prompts: {
      SCHOOL_ADMIN: [
        {
          id: 'page-admin-find-teacher',
          label: 'Find a teacher',
          prompt: 'Help me find a teacher or staff member within my institution.',
        },
        {
          id: 'page-admin-invitations',
          label: 'Invitation status',
          prompt: 'Summarise pending and expired staff invitations by role.',
        },
      ],
    },
  },
  {
    prefix: '/admin/invitations',
    prompts: {
      SCHOOL_ADMIN: [
        {
          id: 'page-admin-invite-flow',
          label: 'Invitation workflow',
          prompt: 'Explain the invitation workflow and summarise pending invitations.',
        },
        {
          id: 'page-admin-invite-issues',
          label: 'Expired invitations',
          prompt: 'Which invitations have expired and need to be reissued?',
        },
      ],
    },
  },
  {
    prefix: '/admin/bulk-import',
    prompts: {
      SCHOOL_ADMIN: [
        {
          id: 'page-admin-import-help',
          label: 'CSV import help',
          prompt: 'Guide me through preparing a valid CSV for a bulk student or staff import.',
        },
        {
          id: 'page-admin-import-validate',
          label: 'Validate rows',
          prompt:
            'What validation rules apply to bulk import rows, and how should I fix common errors?',
        },
      ],
    },
  },
  {
    prefix: '/admin/academic',
    prompts: {
      SCHOOL_ADMIN: [
        {
          id: 'page-admin-academic-setup',
          label: 'Academic setup',
          prompt:
            'Explain how classes, sections, and course offerings are structured in my institution.',
        },
        {
          id: 'page-admin-performance',
          label: 'Academic performance',
          prompt: 'Summarise academic performance across classes and subjects.',
        },
      ],
    },
  },
  {
    prefix: '/admin',
    prompts: {
      SCHOOL_ADMIN: [
        {
          id: 'page-admin-overview',
          label: 'Institution overview',
          prompt: 'Give me an operational overview of my institution.',
        },
        {
          id: 'page-admin-attendance',
          label: 'Attendance summary',
          prompt: 'Summarise attendance across the school for the last 30 days.',
        },
      ],
    },
  },

  // ── Teacher ──────────────────────────────────────────────────────────────
  {
    prefix: '/teacher/attendance',
    prompts: {
      TEACHER: [
        {
          id: 'page-teacher-attendance',
          label: 'Class attendance',
          prompt: 'Summarise attendance for my classes this month and flag students below 75%.',
        },
        {
          id: 'page-teacher-attendance-trend',
          label: 'Attendance trends',
          prompt: 'Compare attendance across my classes and highlight any downward trends.',
        },
      ],
    },
  },
  {
    prefix: '/teacher/assignments',
    prompts: {
      TEACHER: [
        {
          id: 'page-teacher-pending',
          label: 'Pending submissions',
          prompt: 'Show pending and overdue submissions for my assignments.',
        },
        {
          id: 'page-teacher-feedback',
          label: 'Feedback help',
          prompt: 'Help me prepare constructive feedback for ungraded submissions.',
        },
      ],
    },
  },
  {
    prefix: '/teacher/students',
    prompts: {
      TEACHER: [
        {
          id: 'page-teacher-support',
          label: 'Students needing support',
          prompt:
            'Which students in my classes may need additional academic support? Explain the evidence and keep recommendations for my review.',
        },
        {
          id: 'page-teacher-find-student',
          label: 'Find a student',
          prompt: 'Help me find a student enrolled in one of my classes.',
        },
      ],
    },
  },
  {
    prefix: '/teacher/grades',
    prompts: {
      TEACHER: [
        {
          id: 'page-teacher-performance',
          label: 'Class performance',
          prompt: 'Summarise assessment performance across my classes and highlight weak topics.',
        },
        {
          id: 'page-teacher-assessments',
          label: 'Prepare an assessment',
          prompt:
            'Help me prepare an assessment plan with learning objectives and a marking guide.',
        },
      ],
    },
  },
  {
    prefix: '/teacher',
    prompts: {
      TEACHER: [
        {
          id: 'page-teacher-overview',
          label: 'My classes today',
          prompt: 'Summarise attendance and progress across my classes.',
        },
        {
          id: 'page-teacher-deadlines',
          label: 'Upcoming deadlines',
          prompt: 'Show upcoming assignment deadlines for my classes.',
        },
      ],
    },
  },

  // ── Student ──────────────────────────────────────────────────────────────
  {
    prefix: '/student/assignments',
    prompts: {
      STUDENT: [
        {
          id: 'page-student-assignments',
          label: 'Explain my assignments',
          prompt: 'Explain my pending assignments and what I need to submit next.',
        },
        {
          id: 'page-student-deadlines',
          label: 'Upcoming deadlines',
          prompt: 'List my upcoming assignment and assessment deadlines.',
        },
      ],
    },
  },
  {
    prefix: '/student/assessments',
    prompts: {
      STUDENT: [
        {
          id: 'page-student-feedback',
          label: 'Understand feedback',
          prompt: 'Help me understand my recent assessment feedback and how to improve.',
        },
        {
          id: 'page-student-results',
          label: 'My results',
          prompt: 'Summarise my assessment results by subject.',
        },
      ],
    },
  },
  {
    prefix: '/student/attendance',
    prompts: {
      STUDENT: [
        {
          id: 'page-student-attendance',
          label: 'My attendance',
          prompt: 'Summarise my attendance and explain any absences.',
        },
      ],
    },
  },
  {
    prefix: '/student/progress',
    prompts: {
      STUDENT: [
        {
          id: 'page-student-progress',
          label: 'My progress',
          prompt: 'Summarise my academic progress across subjects and suggest what to focus on.',
        },
        {
          id: 'page-student-study-plan',
          label: 'Study plan',
          prompt: 'Build a realistic study plan for this week based on my deadlines.',
        },
      ],
    },
  },
  {
    prefix: '/student',
    prompts: {
      STUDENT: [
        {
          id: 'page-student-overview',
          label: 'My progress',
          prompt: 'Summarise my attendance, assignment completion, and assessment performance.',
        },
        {
          id: 'page-student-deadlines',
          label: 'Upcoming deadlines',
          prompt: 'What are my upcoming deadlines this week?',
        },
      ],
    },
  },

  // ── Parent ───────────────────────────────────────────────────────────────
  {
    prefix: '/parent/attendance',
    prompts: {
      PARENT: [
        {
          id: 'page-parent-attendance',
          label: "Child's attendance",
          prompt: "Summarise my child's attendance and explain any absences.",
        },
      ],
    },
  },
  {
    prefix: '/parent/assignments',
    prompts: {
      PARENT: [
        {
          id: 'page-parent-assignments',
          label: 'Pending assignments',
          prompt: "Show my child's pending assignments and upcoming assessments.",
        },
        {
          id: 'page-parent-deadlines',
          label: 'Upcoming deadlines',
          prompt: "List my child's upcoming deadlines.",
        },
      ],
    },
  },
  {
    prefix: '/parent/progress',
    prompts: {
      PARENT: [
        {
          id: 'page-parent-progress',
          label: "Child's progress",
          prompt: "Summarise my child's academic progress and attendance.",
        },
        {
          id: 'page-parent-feedback',
          label: 'Teacher feedback',
          prompt: 'Explain the most recent teacher feedback for my child.',
        },
      ],
    },
  },
  {
    prefix: '/parent',
    prompts: {
      PARENT: [
        {
          id: 'page-parent-overview',
          label: "Child's progress",
          prompt: "Summarise my child's academic progress and attendance.",
        },
        {
          id: 'page-parent-support',
          label: 'Support at home',
          prompt:
            'Suggest constructive ways I can support learning at home, based on my child’s records.',
        },
      ],
    },
  },
];

export function getSuggestedPrompts(
  role: UserRole,
  path?: string,
): readonly AiSuggestedPromptDto[] {
  const base = AI_SUGGESTED_PROMPTS[role] ?? [];
  if (path === undefined || path.length === 0) return base;

  const match = [...AI_PAGE_SUGGESTIONS]
    .sort((a, b) => b.prefix.length - a.prefix.length)
    .find((group) => path === group.prefix || path.startsWith(`${group.prefix}/`));
  const pagePrompts = match?.prompts[role];
  if (pagePrompts === undefined || pagePrompts.length === 0) return base;

  const pageIds = new Set(pagePrompts.map((prompt) => prompt.id));
  return [...pagePrompts, ...base.filter((prompt) => !pageIds.has(prompt.id))].slice(0, 6);
}
