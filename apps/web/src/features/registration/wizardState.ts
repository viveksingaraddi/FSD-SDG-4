import type {
  InstitutionApplicationDto,
  InstitutionApplicationStatus,
  InstitutionType,
} from '@fsd-sdg4/contracts';
import type {
  SubmitInstitutionApplicationInput,
  UpdateInstitutionApplicationInput,
} from '@fsd-sdg4/validation';
import {
  institutionAdministratorStepSchema,
  institutionLocationStepSchema,
  institutionProfileStepSchema,
} from '@fsd-sdg4/validation';

export interface RegistrationFormState {
  institutionName: string;
  institutionType: InstitutionType | '';
  affiliationBoard: string;
  establishedYear: string;
  websiteUrl: string;
  institutionDescription: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  stateRegion: string;
  postalCode: string;
  country: string;
  contactPhone: string;
  contactEmail: string;
  adminFirstName: string;
  adminLastName: string;
  adminEmail: string;
  adminPhone: string;
  adminDesignation: string;
}

export const EMPTY_REGISTRATION_FORM: RegistrationFormState = {
  institutionName: '',
  institutionType: '',
  affiliationBoard: '',
  establishedYear: '',
  websiteUrl: '',
  institutionDescription: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  stateRegion: '',
  postalCode: '',
  country: '',
  contactPhone: '',
  contactEmail: '',
  adminFirstName: '',
  adminLastName: '',
  adminEmail: '',
  adminPhone: '',
  adminDesignation: '',
};

export interface RegistrationStepDefinition {
  id: string;
  shortLabel: string;
  title: string;
  description: string;
}

export const REGISTRATION_STEPS: RegistrationStepDefinition[] = [
  {
    id: 'profile',
    shortLabel: 'Institution',
    title: 'Institution profile',
    description: 'Tell us who you are and what kind of learning community you serve.',
  },
  {
    id: 'location',
    shortLabel: 'Location',
    title: 'Location & contact',
    description: 'Where is your institution based, and how should we reach the campus office?',
  },
  {
    id: 'administrator',
    shortLabel: 'Administrator',
    title: 'Lead administrator',
    description: 'The verified administrator receives the invitation to activate your tenant.',
  },
  {
    id: 'verification',
    shortLabel: 'Documents',
    title: 'Verification & documents',
    description: 'Upload evidence that your institution is registered and authorised to operate.',
  },
  {
    id: 'review',
    shortLabel: 'Review',
    title: 'Review & submit',
    description: 'Confirm every detail before the platform team begins its review.',
  },
];

export const DRAFT_STORAGE_KEY = 'edvarq.registration.draft.v1';
export const LAST_REFERENCE_KEY = 'edvarq.registration.lastReference.v1';

export interface StoredRegistrationDraft {
  reference: string;
  draftToken: string;
  form: RegistrationFormState;
  step: number;
  status: InstitutionApplicationStatus;
  savedAt: string;
}

export function loadStoredDraft(): StoredRegistrationDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw) as Partial<StoredRegistrationDraft>;
    if (
      typeof parsed.reference !== 'string' ||
      typeof parsed.draftToken !== 'string' ||
      parsed.form === undefined
    ) {
      return null;
    }
    return {
      reference: parsed.reference,
      draftToken: parsed.draftToken,
      form: { ...EMPTY_REGISTRATION_FORM, ...parsed.form },
      step: typeof parsed.step === 'number' ? parsed.step : 0,
      status: parsed.status ?? 'DRAFT',
      savedAt: parsed.savedAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveStoredDraft(draft: StoredRegistrationDraft): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Storage can be unavailable in private mode; the server draft still works.
  }
}

export function clearStoredDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage failures.
  }
}

export function rememberReference(reference: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LAST_REFERENCE_KEY, reference);
  } catch {
    // Ignore storage failures.
  }
}

export function loadRememberedReference(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(LAST_REFERENCE_KEY);
  } catch {
    return null;
  }
}

export function mapApplicationToForm(
  application: InstitutionApplicationDto,
): RegistrationFormState {
  return {
    institutionName: application.institutionName,
    institutionType: application.institutionType ?? '',
    affiliationBoard: application.affiliationBoard ?? '',
    establishedYear:
      application.establishedYear === null ? '' : String(application.establishedYear),
    websiteUrl: application.websiteUrl ?? '',
    institutionDescription: application.institutionDescription ?? '',
    addressLine1: application.addressLine1 ?? '',
    addressLine2: application.addressLine2 ?? '',
    city: application.city ?? '',
    stateRegion: application.stateRegion ?? '',
    postalCode: application.postalCode ?? '',
    country: application.country ?? '',
    contactPhone: application.contactPhone ?? '',
    contactEmail: application.contactEmail ?? '',
    adminFirstName: application.adminFirstName ?? '',
    adminLastName: application.adminLastName ?? '',
    adminEmail: application.adminEmail ?? '',
    adminPhone: application.adminPhone ?? '',
    adminDesignation: application.adminDesignation ?? '',
  };
}

export type FieldErrorMap = Record<string, string>;

function issuesToErrorMap(
  issues: { path: readonly PropertyKey[]; message: string }[],
): FieldErrorMap {
  const errors: FieldErrorMap = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? 'form');
    if (errors[key] === undefined) {
      errors[key] = issue.message;
    }
  }
  return errors;
}

export function validateRegistrationStep(
  step: number,
  form: RegistrationFormState,
  documentCount: number,
): FieldErrorMap {
  if (step === 0) {
    const result = institutionProfileStepSchema.safeParse({
      institutionName: form.institutionName,
      institutionType: form.institutionType,
      affiliationBoard: form.affiliationBoard,
      establishedYear: form.establishedYear,
      websiteUrl: form.websiteUrl,
      institutionDescription: form.institutionDescription,
    });
    return result.success ? {} : issuesToErrorMap(result.error.issues);
  }

  if (step === 1) {
    const result = institutionLocationStepSchema.safeParse({
      addressLine1: form.addressLine1,
      addressLine2: form.addressLine2,
      city: form.city,
      stateRegion: form.stateRegion,
      postalCode: form.postalCode,
      country: form.country,
      contactPhone: form.contactPhone,
      contactEmail: form.contactEmail,
    });
    return result.success ? {} : issuesToErrorMap(result.error.issues);
  }

  if (step === 2) {
    const result = institutionAdministratorStepSchema.safeParse({
      adminFirstName: form.adminFirstName,
      adminLastName: form.adminLastName,
      adminEmail: form.adminEmail,
      adminPhone: form.adminPhone,
      adminDesignation: form.adminDesignation,
    });
    return result.success ? {} : issuesToErrorMap(result.error.issues);
  }

  if (step === 3 && documentCount === 0) {
    return {
      documents: 'Upload at least one registration or accreditation document to continue.',
    };
  }

  return {};
}

function optional(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function buildApplicationPatch(
  form: RegistrationFormState,
): UpdateInstitutionApplicationInput {
  return {
    ...(optional(form.institutionName) !== undefined
      ? { institutionName: form.institutionName.trim() }
      : {}),
    ...(optional(form.institutionType) !== undefined
      ? { institutionType: form.institutionType as InstitutionType }
      : {}),
    ...(optional(form.affiliationBoard) !== undefined
      ? { affiliationBoard: form.affiliationBoard.trim() }
      : {}),
    ...(optional(form.establishedYear) !== undefined
      ? { establishedYear: Number(form.establishedYear) }
      : {}),
    ...(optional(form.websiteUrl) !== undefined ? { websiteUrl: form.websiteUrl.trim() } : {}),
    ...(optional(form.institutionDescription) !== undefined
      ? { institutionDescription: form.institutionDescription.trim() }
      : {}),
    ...(optional(form.addressLine1) !== undefined
      ? { addressLine1: form.addressLine1.trim() }
      : {}),
    ...(optional(form.addressLine2) !== undefined
      ? { addressLine2: form.addressLine2.trim() }
      : {}),
    ...(optional(form.city) !== undefined ? { city: form.city.trim() } : {}),
    ...(optional(form.stateRegion) !== undefined ? { stateRegion: form.stateRegion.trim() } : {}),
    ...(optional(form.postalCode) !== undefined ? { postalCode: form.postalCode.trim() } : {}),
    ...(optional(form.country) !== undefined ? { country: form.country.trim() } : {}),
    ...(optional(form.contactPhone) !== undefined
      ? { contactPhone: form.contactPhone.trim() }
      : {}),
    ...(optional(form.contactEmail) !== undefined
      ? { contactEmail: form.contactEmail.trim() }
      : {}),
    ...(optional(form.adminFirstName) !== undefined
      ? { adminFirstName: form.adminFirstName.trim() }
      : {}),
    ...(optional(form.adminLastName) !== undefined
      ? { adminLastName: form.adminLastName.trim() }
      : {}),
    ...(optional(form.adminEmail) !== undefined ? { adminEmail: form.adminEmail.trim() } : {}),
    ...(optional(form.adminPhone) !== undefined ? { adminPhone: form.adminPhone.trim() } : {}),
    ...(optional(form.adminDesignation) !== undefined
      ? { adminDesignation: form.adminDesignation.trim() }
      : {}),
  };
}

export function buildSubmitPayload(
  form: RegistrationFormState,
  termsAccepted: boolean,
  declarationAccepted: boolean,
): SubmitInstitutionApplicationInput {
  return {
    institutionName: form.institutionName.trim(),
    institutionType: form.institutionType as InstitutionType,
    affiliationBoard: optional(form.affiliationBoard),
    establishedYear:
      optional(form.establishedYear) !== undefined ? Number(form.establishedYear) : undefined,
    websiteUrl: optional(form.websiteUrl),
    institutionDescription: optional(form.institutionDescription),
    addressLine1: form.addressLine1.trim(),
    addressLine2: optional(form.addressLine2),
    city: form.city.trim(),
    stateRegion: form.stateRegion.trim(),
    postalCode: form.postalCode.trim(),
    country: form.country.trim(),
    contactPhone: form.contactPhone.trim(),
    contactEmail: form.contactEmail.trim(),
    adminFirstName: form.adminFirstName.trim(),
    adminLastName: form.adminLastName.trim(),
    adminEmail: form.adminEmail.trim(),
    adminPhone: optional(form.adminPhone),
    adminDesignation: form.adminDesignation.trim(),
    termsAccepted: termsAccepted as true,
    declarationAccepted: declarationAccepted as true,
  };
}
