import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { InstitutionApplicationDto } from '@fsd-sdg4/contracts';
import {
  buildApplicationPatch,
  buildSubmitPayload,
  clearStoredDraft,
  DRAFT_STORAGE_KEY,
  EMPTY_REGISTRATION_FORM,
  LAST_REFERENCE_KEY,
  loadRememberedReference,
  loadStoredDraft,
  mapApplicationToForm,
  rememberReference,
  saveStoredDraft,
  validateRegistrationStep,
  type RegistrationFormState,
} from './wizardState';

const COMPLETE_FORM: RegistrationFormState = {
  institutionName: 'Synthetic Learning Academy',
  institutionType: 'K12_SCHOOL',
  affiliationBoard: 'Synthetic National Board',
  establishedYear: '2011',
  websiteUrl: 'https://synthetic.example.test',
  institutionDescription: 'Synthetic institution used by automated tests. No real PII.',
  addressLine1: '42 Synthetic Crescent',
  addressLine2: '',
  city: 'Testville',
  stateRegion: 'Testshire',
  postalCode: '000421',
  country: 'Testland',
  contactPhone: '+1 555 010 4242',
  contactEmail: 'office@synthetic.example.test',
  adminFirstName: 'Priya',
  adminLastName: 'Nandakumar',
  adminEmail: 'registrar@synthetic.example.test',
  adminPhone: '+1 555 010 7788',
  adminDesignation: 'Head of School',
};

function buildApplication(
  overrides: Partial<InstitutionApplicationDto> = {},
): InstitutionApplicationDto {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    reference: 'EDV-2026-AB12CD34',
    status: 'DRAFT',
    institutionName: 'Synthetic Learning Academy',
    institutionType: null,
    affiliationBoard: null,
    establishedYear: null,
    websiteUrl: null,
    institutionDescription: null,
    addressLine1: null,
    addressLine2: null,
    city: null,
    stateRegion: null,
    postalCode: null,
    country: null,
    contactPhone: null,
    contactEmail: null,
    adminFirstName: null,
    adminLastName: null,
    adminEmail: null,
    adminPhone: null,
    adminDesignation: null,
    emailVerified: false,
    emailVerifiedAt: null,
    verificationEmailSentAt: null,
    submittedAt: null,
    underReviewAt: null,
    decisionAt: null,
    reviewMessage: null,
    lastAutosavedAt: null,
    schoolId: null,
    adminUserId: null,
    createdAt: '2026-12-06T10:00:00.000Z',
    updatedAt: '2026-12-06T10:00:00.000Z',
    documents: [],
    ...overrides,
  };
}

beforeEach(() => {
  window.localStorage.clear();
});

describe('validateRegistrationStep', () => {
  it('reports the institution name when the profile step is empty', () => {
    const errors = validateRegistrationStep(0, EMPTY_REGISTRATION_FORM, 0);
    expect(errors['institutionName']).toBeDefined();
    expect(errors['institutionType']).toBeDefined();
  });

  it('accepts a complete profile step', () => {
    expect(validateRegistrationStep(0, COMPLETE_FORM, 0)).toEqual({});
  });

  it('requires an email-shaped contact address on the location step', () => {
    const errors = validateRegistrationStep(
      1,
      { ...COMPLETE_FORM, contactEmail: 'not-an-email' },
      0,
    );
    expect(errors['contactEmail']).toBeDefined();
  });

  it('requires an administrator email on the administrator step', () => {
    const errors = validateRegistrationStep(2, { ...COMPLETE_FORM, adminEmail: '' }, 0);
    expect(errors['adminEmail']).toBeDefined();
  });

  it('requires at least one document before leaving the document step', () => {
    expect(validateRegistrationStep(3, COMPLETE_FORM, 0)['documents']).toBeDefined();
    expect(validateRegistrationStep(3, COMPLETE_FORM, 1)).toEqual({});
  });
});

describe('buildApplicationPatch', () => {
  it('omits blank optional values instead of sending empty strings', () => {
    const patch = buildApplicationPatch({
      ...COMPLETE_FORM,
      affiliationBoard: '   ',
      websiteUrl: '',
      adminPhone: '',
    });

    expect(patch).not.toHaveProperty('affiliationBoard');
    expect(patch).not.toHaveProperty('websiteUrl');
    expect(patch).not.toHaveProperty('adminPhone');
    expect(patch['addressLine1']).toBe('42 Synthetic Crescent');
  });

  it('coerces the established year to a number', () => {
    expect(buildApplicationPatch(COMPLETE_FORM)['establishedYear']).toBe(2011);
  });
});

describe('buildSubmitPayload', () => {
  it('carries the explicit acceptances and trims required fields', () => {
    const payload = buildSubmitPayload(
      { ...COMPLETE_FORM, institutionName: '  Synthetic Learning Academy  ' },
      true,
      true,
    );

    expect(payload.institutionName).toBe('Synthetic Learning Academy');
    expect(payload.termsAccepted).toBe(true);
    expect(payload.declarationAccepted).toBe(true);
    expect(payload.addressLine2).toBeUndefined();
  });
});

describe('draft persistence', () => {
  const draft = {
    reference: 'EDV-2026-AB12CD34',
    draftToken: 'synthetic-draft-token',
    form: { ...COMPLETE_FORM, city: 'Testville' },
    step: 2,
    status: 'DRAFT' as const,
    savedAt: '2026-12-06T10:00:00.000Z',
  };

  it('round-trips a saved draft and backfills missing form fields', () => {
    saveStoredDraft(draft);
    const restored = loadStoredDraft();

    expect(restored).not.toBeNull();
    expect(restored?.reference).toBe(draft.reference);
    expect(restored?.step).toBe(2);
    expect(restored?.form.city).toBe('Testville');
    expect(restored?.form.addressLine1).toBe(COMPLETE_FORM.addressLine1);
  });

  it('ignores malformed stored drafts', () => {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, '{"reference":5}');
    expect(loadStoredDraft()).toBeNull();
  });

  it('clears the stored draft', () => {
    saveStoredDraft(draft);
    clearStoredDraft();
    expect(window.localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
  });

  it('remembers the last application reference', () => {
    rememberReference('EDV-2026-AB12CD34');
    expect(loadRememberedReference()).toBe('EDV-2026-AB12CD34');
    expect(window.localStorage.getItem(LAST_REFERENCE_KEY)).toBe('EDV-2026-AB12CD34');
  });
});

describe('mapApplicationToForm', () => {
  it('converts null server fields into empty strings', () => {
    const form = mapApplicationToForm(buildApplication());

    expect(form.institutionType).toBe('');
    expect(form.establishedYear).toBe('');
    expect(form.adminEmail).toBe('');
    expect(form.institutionName).toBe('Synthetic Learning Academy');
  });

  it('stringifies a populated established year', () => {
    const form = mapApplicationToForm(buildApplication({ establishedYear: 1998 }));
    expect(form.establishedYear).toBe('1998');
  });
});

describe('wizard state guards', () => {
  it('does not touch storage when localStorage throws', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    expect(() =>
      saveStoredDraft({
        reference: 'EDV-2026-AB12CD34',
        draftToken: 'token',
        form: EMPTY_REGISTRATION_FORM,
        step: 0,
        status: 'DRAFT',
        savedAt: '2026-12-06T10:00:00.000Z',
      }),
    ).not.toThrow();

    spy.mockRestore();
  });
});
