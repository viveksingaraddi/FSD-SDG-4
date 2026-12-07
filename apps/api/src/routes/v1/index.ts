import { Router, type Router as ExpressRouter } from 'express';
import { API_ROUTES } from '@fsd-sdg4/contracts';
import { buildOpenApiSpec } from '../../docs/openapi.js';
import { createAiRouter } from '../../modules/ai/ai.routes.js';
import { createAuthRouter } from '../../modules/auth/auth.routes.js';
import { createParentRouter } from '../../modules/parent/parent.routes.js';
import { createBulkImportRouter } from '../../modules/bulk-import/bulkImport.routes.js';
import { createInstitutionRegistrationRouter } from '../../modules/institution-registration/registration.routes.js';
import { createSchoolAdminRouter } from '../../modules/school-admin/schoolAdmin.routes.js';
import { createSuperAdminRouter } from '../../modules/super-admin/superAdmin.routes.js';
import { createStudentRouter } from '../../modules/student/student.routes.js';
import { createTeacherRouter } from '../../modules/teacher/teacher.routes.js';
import { sendSuccess } from '../../shared/http/response.js';

export interface CreateV1RouterOptions {
  enableRateLimit?: boolean;
}

export function createV1Router(options: CreateV1RouterOptions = {}): ExpressRouter {
  const router: ExpressRouter = Router();

  router.get('/api/v1/ping', (_req, res) => {
    sendSuccess(res, { message: 'pong', version: 'v1' });
  });

  router.get(API_ROUTES.OPENAPI, (_req, res) => {
    res.status(200).json(buildOpenApiSpec());
  });

  router.use(createAuthRouter({ enableRateLimit: options.enableRateLimit ?? true }));
  router.use(
    createInstitutionRegistrationRouter({ enableRateLimit: options.enableRateLimit ?? true }),
  );
  router.use(createSuperAdminRouter());
  router.use(createSchoolAdminRouter());
  router.use(createParentRouter());
  router.use(createBulkImportRouter());
  router.use(createTeacherRouter());
  router.use(createStudentRouter());
  router.use(createAiRouter());

  return router;
}

export const v1Router: ExpressRouter = createV1Router();
