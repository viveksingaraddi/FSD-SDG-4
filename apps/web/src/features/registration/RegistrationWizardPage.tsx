import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  MailCheck,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  InstitutionApplicationDocumentDto,
  InstitutionApplicationStatus,
  InstitutionDocumentType,
  SubmitInstitutionApplicationResultDto,
} from '@fsd-sdg4/contracts';
import { ApiClientError } from '@/lib/apiClient';
import '@/styles/registration.css';
import {
  EMPTY_REGISTRATION_FORM,
  REGISTRATION_STEPS,
  buildApplicationPatch,
  buildSubmitPayload,
  clearStoredDraft,
  loadRememberedReference,
  loadStoredDraft,
  mapApplicationToForm,
  rememberReference,
  saveStoredDraft,
  validateRegistrationStep,
  type FieldErrorMap,
  type RegistrationFormState,
} from './wizardState';
import { EDITABLE_STATUSES, APPLICATION_STATUS_META } from './registrationLabels';
import {
  createInstitutionApplicationRequest,
  deleteInstitutionDocumentRequest,
  fetchInstitutionApplicationRequest,
  resendInstitutionVerificationRequest,
  submitInstitutionApplicationRequest,
  updateInstitutionApplicationRequest,
  uploadInstitutionDocumentRequest,
} from './registrationApi';
import { RegistrationProgress, RegistrationShowcase } from './components/RegistrationChrome';
import {
  AdministratorStep,
  LocationStep,
  ProfileStep,
  ReviewStep,
  VerificationStep,
} from './components/StepPanels';

const MAX_DOCUMENTS = 8;

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

function mapApiErrors(error: unknown): FieldErrorMap {
  if (error instanceof ApiClientError && error.errors !== undefined) {
    const map: FieldErrorMap = {};
    for (const fieldError of error.errors) {
      const key = fieldError.field.replace(/^(body|query|params)\./, '');
      if (map[key] === undefined) {
        map[key] = fieldError.message;
      }
    }
    return map;
  }
  return {};
}

function apiErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.detail;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}

export function RegistrationWizardPage() {
  const [searchParams] = useSearchParams();
  const storedDraft = useMemo(() => loadStoredDraft(), []);
  const rememberedReference = useMemo(() => loadRememberedReference(), []);

  const [form, setForm] = useState<RegistrationFormState>(
    storedDraft?.form ?? EMPTY_REGISTRATION_FORM,
  );
  const [step, setStep] = useState<number>(storedDraft?.step ?? 0);
  const [reference, setReference] = useState<string | null>(storedDraft?.reference ?? null);
  const [draftToken, setDraftToken] = useState<string | null>(storedDraft?.draftToken ?? null);
  const [status, setStatus] = useState<InstitutionApplicationStatus>(
    storedDraft?.status ?? 'DRAFT',
  );
  const [documents, setDocuments] = useState<InstitutionApplicationDocumentDto[]>([]);
  const [errors, setErrors] = useState<FieldErrorMap>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [hydrating, setHydrating] = useState<boolean>(
    Boolean(storedDraft ?? searchParams.get('ref')),
  );
  const [busy, setBusy] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | undefined>();
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [declarationAccepted, setDeclarationAccepted] = useState(false);
  const [submitted, setSubmitted] = useState<SubmitInstitutionApplicationResultDto | null>(null);
  const [copied, setCopied] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  const hydratedRef = useRef(false);

  // Hydrate from a secure resume link or the locally stored draft.
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;

    const paramRef = searchParams.get('ref');
    const paramToken = searchParams.get('token');
    const ref = paramRef ?? storedDraft?.reference ?? null;
    const token = paramToken ?? storedDraft?.draftToken ?? null;

    if (ref === null || token === null) {
      setHydrating(false);
      return;
    }

    let cancelled = false;
    const hydrate = async (): Promise<void> => {
      setHydrating(true);
      try {
        const application = await fetchInstitutionApplicationRequest(ref, token);
        if (cancelled) return;
        setReference(application.reference);
        setDraftToken(token);
        setStatus(application.status);
        setForm(mapApplicationToForm(application));
        setDocuments(application.documents);
        if (paramRef !== null) {
          setStep(0);
        }
        rememberReference(application.reference);
        saveStoredDraft({
          reference: application.reference,
          draftToken: token,
          form: mapApplicationToForm(application),
          step: storedDraft?.step ?? 0,
          status: application.status,
          savedAt: new Date().toISOString(),
        });
      } catch {
        if (cancelled) return;
        clearStoredDraft();
        setReference(null);
        setDraftToken(null);
        setStatus('DRAFT');
        setForm(EMPTY_REGISTRATION_FORM);
        setDocuments([]);
        setServerError(
          paramRef !== null
            ? 'This resume link is invalid or has expired. Start a new application or contact support.'
            : 'Your saved draft could not be restored. You can start a new application below.',
        );
      } finally {
        if (!cancelled) setHydrating(false);
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [searchParams, storedDraft]);

  // Keep the local draft snapshot current for offline recovery.
  useEffect(() => {
    if (reference === null || draftToken === null) return;
    if (!EDITABLE_STATUSES.includes(status)) return;
    saveStoredDraft({
      reference,
      draftToken,
      form,
      step,
      status,
      savedAt: new Date().toISOString(),
    });
  }, [form, step, reference, draftToken, status]);

  // Debounced server autosave once a draft exists.
  useEffect(() => {
    if (reference === null || draftToken === null) return;
    if (!EDITABLE_STATUSES.includes(status) || submitted !== null) return;
    if (step >= REGISTRATION_STEPS.length - 1) return;

    setSaveState('saving');
    const timer = window.setTimeout(async () => {
      try {
        await updateInstitutionApplicationRequest(
          reference,
          draftToken,
          buildApplicationPatch(form),
        );
        setSaveState('saved');
      } catch {
        setSaveState('error');
      }
    }, 1100);

    return () => window.clearTimeout(timer);
  }, [form, step, reference, draftToken, status, submitted]);

  const updateField = useCallback(
    <K extends keyof RegistrationFormState>(key: K, value: RegistrationFormState[K]) => {
      setForm((previous) => ({ ...previous, [key]: value }));
      setErrors((previous) => {
        if (previous[key] === undefined) return previous;
        const next = { ...previous };
        delete next[key];
        return next;
      });
      setServerError(null);
    },
    [],
  );

  const focusFirstError = (nextErrors: FieldErrorMap): void => {
    const firstKey = Object.keys(nextErrors)[0];
    if (firstKey === undefined) return;
    window.requestAnimationFrame(() => {
      const element = document.getElementById(firstKey);
      if (element instanceof HTMLElement) {
        element.focus();
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  };

  const persistDraft = async (currentReference: string, currentToken: string): Promise<void> => {
    const application = await updateInstitutionApplicationRequest(
      currentReference,
      currentToken,
      buildApplicationPatch(form),
    );
    setStatus(application.status);
    setDocuments(application.documents);
    setSaveState('saved');
    saveStoredDraft({
      reference: application.reference,
      draftToken: currentToken,
      form,
      step,
      status: application.status,
      savedAt: new Date().toISOString(),
    });
  };

  const handleNext = async (): Promise<void> => {
    const stepErrors = validateRegistrationStep(step, form, documents.length);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      setServerError('Please fix the highlighted fields before continuing.');
      focusFirstError(stepErrors);
      return;
    }

    setErrors({});
    setServerError(null);
    setBusy(true);

    try {
      let effectiveReference = reference;
      let effectiveToken = draftToken;

      if (effectiveReference === null || effectiveToken === null) {
        const created = await createInstitutionApplicationRequest(form.institutionName.trim());
        effectiveReference = created.reference;
        effectiveToken = created.draftToken;
        setReference(created.reference);
        setDraftToken(created.draftToken);
        setStatus('DRAFT');
        rememberReference(created.reference);
        const updated = await updateInstitutionApplicationRequest(
          created.reference,
          created.draftToken,
          buildApplicationPatch(form),
        );
        setDocuments(updated.documents);
        setStatus(updated.status);
      } else {
        await persistDraft(effectiveReference, effectiveToken);
      }

      const nextStep = Math.min(step + 1, REGISTRATION_STEPS.length - 1);
      setStep(nextStep);
      saveStoredDraft({
        reference: effectiveReference,
        draftToken: effectiveToken,
        form,
        step: nextStep,
        status,
        savedAt: new Date().toISOString(),
      });
      setSaveState('saved');
    } catch (error) {
      const apiErrors = mapApiErrors(error);
      if (Object.keys(apiErrors).length > 0) {
        setErrors(apiErrors);
        focusFirstError(apiErrors);
      }
      setServerError(apiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleBack = (): void => {
    setErrors({});
    setServerError(null);
    setStep((current) => Math.max(0, current - 1));
  };

  const handleUpload = async (file: File, documentType: InstitutionDocumentType): Promise<void> => {
    if (reference === null || draftToken === null) {
      setUploadError('Save your draft before uploading documents.');
      return;
    }
    if (documents.length >= MAX_DOCUMENTS) {
      setUploadError(`You can upload a maximum of ${MAX_DOCUMENTS} documents.`);
      return;
    }
    setUploadBusy(true);
    setUploadError(undefined);
    setErrors((previous) => {
      if (previous['documents'] === undefined) return previous;
      const next = { ...previous };
      delete next['documents'];
      return next;
    });
    try {
      const document = await uploadInstitutionDocumentRequest(
        reference,
        draftToken,
        file,
        documentType,
      );
      setDocuments((previous) => [...previous, document]);
      setSaveState('saved');
    } catch (error) {
      setUploadError(apiErrorMessage(error));
    } finally {
      setUploadBusy(false);
    }
  };

  const handleDeleteDocument = async (documentId: string): Promise<void> => {
    if (reference === null || draftToken === null) return;
    try {
      await deleteInstitutionDocumentRequest(reference, draftToken, documentId);
      setDocuments((previous) => previous.filter((document) => document.id !== documentId));
    } catch (error) {
      setUploadError(apiErrorMessage(error));
    }
  };

  const handleSubmit = async (): Promise<void> => {
    const allErrors: FieldErrorMap = {};
    for (let index = 0; index < REGISTRATION_STEPS.length - 1; index += 1) {
      Object.assign(allErrors, validateRegistrationStep(index, form, documents.length));
    }
    if (!declarationAccepted) {
      allErrors['declarationAccepted'] = 'Please confirm that the information is accurate.';
    }
    if (!termsAccepted) {
      allErrors['termsAccepted'] = 'Please accept the platform terms of service.';
    }

    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      setServerError('Please complete the required declarations and fix any highlighted details.');
      const firstKey = Object.keys(allErrors)[0];
      const stepForField = [
        'institutionName',
        'institutionType',
        'establishedYear',
        'websiteUrl',
        'institutionDescription',
        'affiliationBoard',
      ].includes(firstKey ?? '')
        ? 0
        : [
              'addressLine1',
              'city',
              'stateRegion',
              'postalCode',
              'country',
              'contactPhone',
              'contactEmail',
            ].includes(firstKey ?? '')
          ? 1
          : [
                'adminFirstName',
                'adminLastName',
                'adminEmail',
                'adminPhone',
                'adminDesignation',
              ].includes(firstKey ?? '')
            ? 2
            : 3;
      setStep(stepForField);
      focusFirstError(allErrors);
      return;
    }

    if (reference === null || draftToken === null) {
      setServerError('Your draft reference is missing. Please save the draft and try again.');
      return;
    }

    setBusy(true);
    setServerError(null);
    try {
      const result = await submitInstitutionApplicationRequest(
        reference,
        draftToken,
        buildSubmitPayload(form, termsAccepted, declarationAccepted),
      );
      setSubmitted(result);
      setStatus(result.status);
      rememberReference(result.reference);
      clearStoredDraft();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      const apiErrors = mapApiErrors(error);
      if (Object.keys(apiErrors).length > 0) {
        setErrors(apiErrors);
      }
      setServerError(apiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async (): Promise<void> => {
    if (reference === null || draftToken === null) return;
    setResending(true);
    setResendNotice(null);
    try {
      const result = await resendInstitutionVerificationRequest(reference, draftToken);
      const message = result.delivered
        ? 'A fresh verification email has been sent.'
        : 'We could not confirm delivery, but a fresh verification link was created. Please check your inbox shortly or contact support.';
      setResendNotice(
        result.verificationUrl !== undefined
          ? `${message} Development link: ${result.verificationUrl}`
          : message,
      );
      if (result.verificationUrl !== undefined) {
        const verificationUrl = result.verificationUrl;
        setSubmitted((previous) =>
          previous === null ? previous : { ...previous, verificationUrl },
        );
      }
    } catch (error) {
      setResendNotice(apiErrorMessage(error));
    } finally {
      setResending(false);
    }
  };

  const copyReference = async (): Promise<void> => {
    if (reference === null) return;
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  if (submitted !== null) {
    return (
      <RegistrationSuccess
        reference={reference ?? submitted.reference}
        result={submitted}
        adminEmail={form.adminEmail}
        copied={copied}
        onCopy={() => void copyReference()}
        onResend={() => void handleResend()}
        resending={resending}
        resendNotice={resendNotice}
      />
    );
  }

  if (!hydrating && reference !== null && !EDITABLE_STATUSES.includes(status)) {
    return (
      <div className="edv-registration-page">
        <div className="edv-reg-orb edv-reg-orb-a" aria-hidden="true" />
        <div className="edv-reg-shell">
          <RegistrationShowcase step={step} steps={REGISTRATION_STEPS} />
          <div className="edv-reg-card">
            <div className="edv-reg-card-body py-10 text-center">
              <span className="edv-reg-success-icon mx-auto">
                <ShieldCheck className="h-8 w-8" aria-hidden="true" />
              </span>
              <h2 className="edv-reg-step-title mt-4">This application is already in progress</h2>
              <p className="edv-reg-step-desc mx-auto max-w-md">
                {APPLICATION_STATUS_META[status].description}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link
                  to={`/register/status/${reference}`}
                  className="edv-reg-btn edv-reg-btn-primary"
                >
                  Track application status
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link to="/login" className="edv-reg-btn edv-reg-btn-ghost">
                  Back to sign in
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activeStep = REGISTRATION_STEPS[step] ?? REGISTRATION_STEPS[0]!;
  const isReviewStep = step === REGISTRATION_STEPS.length - 1;

  return (
    <div className="edv-registration-page">
      <div className="edv-reg-orb edv-reg-orb-a" aria-hidden="true" />
      <div className="edv-reg-orb edv-reg-orb-b" aria-hidden="true" />

      <div className="edv-reg-shell">
        <RegistrationShowcase step={step} steps={REGISTRATION_STEPS} />

        <main className="min-w-0" id="main-content">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--reg-muted)]">
            <Link
              to="/login"
              className="inline-flex min-h-[36px] items-center gap-1.5 font-semibold text-[var(--reg-ink-soft)] hover:text-[var(--reg-blue)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to sign in
            </Link>
            {rememberedReference !== null && reference === null ? (
              <Link
                to={`/register/status/${rememberedReference}`}
                className="font-semibold text-[var(--reg-blue)] hover:underline"
              >
                Track {rememberedReference}
              </Link>
            ) : null}
          </div>

          <div className="edv-reg-card">
            <div className="edv-reg-card-head">
              <RegistrationProgress
                step={step}
                steps={REGISTRATION_STEPS}
                completedSteps={step}
                saveState={saveState}
              />
            </div>

            <div className="edv-reg-card-body">
              {hydrating ? (
                <div className="space-y-4" role="status" aria-label="Restoring your application">
                  <div className="h-6 w-2/3 animate-pulse rounded-md bg-[#E8EEF9]" />
                  <div className="h-4 w-1/2 animate-pulse rounded-md bg-[#EEF3FB]" />
                  <div className="grid gap-3 sm:grid-cols-2">
                    {Array.from({ length: 4 }).map((_, index) => (
                      <div key={index} className="h-12 animate-pulse rounded-xl bg-[#EEF3FB]" />
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <div className="mb-4">
                    <p className="edv-reg-step-kicker">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      Step {step + 1} · {activeStep.shortLabel}
                    </p>
                    <h2 className="edv-reg-step-title">{activeStep.title}</h2>
                    <p className="edv-reg-step-desc">{activeStep.description}</p>
                    {reference !== null ? (
                      <p className="mt-2 text-[11.5px] font-semibold text-[var(--reg-muted)]">
                        Reference{' '}
                        <span className="font-mono tracking-[0.03em] text-[#173A8F]">
                          {reference}
                        </span>
                      </p>
                    ) : null}
                  </div>

                  {serverError !== null ? (
                    <div className="edv-reg-alert mb-4" data-tone="error">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <p className="m-0">{serverError}</p>
                    </div>
                  ) : null}

                  {step === 0 ? (
                    <ProfileStep form={form} errors={errors} updateField={updateField} />
                  ) : null}
                  {step === 1 ? (
                    <LocationStep form={form} errors={errors} updateField={updateField} />
                  ) : null}
                  {step === 2 ? (
                    <AdministratorStep form={form} errors={errors} updateField={updateField} />
                  ) : null}
                  {step === 3 ? (
                    <VerificationStep
                      form={form}
                      errors={errors}
                      updateField={updateField}
                      documents={documents}
                      documentError={errors['documents']}
                      uploadBusy={uploadBusy}
                      uploadError={uploadError}
                      onUpload={handleUpload}
                      onDeleteDocument={handleDeleteDocument}
                    />
                  ) : null}
                  {step === 4 ? (
                    <ReviewStep
                      form={form}
                      documents={documents}
                      reference={reference}
                      termsAccepted={termsAccepted}
                      declarationAccepted={declarationAccepted}
                      onTermsChange={(checked) => {
                        setTermsAccepted(checked);
                        setErrors((previous) => {
                          if (previous['termsAccepted'] === undefined) return previous;
                          const next = { ...previous };
                          delete next['termsAccepted'];
                          return next;
                        });
                      }}
                      onDeclarationChange={(checked) => {
                        setDeclarationAccepted(checked);
                        setErrors((previous) => {
                          if (previous['declarationAccepted'] === undefined) return previous;
                          const next = { ...previous };
                          delete next['declarationAccepted'];
                          return next;
                        });
                      }}
                      onEditStep={setStep}
                      errors={errors}
                    />
                  ) : null}
                </>
              )}
            </div>

            <div className="edv-reg-card-foot">
              <button
                type="button"
                className="edv-reg-btn edv-reg-btn-ghost"
                onClick={handleBack}
                disabled={step === 0 || busy || hydrating}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>

              <div className="flex items-center gap-2">
                {!isReviewStep ? (
                  <button
                    type="button"
                    className="edv-reg-btn edv-reg-btn-primary"
                    onClick={() => void handleNext()}
                    disabled={busy || hydrating || uploadBusy}
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                    Continue
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="edv-reg-btn edv-reg-btn-primary"
                    onClick={() => void handleSubmit()}
                    disabled={busy || hydrating || reference === null}
                  >
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <MailCheck className="h-4 w-4" aria-hidden="true" />
                    )}
                    Submit application
                  </button>
                )}
              </div>
            </div>
          </div>

          <p className="mt-3 px-1 text-center text-[11.5px] leading-relaxed text-[var(--reg-muted)]">
            Your draft autosaves securely. The tenant is provisioned only after email verification
            and Super Admin approval.
          </p>
        </main>
      </div>
    </div>
  );
}

function RegistrationSuccess({
  reference,
  result,
  adminEmail,
  copied,
  onCopy,
  onResend,
  resending,
  resendNotice,
}: {
  reference: string;
  result: SubmitInstitutionApplicationResultDto;
  adminEmail: string;
  copied: boolean;
  onCopy: () => void;
  onResend: () => void;
  resending: boolean;
  resendNotice: string | null;
}) {
  const verificationRequired = result.verificationRequired;

  return (
    <div className="edv-registration-page">
      <div className="edv-reg-orb edv-reg-orb-a" aria-hidden="true" />
      <div className="edv-reg-orb edv-reg-orb-b" aria-hidden="true" />
      <div className="edv-reg-status-shell">
        <div className="edv-reg-status-card">
          <div className="edv-reg-status-hero">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="edv-reg-status-badge" data-tone="progress">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {verificationRequired ? 'Verification required' : 'Submitted'}
              </span>
              <span className="text-[11px] font-semibold text-[#B4C0DC]">
                EDVARQ institutional onboarding
              </span>
            </div>
            <h1 className="mt-4 font-heading-jakarta text-[26px] leading-tight font-extrabold tracking-[-0.02em] sm:text-[32px]">
              {verificationRequired ? 'One last step: verify your email' : 'Application submitted'}
            </h1>
            <p className="mt-2 max-w-[58ch] text-[13px] leading-relaxed text-[#B4C0DC]">
              {verificationRequired
                ? 'We sent a secure confirmation link to the administrator mailbox. The application is not submitted until that link is opened.'
                : 'Your verified application is now in the platform review queue. You can track every status change with your reference.'}
            </p>
          </div>

          <div className="edv-reg-success">
            <span className="edv-reg-success-icon">
              {verificationRequired ? (
                <MailCheck className="h-9 w-9" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
              )}
            </span>

            <h2 className="mt-5 font-heading-jakarta text-xl font-extrabold tracking-[-0.02em] text-[var(--reg-ink)]">
              {verificationRequired ? 'Check the administrator inbox' : 'Thank you — we have it'}
            </h2>
            <p className="mt-2 max-w-[56ch] text-[13px] leading-relaxed text-[var(--reg-ink-soft)]">
              {verificationRequired
                ? `Open the verification link sent to ${adminEmail || 'the administrator email'}. It expires in 48 hours.`
                : `A confirmation email has been sent to ${adminEmail || 'the administrator email'}.`}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <span className="edv-reg-reference">{reference}</span>
              <button
                type="button"
                className="edv-reg-btn edv-reg-btn-ghost"
                onClick={onCopy}
                aria-label="Copy application reference"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-[#12B76A]" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            {verificationRequired ? (
              <div className="mt-5 grid w-full max-w-lg gap-3 text-left">
                <div className="edv-reg-summary-card">
                  <p className="edv-reg-summary-title m-0">Next steps</p>
                  <ol className="mt-2 grid list-decimal gap-2 pl-5 text-[12.5px] leading-relaxed text-[var(--reg-ink-soft)]">
                    <li>Open the verification link in the administrator inbox.</li>
                    <li>Your application enters the Super Admin review queue automatically.</li>
                    <li>Track progress with reference {reference}.</li>
                  </ol>
                </div>

                {result.verificationUrl !== undefined ? (
                  <a
                    className="edv-reg-alert no-underline"
                    data-tone="info"
                    href={result.verificationUrl}
                  >
                    <ExternalLink className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      <strong>Development shortcut:</strong> open the generated verification link.
                      This is only shown outside production.
                    </span>
                  </a>
                ) : null}

                {resendNotice !== null ? (
                  <div className="edv-reg-alert" data-tone="info">
                    <MailCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="break-all">{resendNotice}</span>
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="edv-reg-btn edv-reg-btn-ghost"
                    onClick={onResend}
                    disabled={resending}
                  >
                    {resending ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    )}
                    Resend verification email
                  </button>
                </div>
              </div>
            ) : null}

            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Link
                to={`/register/status/${reference}`}
                className="edv-reg-btn edv-reg-btn-primary"
              >
                Track application status
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/login" className="edv-reg-btn edv-reg-btn-ghost">
                Back to sign in
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
