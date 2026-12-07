import { z } from '@fsd-sdg4/validation';
import { prisma } from '../../../shared/database/index.js';
import { BadRequestError, ForbiddenError } from '../../../shared/errors/appError.js';
import { requireSchoolId } from '../ai.context.js';
import type { AiActor, AiActionPreview, AiToolContext } from '../ai.types.js';
import { createTeacherAssignment } from '../../teacher/teacher.service.js';
import { assertTeacherOffering } from './toolHelpers.js';

const createAssignmentDraftSchema = z.object({
  courseOfferingId: z.string().uuid(),
  title: z.string().trim().min(3).max(200),
  instructions: z.string().trim().min(10).max(5000),
  maxPoints: z.coerce.number().min(1).max(1000),
  dueDate: z.string().trim().min(10).max(40),
});

function parseDueDate(value: string): Date {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new BadRequestError('The due date is not a valid date.');
  }
  return date;
}

/**
 * Creates a DRAFT assignment only after explicit human confirmation.
 * Never publishes, never changes grades, and never accepts a status override.
 */
export const createAssignmentDraftTool = {
  kind: 'action' as const,
  name: 'create_assignment_draft',
  description:
    "Prepare a DRAFT assignment for one of the teacher's assigned course offerings. This is a consequential write: it creates a pending proposal and requires explicit teacher confirmation before any record is written. It never publishes the assignment.",
  roles: ['TEACHER'] as const,
  permissions: ['assignments.create'] as const,
  inputSchema: createAssignmentDraftSchema,
  async prepare(
    actor: AiActor,
    rawInput: unknown,
    _context: AiToolContext,
  ): Promise<AiActionPreview> {
    const input = this.inputSchema.parse(rawInput);
    const schoolId = requireSchoolId(actor);
    await assertTeacherOffering(actor, input.courseOfferingId);

    const offering = await prisma.courseOffering.findFirst({
      where: { id: input.courseOfferingId, schoolId },
      select: {
        subject: { select: { name: true } },
        section: {
          select: {
            name: true,
            class: { select: { name: true } },
            enrollments: { where: { status: 'ACTIVE' }, select: { id: true } },
          },
        },
      },
    });
    if (offering === null) {
      throw new ForbiddenError('Course offering not found within your authorised scope.');
    }

    const dueDate = parseDueDate(input.dueDate);
    return {
      title: 'Create draft assignment',
      summary: `A new DRAFT assignment will be created for ${offering.section.class.name} - ${offering.section.name} (${offering.subject.name}). It will not be visible to students until you publish it separately.`,
      changes: [
        { label: 'Class', value: `${offering.section.class.name} - ${offering.section.name}` },
        { label: 'Subject', value: offering.subject.name },
        { label: 'Title', value: input.title },
        { label: 'Maximum points', value: String(input.maxPoints) },
        { label: 'Due date', value: dueDate.toISOString().slice(0, 10) },
        { label: 'Enrolled students', value: String(offering.section.enrollments.length) },
        { label: 'Status', value: 'DRAFT (not published)' },
      ],
    };
  },
  async execute(actor: AiActor, rawInput: unknown, context: AiToolContext) {
    const input = this.inputSchema.parse(rawInput);
    const schoolId = requireSchoolId(actor);
    await assertTeacherOffering(actor, input.courseOfferingId);
    const dueDate = parseDueDate(input.dueDate);

    const assignment = await createTeacherAssignment(
      actor.userId,
      schoolId,
      {
        courseOfferingId: input.courseOfferingId,
        title: input.title,
        instructions: input.instructions,
        maxPoints: input.maxPoints,
        dueDate: dueDate.toISOString(),
        status: 'DRAFT',
      },
      actor.userId,
      context.ipAddress,
    );

    return {
      summary: `Draft assignment "${assignment.title}" created for ${assignment.className} - ${assignment.sectionName} (${assignment.subjectName}). It remains a draft and is not visible to students.`,
      data: {
        assignmentId: assignment.id,
        title: assignment.title,
        status: assignment.status,
        dueDate: assignment.dueDate,
      },
    };
  },
};
