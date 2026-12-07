import { Router, type Request, type Router as ExpressRouter } from 'express';
import multer from 'multer';
import { API_ROUTES } from '@fsd-sdg4/contracts';
import type {
  ApproveInstitutionApplicationInput,
  InstitutionApplicationFilterQuery,
  RejectInstitutionApplicationInput,
  RequestInstitutionInformationInput,
  SubmitInstitutionApplicationInput,
  UpdateInstitutionApplicationInput,
} from '@fsd-sdg4/validation';
import {
  approveInstitutionApplicationSchema,
  createInstitutionApplicationSchema,
  idParamSchema,
  institutionApplicationFilterQuerySchema,
  institutionApplicationReferenceParamSchema,
  institutionDocumentTypeSchema,
  rejectInstitutionApplicationSchema,
  requestInstitutionInformationSchema,
  resendInstitutionVerificationSchema,
  submitInstitutionApplicationSchema,
  updateInstitutionApplicationSchema,
  verifyInstitutionEmailSchema,
  z,
} from '@fsd-sdg4/validation';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission, requireRole } from '../../middleware/authorize.js';
import { requireCsrfHeader } from '../../middleware/csrf.js';
import { BadRequestError } from '../../shared/errors/appError.js';
import { buildPaginationMeta, sendSuccess } from '../../shared/http/response.js';
import {
  createApiRateLimiter,
  createSensitiveRateLimiter,
} from '../../shared/security/rateLimiter.js';
import { validateRequest } from '../../shared/validation/validateRequest.js';
import { PERMISSIONS } from '../identity/permissions.js';
import { MAX_DOCUMENT_BYTES, isAllowedDocument } from './documentStorage.js';
import {
  approveApplication,
  createApplication,
  deleteApplicationDocument,
  getApplicationByAccess,
  getApplicationDocumentForDownload,
  getApplicationForReview,
  getPublicApplicationStatus,
  listApplicationsForReview,
  rejectApplication,
  requestAdditionalInformation,
  resendVerificationEmail,
  startReview,
  submitApplication,
  updateApplication,
  uploadApplicationDocument,
  verifyEmail,
} from './registration.service.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_DOCUMENT_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    const validation = isAllowedDocument({
      mimetype: file.mimetype,
      originalname: file.originalname,
      size: 0,
    });
    if (validation.ok) {
      cb(null, true);
      return;
    }
    cb(new BadRequestError(validation.message));
  },
});

const documentUploadSchema = z.object({
  type: institutionDocumentTypeSchema,
});

function getRegistrationToken(req: Request): string | undefined {
  const header = req.get('x-registration-token');
  return typeof header === 'string' && header.trim().length > 0 ? header.trim() : undefined;
}

function getReference(req: Request): string {
  const params = req.params as { reference?: string };
  return String(params.reference ?? '')
    .trim()
    .toUpperCase();
}

export interface CreateInstitutionRegistrationRouterOptions {
  enableRateLimit?: boolean;
}

export function createInstitutionRegistrationRouter(
  options: CreateInstitutionRegistrationRouterOptions = {},
): ExpressRouter {
  const router: ExpressRouter = Router();
  const applyLimiter = options.enableRateLimit ?? true;
  const writeLimiter = createSensitiveRateLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 40,
    message: 'Too many application updates from this IP. Please wait and try again.',
  });
  const submitLimiter = createSensitiveRateLimiter({
    windowMs: 60 * 60 * 1000,
    limit: 12,
    message: 'Too many application submissions from this IP. Please try again later.',
  });
  const readLimiter = createApiRateLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 120,
    message: 'Too many registration status requests. Please try again later.',
  });

  const sensitive = (limiter: typeof writeLimiter) => (applyLimiter ? [limiter] : []);

  // ─── Public application lifecycle (draft-token authorization) ────────────

  router.post(
    API_ROUTES.INSTITUTION_REGISTRATION.APPLICATIONS,
    ...sensitive(writeLimiter),
    validateRequest({ body: createInstitutionApplicationSchema }),
    async (req, res) => {
      const result = await createApplication(
        req.body as { institutionName: string },
        req.ip ?? null,
      );
      sendSuccess(res, result, 201);
    },
  );

  router.get(
    API_ROUTES.INSTITUTION_REGISTRATION.APPLICATION,
    ...sensitive(readLimiter),
    validateRequest({ params: institutionApplicationReferenceParamSchema }),
    async (req, res) => {
      const application = await getApplicationByAccess(
        getReference(req),
        getRegistrationToken(req),
      );
      sendSuccess(res, application);
    },
  );

  router.patch(
    API_ROUTES.INSTITUTION_REGISTRATION.APPLICATION,
    ...sensitive(writeLimiter),
    validateRequest({
      params: institutionApplicationReferenceParamSchema,
      body: updateInstitutionApplicationSchema,
    }),
    async (req, res) => {
      const application = await updateApplication(
        getReference(req),
        getRegistrationToken(req),
        req.body as UpdateInstitutionApplicationInput,
        req.ip ?? null,
      );
      sendSuccess(res, application);
    },
  );

  router.post(
    API_ROUTES.INSTITUTION_REGISTRATION.DOCUMENTS,
    ...sensitive(writeLimiter),
    upload.single('file'),
    validateRequest({ params: institutionApplicationReferenceParamSchema }),
    async (req, res) => {
      if (req.file === undefined) {
        throw new BadRequestError('Please select a verification document to upload.');
      }
      const parsedType = documentUploadSchema.safeParse({ type: req.body['type'] });
      if (!parsedType.success) {
        throw new BadRequestError(
          'Select a valid document type (REGISTRATION_CERTIFICATE, ACCREDITATION_CERTIFICATE, GOVERNMENT_ID, TAX_CLEARANCE, or OTHER).',
        );
      }

      const document = await uploadApplicationDocument(
        getReference(req),
        getRegistrationToken(req),
        req.file,
        parsedType.data.type,
        req.ip ?? null,
      );
      sendSuccess(res, document, 201);
    },
  );

  router.delete(
    API_ROUTES.INSTITUTION_REGISTRATION.DOCUMENT,
    ...sensitive(writeLimiter),
    validateRequest({
      params: z.object({
        reference: institutionApplicationReferenceParamSchema.shape.reference,
        documentId: z.string().uuid({ message: 'Invalid document identifier' }),
      }),
    }),
    async (req, res) => {
      const result = await deleteApplicationDocument(
        getReference(req),
        getRegistrationToken(req),
        String((req.params as { documentId: string }).documentId),
        req.ip ?? null,
      );
      sendSuccess(res, result);
    },
  );

  router.post(
    API_ROUTES.INSTITUTION_REGISTRATION.SUBMIT,
    ...sensitive(submitLimiter),
    validateRequest({
      params: institutionApplicationReferenceParamSchema,
      body: submitInstitutionApplicationSchema,
    }),
    async (req, res) => {
      const result = await submitApplication(
        getReference(req),
        getRegistrationToken(req),
        req.body as SubmitInstitutionApplicationInput,
        req.ip ?? null,
      );
      sendSuccess(res, result);
    },
  );

  router.post(
    API_ROUTES.INSTITUTION_REGISTRATION.VERIFY_EMAIL,
    ...sensitive(submitLimiter),
    validateRequest({ body: verifyInstitutionEmailSchema }),
    async (req, res) => {
      const result = await verifyEmail((req.body as { token: string }).token, req.ip ?? null);
      sendSuccess(res, result);
    },
  );

  router.post(
    API_ROUTES.INSTITUTION_REGISTRATION.RESEND_VERIFICATION,
    ...sensitive(submitLimiter),
    validateRequest({ body: resendInstitutionVerificationSchema }),
    async (req, res) => {
      const { reference } = req.body as { reference: string };
      const result = await resendVerificationEmail(
        reference,
        getRegistrationToken(req),
        req.ip ?? null,
      );
      sendSuccess(res, result);
    },
  );

  router.get(
    API_ROUTES.INSTITUTION_REGISTRATION.STATUS,
    ...sensitive(readLimiter),
    validateRequest({ params: institutionApplicationReferenceParamSchema }),
    async (req, res) => {
      const status = await getPublicApplicationStatus(getReference(req));
      sendSuccess(res, status);
    },
  );

  // ─── Super Admin review endpoints ────────────────────────────────────────

  router.get(
    API_ROUTES.SUPER_ADMIN.INSTITUTION_APPLICATIONS,
    authenticate,
    requireRole(['SUPER_ADMIN']),
    requirePermission(PERMISSIONS.PLATFORM_REGISTRATIONS_READ),
    validateRequest({ query: institutionApplicationFilterQuerySchema }),
    async (req, res) => {
      const query = req.query as unknown as InstitutionApplicationFilterQuery;
      const result = await listApplicationsForReview(query);
      sendSuccess(res, {
        items: result.items,
        meta: buildPaginationMeta(result.page, result.limit, result.total),
      });
    },
  );

  router.get(
    `${API_ROUTES.SUPER_ADMIN.INSTITUTION_APPLICATIONS}/:id`,
    authenticate,
    requireRole(['SUPER_ADMIN']),
    requirePermission(PERMISSIONS.PLATFORM_REGISTRATIONS_READ),
    validateRequest({ params: idParamSchema }),
    async (req, res) => {
      const application = await getApplicationForReview((req.params as { id: string }).id);
      sendSuccess(res, application);
    },
  );

  router.get(
    `${API_ROUTES.SUPER_ADMIN.INSTITUTION_APPLICATIONS}/:id/documents/:documentId`,
    authenticate,
    requireRole(['SUPER_ADMIN']),
    requirePermission(PERMISSIONS.PLATFORM_REGISTRATIONS_DOCUMENTS_READ),
    validateRequest({
      params: z.object({
        id: z.string().uuid({ message: 'Invalid application identifier' }),
        documentId: z.string().uuid({ message: 'Invalid document identifier' }),
      }),
    }),
    async (req, res) => {
      const params = req.params as { id: string; documentId: string };
      const result = await getApplicationDocumentForDownload(params.id, params.documentId);
      res.setHeader('Content-Type', result.document.mimeType);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${encodeURIComponent(result.document.fileName)}"`,
      );
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, no-store');
      res.send(result.buffer);
    },
  );

  router.post(
    `${API_ROUTES.SUPER_ADMIN.INSTITUTION_APPLICATIONS}/:id/start-review`,
    authenticate,
    requireCsrfHeader,
    requireRole(['SUPER_ADMIN']),
    requirePermission(PERMISSIONS.PLATFORM_REGISTRATIONS_REVIEW),
    validateRequest({ params: idParamSchema }),
    async (req, res) => {
      const application = await startReview(
        (req.params as { id: string }).id,
        req.auth!.userId,
        req.ip ?? null,
      );
      sendSuccess(res, application);
    },
  );

  router.post(
    `${API_ROUTES.SUPER_ADMIN.INSTITUTION_APPLICATIONS}/:id/approve`,
    authenticate,
    requireCsrfHeader,
    requireRole(['SUPER_ADMIN']),
    requirePermission(PERMISSIONS.PLATFORM_REGISTRATIONS_REVIEW),
    validateRequest({
      params: idParamSchema,
      body: approveInstitutionApplicationSchema,
    }),
    async (req, res) => {
      const result = await approveApplication(
        (req.params as { id: string }).id,
        req.body as ApproveInstitutionApplicationInput,
        req.auth!.userId,
        req.ip ?? null,
      );
      sendSuccess(res, result);
    },
  );

  router.post(
    `${API_ROUTES.SUPER_ADMIN.INSTITUTION_APPLICATIONS}/:id/reject`,
    authenticate,
    requireCsrfHeader,
    requireRole(['SUPER_ADMIN']),
    requirePermission(PERMISSIONS.PLATFORM_REGISTRATIONS_REVIEW),
    validateRequest({
      params: idParamSchema,
      body: rejectInstitutionApplicationSchema,
    }),
    async (req, res) => {
      const application = await rejectApplication(
        (req.params as { id: string }).id,
        req.body as RejectInstitutionApplicationInput,
        req.auth!.userId,
        req.ip ?? null,
      );
      sendSuccess(res, application);
    },
  );

  router.post(
    `${API_ROUTES.SUPER_ADMIN.INSTITUTION_APPLICATIONS}/:id/request-info`,
    authenticate,
    requireCsrfHeader,
    requireRole(['SUPER_ADMIN']),
    requirePermission(PERMISSIONS.PLATFORM_REGISTRATIONS_REVIEW),
    validateRequest({
      params: idParamSchema,
      body: requestInstitutionInformationSchema,
    }),
    async (req, res) => {
      const application = await requestAdditionalInformation(
        (req.params as { id: string }).id,
        req.body as RequestInstitutionInformationInput,
        req.auth!.userId,
        req.ip ?? null,
      );
      sendSuccess(res, application);
    },
  );

  return router;
}
