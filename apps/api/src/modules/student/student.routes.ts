import { Router, type Router as ExpressRouter } from 'express';
import { API_ROUTES } from '@fsd-sdg4/contracts';
import {
  studentAssignmentParamsSchema,
  studentCourseParamsSchema,
  studentIssueReportSchema,
  studentTeacherMessageSchema,
  submitStudentAssignmentSchema,
  updateStudentProfilePatchSchema,
} from '@fsd-sdg4/validation';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission, requireRole } from '../../middleware/authorize.js';
import { requireCsrfHeader } from '../../middleware/csrf.js';
import { sendSuccess } from '../../shared/http/response.js';
import { validateRequest } from '../../shared/validation/validateRequest.js';
import { PERMISSIONS } from '../identity/permissions.js';
import { resolveTenantSchoolId } from '../identity/tenantAuthorization.js';
import {
  getStudentAnnouncements,
  getStudentAssessments,
  getStudentAssignmentById,
  getStudentAssignments,
  getStudentAttendance,
  getStudentCourseById,
  getStudentCourses,
  getStudentDashboardData,
  getStudentProfile,
  getStudentProgress,
  getStudentResources,
  getStudentSupportData,
  getStudentTimetable,
  submitStudentAssignment,
  submitStudentIssueReport,
  submitStudentTeacherMessage,
  updateStudentProfile,
} from './student.service.js';

export function createStudentRouter(): ExpressRouter {
  const router: ExpressRouter = Router();

  router.get(
    API_ROUTES.STUDENT.DASHBOARD,
    authenticate,
    requireRole(['STUDENT']),
    requirePermission(PERMISSIONS.STUDENT_PROFILE_READ_SELF),
    async (req, res) => {
      const schoolId = await resolveTenantSchoolId(req);
      const data = await getStudentDashboardData(req.auth!.userId, schoolId);
      sendSuccess(res, data);
    },
  );

  router.get(
    API_ROUTES.STUDENT.PROFILE,
    authenticate,
    requireRole(['STUDENT']),
    requirePermission(PERMISSIONS.STUDENT_PROFILE_READ_SELF),
    async (req, res) => {
      const schoolId = await resolveTenantSchoolId(req);
      const profile = await getStudentProfile(req.auth!.userId, schoolId);
      sendSuccess(res, profile);
    },
  );

  router.patch(
    API_ROUTES.STUDENT.PROFILE,
    authenticate,
    requireCsrfHeader,
    requireRole(['STUDENT']),
    requirePermission(PERMISSIONS.STUDENT_PROFILE_READ_SELF),
    validateRequest({ body: updateStudentProfilePatchSchema }),
    async (req, res) => {
      const schoolId = await resolveTenantSchoolId(req);
      const body = req.validated!.body as { studyFocus?: string; bio?: string };
      const updated = await updateStudentProfile(
        req.auth!.userId,
        schoolId,
        body,
        req.ip ?? null,
      );
      sendSuccess(res, updated);
    },
  );

  router.get(
    API_ROUTES.STUDENT.COURSES,
    authenticate,
    requireRole(['STUDENT']),
    requirePermission(PERMISSIONS.SCHOOL_CLASSES_READ),
    async (req, res) => {
      const schoolId = await resolveTenantSchoolId(req);
      const courses = await getStudentCourses(req.auth!.userId, schoolId);
      sendSuccess(res, courses);
    },
  );

  router.get(
    API_ROUTES.STUDENT.COURSE_DETAIL,
    authenticate,
    requireRole(['STUDENT']),
    requirePermission(PERMISSIONS.SCHOOL_CLASSES_READ),
    validateRequest({ params: studentCourseParamsSchema }),
    async (req, res) => {
      const schoolId = await resolveTenantSchoolId(req);
      const { courseId } = req.validated!.params as { courseId: string };
      const course = await getStudentCourseById(req.auth!.userId, schoolId, courseId);
      sendSuccess(res, course);
    },
  );

  router.get(
    API_ROUTES.STUDENT.ASSIGNMENTS,
    authenticate,
    requireRole(['STUDENT']),
    requirePermission(PERMISSIONS.ASSIGNMENTS_READ),
    async (req, res) => {
      const schoolId = await resolveTenantSchoolId(req);
      const assignments = await getStudentAssignments(req.auth!.userId, schoolId);
      sendSuccess(res, assignments);
    },
  );

  router.get(
    API_ROUTES.STUDENT.ASSIGNMENT_DETAIL,
    authenticate,
    requireRole(['STUDENT']),
    requirePermission(PERMISSIONS.ASSIGNMENTS_READ),
    validateRequest({ params: studentAssignmentParamsSchema }),
    async (req, res) => {
      const schoolId = await resolveTenantSchoolId(req);
      const { assignmentId } = req.validated!.params as { assignmentId: string };
      const assignment = await getStudentAssignmentById(req.auth!.userId, schoolId, assignmentId);
      sendSuccess(res, assignment);
    },
  );

  router.post(
    API_ROUTES.STUDENT.ASSIGNMENT_SUBMIT,
    authenticate,
    requireCsrfHeader,
    requireRole(['STUDENT']),
    requirePermission(PERMISSIONS.STUDENT_ASSIGNMENTS_SUBMIT_SELF),
    validateRequest({
      params: studentAssignmentParamsSchema,
      body: submitStudentAssignmentSchema,
    }),
    async (req, res) => {
      const schoolId = await resolveTenantSchoolId(req);
      const { assignmentId } = req.validated!.params as { assignmentId: string };
      const body = req.validated!.body as {
        responseText: string;
        fileName?: string;
        fileSizeLabel?: string;
      };
      const updated = await submitStudentAssignment(
        req.auth!.userId,
        schoolId,
        assignmentId,
        body,
        req.ip ?? null,
      );
      sendSuccess(res, updated);
    },
  );

  router.get(
    API_ROUTES.STUDENT.ASSESSMENTS,
    authenticate,
    requireRole(['STUDENT']),
    requirePermission(PERMISSIONS.ASSESSMENTS_READ),
    async (req, res) => {
      const schoolId = await resolveTenantSchoolId(req);
      const assessments = await getStudentAssessments(req.auth!.userId, schoolId);
      sendSuccess(res, assessments);
    },
  );

  router.get(
    API_ROUTES.STUDENT.RESOURCES,
    authenticate,
    requireRole(['STUDENT']),
    requirePermission(PERMISSIONS.RESOURCES_READ),
    async (req, res) => {
      const schoolId = await resolveTenantSchoolId(req);
      const resources = await getStudentResources(req.auth!.userId, schoolId);
      sendSuccess(res, resources);
    },
  );

  router.get(
    API_ROUTES.STUDENT.ATTENDANCE,
    authenticate,
    requireRole(['STUDENT']),
    requirePermission(PERMISSIONS.STUDENT_PROFILE_READ_SELF),
    async (req, res) => {
      const schoolId = await resolveTenantSchoolId(req);
      const attendance = await getStudentAttendance(req.auth!.userId, schoolId);
      sendSuccess(res, attendance);
    },
  );

  router.get(
    API_ROUTES.STUDENT.PROGRESS,
    authenticate,
    requireRole(['STUDENT']),
    requirePermission(PERMISSIONS.PROGRESS_READ),
    async (req, res) => {
      const schoolId = await resolveTenantSchoolId(req);
      const progress = await getStudentProgress(req.auth!.userId, schoolId);
      sendSuccess(res, progress);
    },
  );

  router.get(
    API_ROUTES.STUDENT.ANNOUNCEMENTS,
    authenticate,
    requireRole(['STUDENT']),
    requirePermission(PERMISSIONS.RESOURCES_READ),
    async (req, res) => {
      const schoolId = await resolveTenantSchoolId(req);
      const announcements = await getStudentAnnouncements(req.auth!.userId, schoolId);
      sendSuccess(res, announcements);
    },
  );

  router.get(
    API_ROUTES.STUDENT.TIMETABLE,
    authenticate,
    requireRole(['STUDENT']),
    requirePermission(PERMISSIONS.SCHOOL_CLASSES_READ),
    async (req, res) => {
      const schoolId = await resolveTenantSchoolId(req);
      const timetable = await getStudentTimetable(req.auth!.userId, schoolId);
      sendSuccess(res, timetable);
    },
  );

  router.get(
    API_ROUTES.STUDENT.SUPPORT,
    authenticate,
    requireRole(['STUDENT']),
    requirePermission(PERMISSIONS.STUDENT_PROFILE_READ_SELF),
    async (req, res) => {
      const schoolId = await resolveTenantSchoolId(req);
      const support = await getStudentSupportData(req.auth!.userId, schoolId);
      sendSuccess(res, support);
    },
  );

  router.post(
    API_ROUTES.STUDENT.SUPPORT_MESSAGES,
    authenticate,
    requireCsrfHeader,
    requireRole(['STUDENT']),
    requirePermission(PERMISSIONS.STUDENT_PROFILE_READ_SELF),
    validateRequest({ body: studentTeacherMessageSchema }),
    async (req, res) => {
      const schoolId = await resolveTenantSchoolId(req);
      const body = req.validated!.body as {
        teacherId: string;
        subject: string;
        message: string;
      };
      const ticket = await submitStudentTeacherMessage(
        req.auth!.userId,
        schoolId,
        body,
        req.ip ?? null,
      );
      sendSuccess(res, ticket, 201);
    },
  );

  router.post(
    API_ROUTES.STUDENT.SUPPORT_ISSUES,
    authenticate,
    requireCsrfHeader,
    requireRole(['STUDENT']),
    requirePermission(PERMISSIONS.STUDENT_PROFILE_READ_SELF),
    validateRequest({ body: studentIssueReportSchema }),
    async (req, res) => {
      const schoolId = await resolveTenantSchoolId(req);
      const body = req.validated!.body as {
        category: string;
        summary: string;
        details: string;
      };
      const ticket = await submitStudentIssueReport(
        req.auth!.userId,
        schoolId,
        body,
        req.ip ?? null,
      );
      sendSuccess(res, ticket, 201);
    },
  );

  return router;
}
