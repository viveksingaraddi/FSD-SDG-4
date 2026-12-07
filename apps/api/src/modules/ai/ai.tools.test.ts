import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { UserRole } from '@prisma/client';
import { ForbiddenError } from '../../shared/errors/appError.js';
import { getPermissionsForRole } from '../identity/permissions.js';
import type { AiActor } from './ai.types.js';

const mockPrisma = vi.hoisted(() => ({
  courseTeacher: { findMany: vi.fn(), findFirst: vi.fn() },
  studentProfile: { findFirst: vi.fn() },
  enrollment: { findFirst: vi.fn() },
}));

vi.mock('../../shared/database/index.js', () => ({ prisma: mockPrisma }));

const mockRecordAuditEvent = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock('../audit/audit.service.js', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return { ...actual, recordAuditEvent: mockRecordAuditEvent };
});

import {
  ALL_AI_TOOLS,
  getLlmToolSchemas,
  getSuggestedPrompts,
  getToolByName,
  getToolsForActor,
  isToolAllowedForActor,
} from './tools/index.js';
import {
  assertTeacherCanAccessStudent,
  parseDateRange,
  resolveStudentTarget,
} from './tools/toolHelpers.js';

const SCHOOL_A = '10000000-0000-4000-8000-000000000001';
const STUDENT_PROFILE_A = '10000000-0000-4000-8000-000000000121';
const STUDENT_PROFILE_B = '10000000-0000-4000-8000-000000000122';
const TEACHER_PROFILE = '10000000-0000-4000-8000-000000000131';

function buildActor(role: UserRole, overrides: Partial<AiActor> = {}): AiActor {
  return {
    userId: '10000000-0000-4000-8000-000000000021',
    role,
    schoolId: role === 'SUPER_ADMIN' ? null : SCHOOL_A,
    email: 'user@greenfield.example.invalid',
    displayName: 'Test User',
    schoolName: role === 'SUPER_ADMIN' ? null : 'Greenfield Primary School',
    permissions: getPermissionsForRole(role),
    linkedChildren: [],
    ...overrides,
  };
}

const toolNames = (actor: AiActor): string[] => getToolsForActor(actor).map((tool) => tool.name);

describe('AI tool registry and role scoping', () => {
  it('exposes a stable allowlist of tools', () => {
    expect(ALL_AI_TOOLS.length).toBeGreaterThan(0);
    const names = ALL_AI_TOOLS.map((tool) => tool.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('gives SUPER_ADMIN only platform-level tools, never individual student tools', () => {
    const names = toolNames(buildActor('SUPER_ADMIN'));
    expect(names).toContain('get_platform_usage_summary');
    expect(names).toContain('get_platform_registration_summary');
    expect(names).not.toContain('get_student_progress');
    expect(names).not.toContain('get_attendance_summary');
    expect(names).not.toContain('create_assignment_draft');
  });

  it('gives SCHOOL_ADMIN institution tools but not platform tools or the action tool', () => {
    const names = toolNames(buildActor('SCHOOL_ADMIN'));
    expect(names).toContain('get_institution_overview');
    expect(names).toContain('get_attendance_summary');
    expect(names).toContain('get_audit_summary');
    expect(names).not.toContain('get_platform_usage_summary');
    expect(names).not.toContain('create_assignment_draft');
  });

  it('gives TEACHER class/student tools and the assignment-draft action', () => {
    const names = toolNames(buildActor('TEACHER', { teacherProfileId: TEACHER_PROFILE }));
    expect(names).toContain('get_class_performance');
    expect(names).toContain('get_student_progress');
    expect(names).toContain('create_assignment_draft');
    expect(names).not.toContain('get_platform_usage_summary');
    expect(names).not.toContain('get_institution_overview');
  });

  it('gives STUDENT only self-scoped tools', () => {
    const names = toolNames(buildActor('STUDENT', { studentProfileId: STUDENT_PROFILE_A }));
    expect(names).toContain('get_student_progress');
    expect(names).toContain('get_assignment_status');
    expect(names).toContain('get_learning_resources');
    expect(names).toContain('get_attendance_summary');
    expect(names).not.toContain('get_class_performance');
    expect(names).not.toContain('create_assignment_draft');
    expect(names).not.toContain('get_institution_overview');
  });

  it('gives PARENT linked-child tools only', () => {
    const names = toolNames(buildActor('PARENT'));
    expect(names).toContain('get_parent_child_summary');
    expect(names).toContain('get_student_progress');
    expect(names).not.toContain('get_class_performance');
    expect(names).not.toContain('create_assignment_draft');
  });

  it('never exposes the action tool to any role except TEACHER', () => {
    const actionTool = getToolByName('create_assignment_draft');
    expect(actionTool?.kind).toBe('action');
    for (const role of ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'STUDENT', 'PARENT'] as const) {
      expect(isToolAllowedForActor(actionTool!, buildActor(role))).toBe(false);
    }
    expect(
      isToolAllowedForActor(
        actionTool!,
        buildActor('TEACHER', { teacherProfileId: TEACHER_PROFILE }),
      ),
    ).toBe(true);
  });

  it('produces LLM tool schemas with valid JSON Schema objects', () => {
    const schemas = getLlmToolSchemas(
      getToolsForActor(buildActor('TEACHER', { teacherProfileId: TEACHER_PROFILE })),
    );
    expect(schemas.length).toBeGreaterThan(0);
    for (const schema of schemas) {
      expect(schema.name.length).toBeGreaterThan(0);
      expect(schema.parameters).toHaveProperty('type');
      expect((schema.parameters as Record<string, unknown>)['$schema']).toBeUndefined();
    }
  });

  it('returns role-based suggested prompts', () => {
    expect(getSuggestedPrompts('STUDENT').length).toBeGreaterThan(0);
    expect(getSuggestedPrompts('PARENT').length).toBeGreaterThan(0);
    expect(getSuggestedPrompts('SUPER_ADMIN').length).toBeGreaterThan(0);
  });
});

describe('AI tool argument validation', () => {
  it('rejects malformed UUID arguments for the action tool', () => {
    const tool = getToolByName('create_assignment_draft');
    expect(tool).toBeDefined();
    const result = tool!.inputSchema.safeParse({
      courseOfferingId: 'not-a-uuid',
      title: 'Fractions quiz',
      instructions: 'Complete the fractions worksheet and show all working.',
      maxPoints: 20,
      dueDate: '2026-03-01',
    });
    expect(result.success).toBe(false);
  });

  it('rejects out-of-range max points', () => {
    const tool = getToolByName('create_assignment_draft')!;
    const result = tool.inputSchema.safeParse({
      courseOfferingId: '10000000-0000-4000-8000-000000000241',
      title: 'Fractions quiz',
      instructions: 'Complete the fractions worksheet and show all working.',
      maxPoints: 5000,
      dueDate: '2026-03-01',
    });
    expect(result.success).toBe(false);
  });

  it('accepts a valid action payload', () => {
    const tool = getToolByName('create_assignment_draft')!;
    const result = tool.inputSchema.safeParse({
      courseOfferingId: '10000000-0000-4000-8000-000000000241',
      title: 'Fractions quiz',
      instructions: 'Complete the fractions worksheet and show all working.',
      maxPoints: 20,
      dueDate: '2026-03-01',
    });
    expect(result.success).toBe(true);
  });
});

describe('AI tool tenant and record-level authorization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('blocks SUPER_ADMIN from resolving individual student records', async () => {
    await expect(
      resolveStudentTarget(buildActor('SUPER_ADMIN'), { studentId: STUDENT_PROFILE_A }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('blocks a STUDENT from accessing another student', async () => {
    await expect(
      resolveStudentTarget(buildActor('STUDENT', { studentProfileId: STUDENT_PROFILE_A }), {
        studentId: STUDENT_PROFILE_B,
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(mockRecordAuditEvent).toHaveBeenCalled();
  });

  it('blocks a PARENT from accessing an unlinked child', async () => {
    await expect(
      resolveStudentTarget(
        buildActor('PARENT', {
          linkedChildren: [
            {
              id: STUDENT_PROFILE_A,
              firstName: 'Maya',
              lastName: 'Student',
              studentIdNumber: 'S1',
            },
          ],
        }),
        { childId: STUDENT_PROFILE_B },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('blocks a TEACHER from an unassigned student', async () => {
    mockPrisma.enrollment.findFirst.mockResolvedValueOnce(null);
    await expect(
      assertTeacherCanAccessStudent(
        buildActor('TEACHER', { teacherProfileId: TEACHER_PROFILE }),
        STUDENT_PROFILE_B,
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(mockRecordAuditEvent).toHaveBeenCalled();
  });

  it('allows a TEACHER to an assigned student', async () => {
    mockPrisma.enrollment.findFirst.mockResolvedValueOnce({ id: 'enrollment-1' });
    await expect(
      assertTeacherCanAccessStudent(
        buildActor('TEACHER', { teacherProfileId: TEACHER_PROFILE }),
        STUDENT_PROFILE_A,
      ),
    ).resolves.toBeUndefined();
  });

  it('rejects inverted reporting periods', () => {
    expect(() => parseDateRange('2026-03-10', '2026-03-01')).toThrow(ForbiddenError);
  });

  it('rejects oversized reporting periods', () => {
    expect(() => parseDateRange('2020-01-01', '2026-01-01')).toThrow(ForbiddenError);
  });
});

describe('AI discovery and deadline tools', () => {
  it('exposes student search to SCHOOL_ADMIN and TEACHER only', () => {
    expect(toolNames(buildActor('SCHOOL_ADMIN'))).toContain('search_authorized_students');
    expect(toolNames(buildActor('TEACHER', { teacherProfileId: TEACHER_PROFILE }))).toContain(
      'search_authorized_students',
    );
    expect(toolNames(buildActor('STUDENT', { studentProfileId: STUDENT_PROFILE_A }))).not.toContain(
      'search_authorized_students',
    );
    expect(toolNames(buildActor('PARENT'))).not.toContain('search_authorized_students');
    expect(toolNames(buildActor('SUPER_ADMIN'))).not.toContain('search_authorized_students');
  });

  it('exposes linked children to PARENT only', () => {
    expect(toolNames(buildActor('PARENT'))).toContain('get_parent_linked_children');
    for (const role of ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'STUDENT', 'TEACHER'] as const) {
      expect(toolNames(buildActor(role, { teacherProfileId: TEACHER_PROFILE }))).not.toContain(
        'get_parent_linked_children',
      );
    }
  });

  it('exposes deadlines and pending assignments to students, parents and teachers', () => {
    for (const tool of ['get_upcoming_deadlines', 'get_pending_assignments']) {
      expect(toolNames(buildActor('STUDENT', { studentProfileId: STUDENT_PROFILE_A }))).toContain(
        tool,
      );
      expect(toolNames(buildActor('PARENT'))).toContain(tool);
      expect(toolNames(buildActor('TEACHER', { teacherProfileId: TEACHER_PROFILE }))).toContain(
        tool,
      );
      expect(toolNames(buildActor('SCHOOL_ADMIN'))).not.toContain(tool);
      expect(toolNames(buildActor('SUPER_ADMIN'))).not.toContain(tool);
    }
  });

  it('validates student search arguments', () => {
    const tool = getToolByName('search_authorized_students')!;
    expect(tool.inputSchema.safeParse({ classId: 'not-a-uuid' }).success).toBe(false);
    expect(tool.inputSchema.safeParse({ limit: 100 }).success).toBe(false);
    expect(tool.inputSchema.safeParse({ query: 'Maya', limit: 10 }).success).toBe(true);
  });

  it('validates deadline arguments', () => {
    const tool = getToolByName('get_upcoming_deadlines')!;
    expect(tool.inputSchema.safeParse({ days: 0 }).success).toBe(false);
    expect(tool.inputSchema.safeParse({ days: 365 }).success).toBe(false);
    expect(tool.inputSchema.safeParse({ days: 14 }).success).toBe(true);
  });

  it('returns an explicit no-data result when a guardian has no linked children', async () => {
    const tool = getToolByName('get_parent_linked_children')!;
    const result = await tool.execute(
      buildActor('PARENT'),
      {},
      {
        actor: buildActor('PARENT'),
        ipAddress: null,
        conversationId: 'conversation-1',
      },
    );
    expect(result.data).toMatchObject({ available: false });
    expect(result.sources).toHaveLength(1);
    expect(result.tables).toBeUndefined();
  });
});

describe('AI page-aware suggestions', () => {
  it('returns page-specific prompts before role defaults', () => {
    const prompts = getSuggestedPrompts('TEACHER', '/teacher/assignments');
    expect(prompts[0]?.id).toBe('page-teacher-pending');
    expect(prompts.length).toBeLessThanOrEqual(6);
  });

  it('matches the most specific path prefix', () => {
    const prompts = getSuggestedPrompts('SCHOOL_ADMIN', '/admin/students');
    expect(prompts[0]?.id).toBe('page-admin-find-student');
  });

  it('falls back to role defaults for unknown paths', () => {
    const defaults = getSuggestedPrompts('STUDENT');
    const unknown = getSuggestedPrompts('STUDENT', '/some/unknown/page');
    expect(unknown.map((prompt) => prompt.id)).toEqual(defaults.map((prompt) => prompt.id));
  });

  it('never returns another role’s page prompts', () => {
    const prompts = getSuggestedPrompts('STUDENT', '/admin/students');
    expect(prompts.map((prompt) => prompt.id)).not.toContain('page-admin-find-student');
  });
});
