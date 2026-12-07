import type {
  InstitutionApplicationStatus,
  InstitutionDocumentType,
  InstitutionType,
} from '@fsd-sdg4/contracts';

export const INSTITUTION_TYPE_LABELS: Record<InstitutionType, string> = {
  K12_SCHOOL: 'K–12 school',
  HIGHER_EDUCATION: 'Higher education institution',
  VOCATIONAL_TRAINING: 'Vocational / technical training',
  EARLY_CHILDHOOD: 'Early childhood centre',
  OTHER: 'Other learning institution',
};

export const INSTITUTION_TYPE_OPTIONS = (
  Object.entries(INSTITUTION_TYPE_LABELS) as [InstitutionType, string][]
).map(([value, label]) => ({ value, label }));

export const DOCUMENT_TYPE_LABELS: Record<InstitutionDocumentType, string> = {
  REGISTRATION_CERTIFICATE: 'Institution registration certificate',
  ACCREDITATION_CERTIFICATE: 'Accreditation certificate',
  GOVERNMENT_ID: 'Government authorisation / ID',
  TAX_CLEARANCE: 'Tax clearance certificate',
  OTHER: 'Supporting document',
};

export const DOCUMENT_TYPE_OPTIONS = (
  Object.entries(DOCUMENT_TYPE_LABELS) as [InstitutionDocumentType, string][]
).map(([value, label]) => ({ value, label }));

export interface StatusMeta {
  label: string;
  tone: 'pending' | 'progress' | 'success' | 'danger';
  description: string;
}

export const APPLICATION_STATUS_META: Record<InstitutionApplicationStatus, StatusMeta> = {
  DRAFT: {
    label: 'Draft',
    tone: 'pending',
    description: 'Your application is still being prepared and has not been submitted.',
  },
  EMAIL_VERIFICATION_PENDING: {
    label: 'Verify email',
    tone: 'pending',
    description: 'Open the verification link sent to the administrator email to submit.',
  },
  SUBMITTED: {
    label: 'Submitted',
    tone: 'progress',
    description: 'Your verified application is waiting in the platform review queue.',
  },
  UNDER_REVIEW: {
    label: 'Under review',
    tone: 'progress',
    description: 'The EDVARQ platform team is reviewing your institution details.',
  },
  ADDITIONAL_INFORMATION_REQUIRED: {
    label: 'Information needed',
    tone: 'pending',
    description: 'The review team needs more detail before a final decision.',
  },
  APPROVED: {
    label: 'Approved',
    tone: 'success',
    description: 'Your institution tenant has been provisioned and the admin invite sent.',
  },
  REJECTED: {
    label: 'Not approved',
    tone: 'danger',
    description: 'The platform team was unable to approve this application.',
  },
};

export const EDITABLE_STATUSES: InstitutionApplicationStatus[] = [
  'DRAFT',
  'EMAIL_VERIFICATION_PENDING',
  'ADDITIONAL_INFORMATION_REQUIRED',
];

export function formatDateTime(value: string | null | undefined): string {
  if (value === null || value === undefined || value.length === 0) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
