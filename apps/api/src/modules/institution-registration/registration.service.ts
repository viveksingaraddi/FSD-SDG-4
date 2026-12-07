import crypto from 'node:crypto';
import type {
  InstitutionApplication,
  InstitutionApplicationDocument,
  Prisma,
} from '@prisma/client';
import type {
  ApproveInstitutionApplicationResultDto,
  CreateInstitutionApplicationResultDto,
  InstitutionApplicationDocumentDto,
  InstitutionApplicationDto,
  InstitutionApplicationStatus,
  InstitutionApplicationStatusDto,
  InstitutionApplicationSummaryDto,
  InstitutionApplicationTimelineEntryDto,
  InstitutionDocumentType,
  SubmitInstitutionApplicationResultDto,
  VerifyInstitutionEmailResultDto,
} from '@fsd-sdg4/contracts';
import {
  institutionAdministratorStepSchema,
  institutionLocationStepSchema,
  institutionProfileStepSchema,
  type ApproveInstitutionApplicationInput,
  type CreateInstitutionApplicationInput,
  type InstitutionApplicationFilterQuery,
  type RejectInstitutionApplicationInput,
  type RequestInstitutionInformationInput,
  type SubmitInstitutionApplicationInput,
  type UpdateInstitutionApplicationInput,
} from '@fsd-sdg4/validation';
import { env } from '../../config/env.js';
import { prisma } from '../../shared/db/prisma.js';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../../shared/errors/appError.js';
import { AUDIT_ACTIONS, recordAuditEvent } from '../audit/audit.service.js';
import { createInvitation } from '../invitations/invitation.service.js';
import { dispatchInstitutionEmail, dispatchInvitationEmail } from '../mail/mail.service.js';
import {
  deleteInstitutionDocument,
  readInstitutionDocument,
  saveInstitutionDocument,
} from './documentStorage.js';

const DRAFT_TTL_DAYS = 30;
const VERIFICATION_TTL_HOURS = 48;
const MAX_DOCUMENTS = 8;
const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const VISIBLE_STATUSES: InstitutionApplicationStatus[] = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'ADDITIONAL_INFORMATION_REQUIRED',
  'APPROVED',
  'REJECTED',
];

const EDITABLE_STATUSES: InstitutionApplicationStatus[] = [
  'DRAFT',
  'EMAIL_VERIFICATION_PENDING',
  'ADDITIONAL_INFORMATION_REQUIRED',
];

const REVIEWABLE_STATUSES: InstitutionApplicationStatus[] = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'ADDITIONAL_INFORMATION_REQUIRED',
];

type ApplicationWithDocuments = InstitutionApplication & {
  documents: InstitutionApplicationDocument[];
};

function appendPath(base: string): string {
  return env.APP_BASE_URL.replace(/\/+$/, '') + base;
}

function randomSegment(length: number): string {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += REFERENCE_ALPHABET[bytes[i]! % REFERENCE_ALPHABET.length];
  }
  return out;
}

function generateReference(): string {
  return `EDV-${new Date().getFullYear()}-${randomSegment(8)}`;
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function generateToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString('hex');
  return { rawToken, tokenHash: hashToken(rawToken) };
}

function timingSafeTokenMatch(providedHash: string, storedHash: string): boolean {
  const provided = Buffer.from(providedHash, 'hex');
  const stored = Buffer.from(storedHash, 'hex');
  if (provided.length !== stored.length) {
    return false;
  }
  return crypto.timingSafeEqual(provided, stored);
}

function slugifyInstitutionName(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug.length >= 2 ? slug : `institution-${randomSegment(4).toLowerCase()}`;
}

function toDocumentDto(
  document: InstitutionApplicationDocument,
): InstitutionApplicationDocumentDto {
  return {
    id: document.id,
    type: document.type as InstitutionDocumentType,
    status: document.status,
    fileName: document.fileName,
    mimeType: document.mimeType,
    sizeBytes: document.sizeBytes,
    uploadedAt: document.uploadedAt.toISOString(),
  };
}

export function toApplicationDto(application: ApplicationWithDocuments): InstitutionApplicationDto {
  return {
    id: application.id,
    reference: application.reference,
    status: application.status,
    institutionName: application.institutionName,
    institutionType: application.institutionType,
    affiliationBoard: application.affiliationBoard,
    establishedYear: application.establishedYear,
    websiteUrl: application.websiteUrl,
    institutionDescription: application.institutionDescription,
    addressLine1: application.addressLine1,
    addressLine2: application.addressLine2,
    city: application.city,
    stateRegion: application.stateRegion,
    postalCode: application.postalCode,
    country: application.country,
    contactPhone: application.contactPhone,
    contactEmail: application.contactEmail,
    adminFirstName: application.adminFirstName,
    adminLastName: application.adminLastName,
    adminEmail: application.adminEmail,
    adminPhone: application.adminPhone,
    adminDesignation: application.adminDesignation,
    emailVerified: application.emailVerifiedAt !== null,
    emailVerifiedAt: application.emailVerifiedAt?.toISOString() ?? null,
    verificationEmailSentAt: application.verificationEmailSentAt?.toISOString() ?? null,
    submittedAt: application.submittedAt?.toISOString() ?? null,
    underReviewAt: application.underReviewAt?.toISOString() ?? null,
    decisionAt: application.decisionAt?.toISOString() ?? null,
    reviewMessage: application.reviewMessage,
    lastAutosavedAt: application.lastAutosavedAt?.toISOString() ?? null,
    schoolId: application.schoolId,
    adminUserId: application.adminUserId,
    createdAt: application.createdAt.toISOString(),
    updatedAt: application.updatedAt.toISOString(),
    documents: application.documents.map(toDocumentDto),
  };
}

function toSummaryDto(
  application: InstitutionApplication & { _count: { documents: number } },
): InstitutionApplicationSummaryDto {
  return {
    id: application.id,
    reference: application.reference,
    status: application.status,
    institutionName: application.institutionName,
    institutionType: application.institutionType,
    contactEmail: application.contactEmail,
    adminFirstName: application.adminFirstName,
    adminLastName: application.adminLastName,
    adminEmail: application.adminEmail,
    adminDesignation: application.adminDesignation,
    city: application.city,
    country: application.country,
    emailVerified: application.emailVerifiedAt !== null,
    emailVerifiedAt: application.emailVerifiedAt?.toISOString() ?? null,
    submittedAt: application.submittedAt?.toISOString() ?? null,
    createdAt: application.createdAt.toISOString(),
    updatedAt: application.updatedAt.toISOString(),
    documentsCount: application._count.documents,
    schoolId: application.schoolId,
  };
}

async function resolveApplicationByAccess(
  reference: string,
  rawToken: string | undefined,
): Promise<ApplicationWithDocuments> {
  if (rawToken === undefined || rawToken.trim().length === 0) {
    throw new UnauthorizedError('A registration access token is required for this application.');
  }

  const application = await prisma.institutionApplication.findUnique({
    where: { reference: reference.trim().toUpperCase() },
    include: { documents: { orderBy: { uploadedAt: 'asc' } } },
  });

  if (application === null) {
    throw new NotFoundError('Institution application not found.');
  }

  const providedHash = hashToken(rawToken.trim());
  if (!timingSafeTokenMatch(providedHash, application.draftTokenHash)) {
    throw new UnauthorizedError('The registration access token is invalid for this application.');
  }

  if (application.status === 'DRAFT' && application.draftTokenExpiresAt.getTime() < Date.now()) {
    throw new UnauthorizedError(
      'This registration draft has expired. Start a new application to continue.',
    );
  }

  return application;
}

function assertEditable(status: InstitutionApplicationStatus): void {
  if (!EDITABLE_STATUSES.includes(status)) {
    throw new ConflictError(
      'This application can no longer be edited because it is already in review or has a final decision.',
    );
  }
}

function collectFieldErrors(input: unknown, prefix: string): { field: string; message: string }[] {
  const result =
    prefix === 'institution'
      ? institutionProfileStepSchema.safeParse(input)
      : prefix === 'location'
        ? institutionLocationStepSchema.safeParse(input)
        : institutionAdministratorStepSchema.safeParse(input);
  if (result.success) {
    return [];
  }
  return result.error.issues.map((issue) => ({
    field: `${prefix}.${issue.path.join('.') || 'value'}`,
    message: issue.message,
  }));
}

function validateCompleteness(application: ApplicationWithDocuments): void {
  const profileErrors = collectFieldErrors(
    {
      institutionName: application.institutionName,
      institutionType: application.institutionType,
      affiliationBoard: application.affiliationBoard ?? undefined,
      establishedYear: application.establishedYear,
      websiteUrl: application.websiteUrl ?? undefined,
      institutionDescription: application.institutionDescription ?? undefined,
    },
    'institution',
  );

  const locationErrors = collectFieldErrors(
    {
      addressLine1: application.addressLine1,
      addressLine2: application.addressLine2 ?? undefined,
      city: application.city,
      stateRegion: application.stateRegion,
      postalCode: application.postalCode,
      country: application.country,
      contactPhone: application.contactPhone,
      contactEmail: application.contactEmail,
    },
    'location',
  );

  const administratorErrors = collectFieldErrors(
    {
      adminFirstName: application.adminFirstName,
      adminLastName: application.adminLastName,
      adminEmail: application.adminEmail,
      adminPhone: application.adminPhone ?? undefined,
      adminDesignation: application.adminDesignation,
    },
    'administrator',
  );

  const errors = [...profileErrors, ...locationErrors, ...administratorErrors];

  if (errors.length > 0) {
    throw new ValidationError(
      'Please complete all required application details before submitting.',
      errors.map((error) => ({ ...error, code: 'custom' })),
    );
  }

  if (application.documents.length === 0) {
    throw new ValidationError(
      'Upload at least one institution verification document before submitting.',
      [
        {
          field: 'documents',
          message: 'At least one verification document is required.',
          code: 'custom',
        },
      ],
    );
  }
}

async function assertNoDuplicateApplication(
  institutionName: string,
  contactEmail: string | null | undefined,
  excludeId?: string,
): Promise<void> {
  const duplicate = await prisma.institutionApplication.findFirst({
    where: {
      institutionName: { equals: institutionName.trim(), mode: 'insensitive' },
      status: {
        in: [
          'DRAFT',
          'EMAIL_VERIFICATION_PENDING',
          'SUBMITTED',
          'UNDER_REVIEW',
          'ADDITIONAL_INFORMATION_REQUIRED',
          'APPROVED',
        ],
      },
      ...(excludeId !== undefined ? { id: { not: excludeId } } : {}),
    },
    select: { id: true, reference: true, status: true },
  });

  if (duplicate !== null) {
    throw new ConflictError(
      `An institution application for this name already exists (reference ${duplicate.reference}). Contact support if you need to update an existing application.`,
    );
  }

  const existingSchool = await prisma.school.findFirst({
    where: {
      name: { equals: institutionName.trim(), mode: 'insensitive' },
      deletedAt: null,
    },
    select: { id: true },
  });
  if (existingSchool !== null) {
    throw new ConflictError(
      'An institution with this name is already active on EDVARQ. Please sign in or contact support.',
    );
  }

  if (contactEmail !== null && contactEmail !== undefined && contactEmail.length > 0) {
    const existingUser = await prisma.user.findUnique({
      where: { email: contactEmail.toLowerCase().trim() },
      select: { id: true },
    });
    if (existingUser !== null) {
      throw new ConflictError('A platform user already exists with this contact email.');
    }
  }
}

export async function createApplication(
  input: CreateInstitutionApplicationInput,
  ipAddress: string | null,
): Promise<CreateInstitutionApplicationResultDto> {
  await assertNoDuplicateApplication(input.institutionName, null);

  const { rawToken, tokenHash } = generateToken();
  const draftTokenExpiresAt = new Date(Date.now() + DRAFT_TTL_DAYS * 24 * 3600 * 1000);

  let application: ApplicationWithDocuments | null = null;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    try {
      application = await prisma.institutionApplication.create({
        data: {
          reference: generateReference(),
          institutionName: input.institutionName.trim(),
          draftTokenHash: tokenHash,
          draftTokenExpiresAt,
          lastAutosavedAt: new Date(),
        },
        include: { documents: true },
      });
      break;
    } catch (error) {
      if (
        error instanceof Error &&
        'code' in error &&
        (error as { code?: string }).code === 'P2002'
      ) {
        continue;
      }
      throw error;
    }
  }

  if (application === null) {
    throw new ConflictError('Unable to allocate a unique application reference. Please retry.');
  }

  await recordAuditEvent({
    schoolId: null,
    actorId: null,
    action: AUDIT_ACTIONS.INSTITUTION_APPLICATION_CREATED,
    entityType: 'InstitutionApplication',
    entityId: application.id,
    delta: {
      reference: application.reference,
      institutionName: application.institutionName,
    },
    ipAddress,
  });

  return {
    id: application.id,
    reference: application.reference,
    draftToken: rawToken,
    draftTokenExpiresAt: draftTokenExpiresAt.toISOString(),
    application: toApplicationDto(application),
  };
}

export async function getApplicationByAccess(
  reference: string,
  rawToken: string | undefined,
): Promise<InstitutionApplicationDto> {
  const application = await resolveApplicationByAccess(reference, rawToken);
  return toApplicationDto(application);
}

export async function updateApplication(
  reference: string,
  rawToken: string | undefined,
  input: UpdateInstitutionApplicationInput,
  ipAddress: string | null,
): Promise<InstitutionApplicationDto> {
  const application = await resolveApplicationByAccess(reference, rawToken);
  assertEditable(application.status);

  const data: Prisma.InstitutionApplicationUpdateInput = {
    lastAutosavedAt: new Date(),
    draftTokenExpiresAt: new Date(Date.now() + DRAFT_TTL_DAYS * 24 * 3600 * 1000),
  };

  const assignableFields = [
    'institutionName',
    'institutionType',
    'affiliationBoard',
    'establishedYear',
    'websiteUrl',
    'institutionDescription',
    'addressLine1',
    'addressLine2',
    'city',
    'stateRegion',
    'postalCode',
    'country',
    'contactPhone',
    'contactEmail',
    'adminFirstName',
    'adminLastName',
    'adminEmail',
    'adminPhone',
    'adminDesignation',
  ] as const;

  for (const field of assignableFields) {
    const value = input[field];
    if (value !== undefined) {
      (data as Record<string, unknown>)[field] = value;
    }
  }

  const adminEmailChanged =
    input.adminEmail !== undefined &&
    application.adminEmail !== null &&
    input.adminEmail !== application.adminEmail;

  if (adminEmailChanged && application.emailVerifiedAt !== null) {
    throw new ConflictError(
      'The administrator email cannot be changed after it has been verified. Contact support for assistance.',
    );
  }

  const resetVerification =
    adminEmailChanged && application.status === 'EMAIL_VERIFICATION_PENDING';

  const updated = await prisma.$transaction(async (tx) => {
    if (resetVerification) {
      await tx.institutionApplicationEmailToken.deleteMany({
        where: { applicationId: application.id, usedAt: null },
      });
      data.status = 'DRAFT';
      data.verificationEmailSentAt = null;
    }

    return tx.institutionApplication.update({
      where: { id: application.id },
      data,
      include: { documents: { orderBy: { uploadedAt: 'asc' } } },
    });
  });

  await recordAuditEvent({
    schoolId: null,
    actorId: null,
    action: AUDIT_ACTIONS.INSTITUTION_APPLICATION_UPDATED,
    entityType: 'InstitutionApplication',
    entityId: application.id,
    delta: {
      reference: application.reference,
      status: updated.status,
      fields: Object.keys(input),
    },
    ipAddress,
  });

  return toApplicationDto(updated);
}

interface UploadedDocumentFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

export async function uploadApplicationDocument(
  reference: string,
  rawToken: string | undefined,
  file: UploadedDocumentFile,
  documentType: InstitutionDocumentType,
  ipAddress: string | null,
): Promise<InstitutionApplicationDocumentDto> {
  const application = await resolveApplicationByAccess(reference, rawToken);
  assertEditable(application.status);

  if (application.documents.length >= MAX_DOCUMENTS) {
    throw new BadRequestError(`A maximum of ${MAX_DOCUMENTS} documents can be uploaded.`);
  }

  const stored = await saveInstitutionDocument({
    buffer: file.buffer,
    originalname: file.originalname,
    mimetype: file.mimetype,
    size: file.size,
  });

  const existingChecksum = await prisma.institutionApplicationDocument.findFirst({
    where: { applicationId: application.id, checksumSha256: stored.checksumSha256 },
    select: { id: true },
  });

  if (existingChecksum !== null) {
    await deleteInstitutionDocument(stored.storageKey);
    throw new ConflictError('This exact document has already been uploaded to this application.');
  }

  let document: InstitutionApplicationDocument;
  try {
    document = await prisma.institutionApplicationDocument.create({
      data: {
        applicationId: application.id,
        type: documentType,
        fileName: stored.fileName,
        storageKey: stored.storageKey,
        mimeType: stored.mimeType,
        sizeBytes: stored.sizeBytes,
        checksumSha256: stored.checksumSha256,
      },
    });
  } catch (error) {
    await deleteInstitutionDocument(stored.storageKey);
    throw error;
  }

  await recordAuditEvent({
    schoolId: null,
    actorId: null,
    action: AUDIT_ACTIONS.INSTITUTION_APPLICATION_DOCUMENT_UPLOADED,
    entityType: 'InstitutionApplicationDocument',
    entityId: document.id,
    delta: {
      reference: application.reference,
      type: document.type,
      sizeBytes: document.sizeBytes,
    },
    ipAddress,
  });

  return toDocumentDto(document);
}

export async function deleteApplicationDocument(
  reference: string,
  rawToken: string | undefined,
  documentId: string,
  ipAddress: string | null,
): Promise<{ deleted: boolean }> {
  const application = await resolveApplicationByAccess(reference, rawToken);
  assertEditable(application.status);

  const document = application.documents.find((item) => item.id === documentId);
  if (document === undefined) {
    throw new NotFoundError('Document not found for this application.');
  }

  await prisma.institutionApplicationDocument.delete({ where: { id: document.id } });
  await deleteInstitutionDocument(document.storageKey);

  await recordAuditEvent({
    schoolId: null,
    actorId: null,
    action: AUDIT_ACTIONS.INSTITUTION_APPLICATION_DOCUMENT_DELETED,
    entityType: 'InstitutionApplicationDocument',
    entityId: document.id,
    delta: { reference: application.reference, type: document.type },
    ipAddress,
  });

  return { deleted: true };
}

async function issueVerificationToken(
  tx: Prisma.TransactionClient,
  applicationId: string,
): Promise<{ rawToken: string; expiresAt: Date }> {
  await tx.institutionApplicationEmailToken.deleteMany({
    where: { applicationId, usedAt: null },
  });

  const { rawToken, tokenHash } = generateToken();
  const expiresAt = new Date(Date.now() + VERIFICATION_TTL_HOURS * 3600 * 1000);

  await tx.institutionApplicationEmailToken.create({
    data: {
      applicationId,
      tokenHash,
      purpose: 'EMAIL_VERIFICATION',
      expiresAt,
    },
  });

  return { rawToken, expiresAt };
}

function buildVerificationUrl(rawToken: string): string {
  return appendPath(`/register/verify?token=${encodeURIComponent(rawToken)}`);
}

async function dispatchVerificationEmail(
  application: ApplicationWithDocuments,
  rawToken: string,
  expiresAt: Date,
): Promise<{ delivered: boolean }> {
  const result = await dispatchInstitutionEmail({
    type: 'VERIFICATION',
    recipientEmail: application.adminEmail ?? application.contactEmail ?? '',
    recipientName:
      [application.adminFirstName, application.adminLastName].filter(Boolean).join(' ') || null,
    institutionName: application.institutionName,
    reference: application.reference,
    actionUrl: buildVerificationUrl(rawToken),
    expiresAt,
  });
  return { delivered: result.delivered };
}

async function dispatchSubmittedEmail(application: ApplicationWithDocuments): Promise<void> {
  if (application.adminEmail === null) {
    return;
  }
  await dispatchInstitutionEmail({
    type: 'SUBMITTED',
    recipientEmail: application.adminEmail,
    recipientName:
      [application.adminFirstName, application.adminLastName].filter(Boolean).join(' ') || null,
    institutionName: application.institutionName,
    reference: application.reference,
    actionUrl: appendPath(`/register/status/${application.reference}`),
  });
}

export async function submitApplication(
  reference: string,
  rawToken: string | undefined,
  input: SubmitInstitutionApplicationInput,
  ipAddress: string | null,
): Promise<SubmitInstitutionApplicationResultDto> {
  const application = await resolveApplicationByAccess(reference, rawToken);
  assertEditable(application.status);
  validateCompleteness(application);

  if (application.adminEmail === null) {
    throw new ValidationError('Administrator email is required before submission.', [
      {
        field: 'administrator.adminEmail',
        message: 'Administrator email is required.',
        code: 'custom',
      },
    ]);
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: application.adminEmail.toLowerCase().trim() },
    select: { id: true },
  });
  if (existingUser !== null) {
    throw new ConflictError(
      'A platform account already exists for this administrator email. Please sign in or contact support.',
    );
  }

  // Persist any final review-step corrections from the client before submitting.
  const finalFields: Prisma.InstitutionApplicationUpdateInput = {};
  const incoming = input as unknown as Record<string, unknown>;
  for (const field of [
    'institutionName',
    'institutionType',
    'affiliationBoard',
    'establishedYear',
    'websiteUrl',
    'institutionDescription',
    'addressLine1',
    'addressLine2',
    'city',
    'stateRegion',
    'postalCode',
    'country',
    'contactPhone',
    'contactEmail',
    'adminFirstName',
    'adminLastName',
    'adminEmail',
    'adminPhone',
    'adminDesignation',
  ] as const) {
    const value = incoming[field];
    if (value !== undefined) {
      (finalFields as Record<string, unknown>)[field] = value;
    }
  }

  if (application.emailVerifiedAt !== null) {
    const submitted = await prisma.institutionApplication.update({
      where: { id: application.id },
      data: {
        ...finalFields,
        status: 'SUBMITTED',
        submittedAt: new Date(),
        reviewMessage: null,
        lastAutosavedAt: new Date(),
      },
      include: { documents: { orderBy: { uploadedAt: 'asc' } } },
    });

    await dispatchSubmittedEmail(submitted);
    await recordAuditEvent({
      schoolId: null,
      actorId: null,
      action: AUDIT_ACTIONS.INSTITUTION_APPLICATION_SUBMITTED,
      entityType: 'InstitutionApplication',
      entityId: submitted.id,
      delta: { reference: submitted.reference, verified: true },
      ipAddress,
    });

    return {
      reference: submitted.reference,
      status: submitted.status,
      verificationRequired: false,
      submittedAt: submitted.submittedAt?.toISOString() ?? null,
      verificationExpiresAt: null,
    };
  }

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.institutionApplication.update({
      where: { id: application.id },
      data: {
        ...finalFields,
        status: 'EMAIL_VERIFICATION_PENDING',
        verificationEmailSentAt: new Date(),
        submittedAt: null,
        lastAutosavedAt: new Date(),
      },
      include: { documents: { orderBy: { uploadedAt: 'asc' } } },
    });
    const token = await issueVerificationToken(tx, updated.id);
    return { updated, token };
  });

  const delivery = await dispatchVerificationEmail(
    result.updated,
    result.token.rawToken,
    result.token.expiresAt,
  );

  await recordAuditEvent({
    schoolId: null,
    actorId: null,
    action: AUDIT_ACTIONS.INSTITUTION_APPLICATION_EMAIL_VERIFICATION_SENT,
    entityType: 'InstitutionApplication',
    entityId: result.updated.id,
    delta: {
      reference: result.updated.reference,
      delivered: delivery.delivered,
    },
    ipAddress,
  });

  const isProduction = env.NODE_ENV === 'production';

  return {
    reference: result.updated.reference,
    status: result.updated.status,
    verificationRequired: true,
    submittedAt: null,
    verificationExpiresAt: result.token.expiresAt.toISOString(),
    ...(isProduction ? {} : { verificationUrl: buildVerificationUrl(result.token.rawToken) }),
  };
}

export async function resendVerificationEmail(
  reference: string,
  rawToken: string | undefined,
  ipAddress: string | null,
): Promise<{ delivered: boolean; verificationExpiresAt: string; verificationUrl?: string }> {
  const application = await resolveApplicationByAccess(reference, rawToken);
  if (application.status !== 'EMAIL_VERIFICATION_PENDING') {
    throw new ConflictError(
      'Email verification can only be resent while the application is awaiting verification.',
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    const token = await issueVerificationToken(tx, application.id);
    const updated = await tx.institutionApplication.update({
      where: { id: application.id },
      data: { verificationEmailSentAt: new Date() },
      include: { documents: { orderBy: { uploadedAt: 'asc' } } },
    });
    return { token, updated };
  });

  const delivery = await dispatchVerificationEmail(
    result.updated,
    result.token.rawToken,
    result.token.expiresAt,
  );

  await recordAuditEvent({
    schoolId: null,
    actorId: null,
    action: AUDIT_ACTIONS.INSTITUTION_APPLICATION_EMAIL_VERIFICATION_SENT,
    entityType: 'InstitutionApplication',
    entityId: application.id,
    delta: { reference: application.reference, resent: true, delivered: delivery.delivered },
    ipAddress,
  });

  const isProduction = env.NODE_ENV === 'production';

  return {
    delivered: delivery.delivered,
    verificationExpiresAt: result.token.expiresAt.toISOString(),
    ...(isProduction ? {} : { verificationUrl: buildVerificationUrl(result.token.rawToken) }),
  };
}

export async function verifyEmail(
  rawToken: string,
  ipAddress: string | null,
): Promise<VerifyInstitutionEmailResultDto> {
  const tokenHash = hashToken(rawToken.trim());

  const token = await prisma.institutionApplicationEmailToken.findUnique({
    where: { tokenHash },
    include: {
      application: { include: { documents: { orderBy: { uploadedAt: 'asc' } } } },
    },
  });

  if (token === null) {
    throw new BadRequestError(
      'This verification link is invalid. Request a new verification email.',
    );
  }
  if (token.usedAt !== null) {
    throw new BadRequestError('This verification link has already been used.');
  }
  if (token.expiresAt.getTime() < Date.now()) {
    throw new BadRequestError(
      'This verification link has expired. Request a new verification email.',
    );
  }
  if (!EDITABLE_STATUSES.includes(token.application.status)) {
    throw new ConflictError('This application has already been submitted.');
  }

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    await tx.institutionApplicationEmailToken.update({
      where: { id: token.id },
      data: { usedAt: now },
    });
    return tx.institutionApplication.update({
      where: { id: token.applicationId },
      data: {
        status: 'SUBMITTED',
        emailVerifiedAt: now,
        submittedAt: now,
        reviewMessage: null,
        lastAutosavedAt: now,
      },
      include: { documents: { orderBy: { uploadedAt: 'asc' } } },
    });
  });

  await dispatchSubmittedEmail(updated);

  await recordAuditEvent({
    schoolId: null,
    actorId: null,
    action: AUDIT_ACTIONS.INSTITUTION_APPLICATION_EMAIL_VERIFIED,
    entityType: 'InstitutionApplication',
    entityId: updated.id,
    delta: { reference: updated.reference },
    ipAddress,
  });
  await recordAuditEvent({
    schoolId: null,
    actorId: null,
    action: AUDIT_ACTIONS.INSTITUTION_APPLICATION_SUBMITTED,
    entityType: 'InstitutionApplication',
    entityId: updated.id,
    delta: { reference: updated.reference, verified: true },
    ipAddress,
  });

  return {
    reference: updated.reference,
    status: updated.status,
    institutionName: updated.institutionName,
    submittedAt: updated.submittedAt?.toISOString() ?? null,
  };
}

function buildTimeline(
  application: InstitutionApplication,
): InstitutionApplicationTimelineEntryDto[] {
  const timeline: InstitutionApplicationTimelineEntryDto[] = [
    {
      status: 'DRAFT',
      label: 'Application started',
      description: 'Your institution profile draft was created.',
      at: application.createdAt.toISOString(),
    },
  ];

  if (application.verificationEmailSentAt !== null) {
    timeline.push({
      status: 'EMAIL_VERIFICATION_PENDING',
      label: 'Verification email sent',
      description: 'We sent a secure link to confirm the administrator email address.',
      at: application.verificationEmailSentAt.toISOString(),
    });
  }

  if (application.emailVerifiedAt !== null) {
    timeline.push({
      status: 'EMAIL_VERIFICATION_PENDING',
      label: 'Email verified',
      description: 'The administrator email address was confirmed.',
      at: application.emailVerifiedAt.toISOString(),
    });
  }

  if (application.submittedAt !== null) {
    timeline.push({
      status: 'SUBMITTED',
      label: 'Submitted for review',
      description: 'Your verified application entered the platform review queue.',
      at: application.submittedAt.toISOString(),
    });
  }

  if (application.underReviewAt !== null) {
    timeline.push({
      status: 'UNDER_REVIEW',
      label: 'Under review',
      description: 'The EDVARQ platform team is reviewing your institution details.',
      at: application.underReviewAt.toISOString(),
    });
  }

  if (application.status === 'ADDITIONAL_INFORMATION_REQUIRED') {
    timeline.push({
      status: 'ADDITIONAL_INFORMATION_REQUIRED',
      label: 'Additional information requested',
      description: application.reviewMessage ?? 'The review team requested more information.',
      at: application.updatedAt.toISOString(),
    });
  }

  if (application.decisionAt !== null) {
    timeline.push({
      status: application.status === 'APPROVED' ? 'APPROVED' : 'REJECTED',
      label: application.status === 'APPROVED' ? 'Application approved' : 'Application decision',
      description:
        application.reviewMessage ??
        (application.status === 'APPROVED'
          ? 'Your institution tenant has been provisioned.'
          : 'The platform team has recorded a decision.'),
      at: application.decisionAt.toISOString(),
    });
  }

  return timeline;
}

export async function getPublicApplicationStatus(
  reference: string,
): Promise<InstitutionApplicationStatusDto> {
  const application = await prisma.institutionApplication.findUnique({
    where: { reference: reference.trim().toUpperCase() },
    include: {
      documents: { select: { id: true } },
    },
  });

  if (application === null) {
    throw new NotFoundError('No institution application was found with this reference.');
  }

  return {
    reference: application.reference,
    status: application.status,
    institutionName: application.institutionName,
    submittedAt: application.submittedAt?.toISOString() ?? null,
    updatedAt: application.updatedAt.toISOString(),
    decisionAt: application.decisionAt?.toISOString() ?? null,
    reviewMessage: application.reviewMessage,
    emailVerified: application.emailVerifiedAt !== null,
    documentsCount: application.documents.length,
    timeline: buildTimeline(application),
  };
}

export async function listApplicationsForReview(
  query: InstitutionApplicationFilterQuery,
): Promise<{
  items: InstitutionApplicationSummaryDto[];
  total: number;
  page: number;
  limit: number;
}> {
  const where: Prisma.InstitutionApplicationWhereInput = {
    status:
      query.status !== undefined
        ? VISIBLE_STATUSES.includes(query.status)
          ? query.status
          : { in: [] }
        : { in: VISIBLE_STATUSES },
    ...(query.search !== undefined
      ? {
          OR: [
            { institutionName: { contains: query.search, mode: 'insensitive' } },
            { reference: { contains: query.search, mode: 'insensitive' } },
            { adminEmail: { contains: query.search, mode: 'insensitive' } },
            { adminFirstName: { contains: query.search, mode: 'insensitive' } },
            { adminLastName: { contains: query.search, mode: 'insensitive' } },
            { contactEmail: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [total, applications] = await Promise.all([
    prisma.institutionApplication.count({ where }),
    prisma.institutionApplication.findMany({
      where,
      include: { _count: { select: { documents: true } } },
      orderBy: [{ submittedAt: 'desc' }, { createdAt: 'desc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);

  return {
    items: applications.map(toSummaryDto),
    total,
    page: query.page,
    limit: query.limit,
  };
}

export async function getApplicationForReview(id: string): Promise<InstitutionApplicationDto> {
  const application = await prisma.institutionApplication.findUnique({
    where: { id },
    include: { documents: { orderBy: { uploadedAt: 'asc' } } },
  });
  if (application === null || !VISIBLE_STATUSES.includes(application.status)) {
    throw new NotFoundError('Institution application not found.');
  }
  return toApplicationDto(application);
}

export async function getApplicationDocumentForDownload(
  id: string,
  documentId: string,
): Promise<{
  document: InstitutionApplicationDocument;
  buffer: Buffer;
}> {
  const application = await prisma.institutionApplication.findUnique({
    where: { id },
    select: { id: true, status: true },
  });
  if (application === null || !VISIBLE_STATUSES.includes(application.status)) {
    throw new NotFoundError('Institution application not found.');
  }

  const document = await prisma.institutionApplicationDocument.findFirst({
    where: { id: documentId, applicationId: id },
  });
  if (document === null) {
    throw new NotFoundError('Document not found.');
  }
  const buffer = await readInstitutionDocument(document.storageKey);
  return { document, buffer };
}

export async function startReview(
  id: string,
  actorId: string,
  ipAddress: string | null,
): Promise<InstitutionApplicationDto> {
  const application = await prisma.institutionApplication.findUnique({ where: { id } });
  if (application === null) {
    throw new NotFoundError('Institution application not found.');
  }
  if (application.status === 'UNDER_REVIEW') {
    return getApplicationForReview(id);
  }
  if (application.status !== 'SUBMITTED') {
    throw new ConflictError('Only submitted applications can enter review.');
  }

  const updated = await prisma.institutionApplication.update({
    where: { id },
    data: {
      status: 'UNDER_REVIEW',
      underReviewAt: new Date(),
      reviewedByUserId: actorId,
    },
    include: { documents: { orderBy: { uploadedAt: 'asc' } } },
  });

  await recordAuditEvent({
    schoolId: null,
    actorId,
    action: AUDIT_ACTIONS.INSTITUTION_APPLICATION_UNDER_REVIEW,
    entityType: 'InstitutionApplication',
    entityId: updated.id,
    delta: { reference: updated.reference },
    ipAddress,
  });

  return toApplicationDto(updated);
}

function assertReviewable(application: InstitutionApplication): void {
  if (!REVIEWABLE_STATUSES.includes(application.status)) {
    throw new ConflictError('This application is not currently in a reviewable state.');
  }
  if (application.emailVerifiedAt === null) {
    throw new ConflictError('The administrator email must be verified before review decisions.');
  }
}

async function sendDecisionEmail(
  application: ApplicationWithDocuments,
  type: 'INFO_REQUIRED' | 'APPROVED' | 'REJECTED',
  message: string | null,
  actionUrlOverride?: string,
): Promise<void> {
  if (application.adminEmail === null) {
    return;
  }
  const actionUrl =
    actionUrlOverride ??
    (type === 'APPROVED'
      ? appendPath('/login')
      : appendPath(`/register/status/${application.reference}`));

  await dispatchInstitutionEmail({
    type,
    recipientEmail: application.adminEmail,
    recipientName:
      [application.adminFirstName, application.adminLastName].filter(Boolean).join(' ') || null,
    institutionName: application.institutionName,
    reference: application.reference,
    actionUrl,
    message,
  });
}

export async function requestAdditionalInformation(
  id: string,
  input: RequestInstitutionInformationInput,
  actorId: string,
  ipAddress: string | null,
): Promise<InstitutionApplicationDto> {
  const application = await prisma.institutionApplication.findUnique({
    where: { id },
    include: { documents: { orderBy: { uploadedAt: 'asc' } } },
  });
  if (application === null) {
    throw new NotFoundError('Institution application not found.');
  }
  assertReviewable(application);

  // Rotate the private draft token so the applicant can securely resume the
  // application from the emailed action link, even on a different device.
  const resumeToken = generateToken();
  const result = await prisma.$transaction(async (tx) => {
    const updatedApplication = await tx.institutionApplication.update({
      where: { id },
      data: {
        status: 'ADDITIONAL_INFORMATION_REQUIRED',
        reviewMessage: input.message.trim(),
        reviewedByUserId: actorId,
        decisionAt: null,
        draftTokenHash: resumeToken.tokenHash,
        draftTokenExpiresAt: new Date(Date.now() + DRAFT_TTL_DAYS * 24 * 3600 * 1000),
      },
      include: { documents: { orderBy: { uploadedAt: 'asc' } } },
    });
    return updatedApplication;
  });

  const updated = result;
  const resumeUrl = appendPath(
    `/register?ref=${encodeURIComponent(updated.reference)}&token=${encodeURIComponent(resumeToken.rawToken)}`,
  );

  await sendDecisionEmail(updated, 'INFO_REQUIRED', updated.reviewMessage, resumeUrl);
  await recordAuditEvent({
    schoolId: null,
    actorId,
    action: AUDIT_ACTIONS.INSTITUTION_APPLICATION_INFO_REQUESTED,
    entityType: 'InstitutionApplication',
    entityId: updated.id,
    delta: { reference: updated.reference },
    ipAddress,
  });

  return toApplicationDto(updated);
}

export async function rejectApplication(
  id: string,
  input: RejectInstitutionApplicationInput,
  actorId: string,
  ipAddress: string | null,
): Promise<InstitutionApplicationDto> {
  const application = await prisma.institutionApplication.findUnique({
    where: { id },
    include: { documents: { orderBy: { uploadedAt: 'asc' } } },
  });
  if (application === null) {
    throw new NotFoundError('Institution application not found.');
  }
  assertReviewable(application);

  const now = new Date();
  const updated = await prisma.institutionApplication.update({
    where: { id },
    data: {
      status: 'REJECTED',
      reviewMessage: input.reason.trim(),
      decisionAt: now,
      reviewedByUserId: actorId,
    },
    include: { documents: { orderBy: { uploadedAt: 'asc' } } },
  });

  await sendDecisionEmail(updated, 'REJECTED', updated.reviewMessage);
  await recordAuditEvent({
    schoolId: null,
    actorId,
    action: AUDIT_ACTIONS.INSTITUTION_APPLICATION_REJECTED,
    entityType: 'InstitutionApplication',
    entityId: updated.id,
    delta: { reference: updated.reference },
    ipAddress,
  });

  return toApplicationDto(updated);
}

async function allocateSchoolIdentifiers(
  tx: Prisma.TransactionClient,
  institutionName: string,
  providedCode: string | undefined,
  providedSubdomain: string | undefined,
): Promise<{ code: string; subdomain: string }> {
  let code: string;
  if (providedCode !== undefined) {
    const existingByCode = await tx.school.findUnique({ where: { code: providedCode } });
    if (existingByCode !== null) {
      throw new ConflictError(`The school code "${providedCode}" is already in use.`);
    }
    code = providedCode;
  } else {
    const base =
      slugifyInstitutionName(institutionName).replace(/-/g, '').toUpperCase().slice(0, 10) ||
      'INST';
    code = `${base}-${randomSegment(4)}`;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const existing = await tx.school.findUnique({ where: { code } });
      if (existing === null) break;
      code = `${base}-${randomSegment(4)}`;
    }
  }

  let subdomain: string;
  if (providedSubdomain !== undefined) {
    const existingBySubdomain = await tx.school.findUnique({
      where: { subdomain: providedSubdomain },
    });
    if (existingBySubdomain !== null) {
      throw new ConflictError(`The subdomain "${providedSubdomain}" is already in use.`);
    }
    subdomain = providedSubdomain;
  } else {
    const base = slugifyInstitutionName(institutionName);
    subdomain = base;
    for (let attempt = 1; attempt <= 30; attempt += 1) {
      const existing = await tx.school.findUnique({ where: { subdomain } });
      if (existing === null) break;
      subdomain = `${base}-${attempt + 1}`.slice(0, 64);
    }
  }

  return { code, subdomain };
}

export async function approveApplication(
  id: string,
  input: ApproveInstitutionApplicationInput,
  actorId: string,
  ipAddress: string | null,
): Promise<ApproveInstitutionApplicationResultDto> {
  const application = await prisma.institutionApplication.findUnique({
    where: { id },
    include: { documents: { orderBy: { uploadedAt: 'asc' } } },
  });
  if (application === null) {
    throw new NotFoundError('Institution application not found.');
  }
  assertReviewable(application);

  if (application.adminEmail === null) {
    throw new ConflictError('The application does not contain an administrator email.');
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: application.adminEmail.toLowerCase().trim() },
    select: { id: true },
  });
  if (existingUser !== null) {
    throw new ConflictError(
      'A platform user already exists with this administrator email. Resolve the conflict before approval.',
    );
  }

  const provisioned = await prisma.$transaction(async (tx) => {
    const identifiers = await allocateSchoolIdentifiers(
      tx,
      application.institutionName,
      input.code,
      input.subdomain,
    );

    const school = await tx.school.create({
      data: {
        name: application.institutionName,
        code: identifiers.code,
        subdomain: identifiers.subdomain,
        contactEmail:
          application.contactEmail ?? application.adminEmail ?? 'contact@institution.example',
        status: 'ACTIVE',
      },
    });

    const placeholderHash = `!INVITED_PENDING_ACTIVATION_${crypto.randomBytes(16).toString('hex')}`;
    const adminUser = await tx.user.create({
      data: {
        schoolId: school.id,
        email: application.adminEmail!.toLowerCase().trim(),
        role: 'SCHOOL_ADMIN',
        status: 'INACTIVE',
        passwordHash: placeholderHash,
      },
    });

    const invitation = await createInvitation({
      tx,
      schoolId: school.id,
      userId: adminUser.id,
      email: adminUser.email,
      role: 'SCHOOL_ADMIN',
      invitedByUserId: actorId,
      recipientName:
        [application.adminFirstName, application.adminLastName].filter(Boolean).join(' ') || null,
    });

    const updatedApplication = await tx.institutionApplication.update({
      where: { id: application.id },
      data: {
        status: 'APPROVED',
        decisionAt: new Date(),
        reviewedByUserId: actorId,
        reviewMessage: input.message ?? null,
        schoolId: school.id,
        adminUserId: adminUser.id,
      },
      include: { documents: { orderBy: { uploadedAt: 'asc' } } },
    });

    return { school, adminUser, invitation, updatedApplication };
  });

  const dispatchResult = await dispatchInvitationEmailSafely(
    provisioned.invitation.invitation.id,
    provisioned.invitation.rawToken,
    provisioned.invitation.invitationUrl,
    provisioned.adminUser.email,
    [application.adminFirstName, application.adminLastName].filter(Boolean).join(' ') || null,
    provisioned.school.id,
    provisioned.school.name,
    new Date(provisioned.invitation.invitation.expiresAt),
  );

  await recordAuditEvent({
    schoolId: provisioned.school.id,
    actorId,
    action: AUDIT_ACTIONS.PLATFORM_TENANT_PROVISIONED,
    entityType: 'School',
    entityId: provisioned.school.id,
    delta: {
      code: provisioned.school.code,
      subdomain: provisioned.school.subdomain,
      applicationReference: application.reference,
    },
    ipAddress,
  });

  await recordAuditEvent({
    schoolId: provisioned.school.id,
    actorId,
    action: AUDIT_ACTIONS.INSTITUTION_APPLICATION_APPROVED,
    entityType: 'InstitutionApplication',
    entityId: application.id,
    delta: {
      reference: application.reference,
      schoolId: provisioned.school.id,
      adminUserId: provisioned.adminUser.id,
    },
    ipAddress,
  });

  await sendDecisionEmail(
    provisioned.updatedApplication,
    'APPROVED',
    input.message ??
      'Your institution tenant has been provisioned and your administrator invitation is on its way.',
  );

  return {
    application: toApplicationDto(provisioned.updatedApplication),
    schoolId: provisioned.school.id,
    adminUserId: provisioned.adminUser.id,
    invitationId: provisioned.invitation.invitation.id,
    invitationUrl: provisioned.invitation.invitationUrl,
    emailDelivered: dispatchResult.delivered,
    emailError: dispatchResult.error ?? null,
  };
}

async function dispatchInvitationEmailSafely(
  invitationId: string,
  rawToken: string,
  invitationUrl: string,
  recipientEmail: string,
  recipientName: string | null,
  schoolId: string,
  schoolName: string,
  expiresAt: Date,
): Promise<{ delivered: boolean; error?: string }> {
  return dispatchInvitationEmail({
    invitationId,
    rawToken,
    invitationUrl,
    recipientEmail,
    recipientName,
    role: 'SCHOOL_ADMIN',
    schoolId,
    schoolName,
    expiresAt,
    type: 'INVITATION_INITIAL',
  });
}
