import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import {
  BadgeCheck,
  Building2,
  CheckCircle2,
  FileText,
  Globe2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  Trash2,
  UploadCloud,
  UserRound,
} from 'lucide-react';
import type {
  InstitutionApplicationDocumentDto,
  InstitutionDocumentType,
} from '@fsd-sdg4/contracts';
import type { RegistrationFormState, FieldErrorMap } from '../wizardState';
import {
  DOCUMENT_TYPE_LABELS,
  DOCUMENT_TYPE_OPTIONS,
  INSTITUTION_TYPE_OPTIONS,
  formatFileSize,
} from '../registrationLabels';
import { SelectField, TextAreaField, TextField } from './RegistrationFields';

interface StepProps {
  form: RegistrationFormState;
  errors: FieldErrorMap;
  updateField: <K extends keyof RegistrationFormState>(
    key: K,
    value: RegistrationFormState[K],
  ) => void;
}

function SectionHeading({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <h3 className="edv-reg-section-title">
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#E8F0FF] text-[var(--reg-blue)]">
        {icon}
      </span>
      {children}
    </h3>
  );
}

export function ProfileStep({ form, errors, updateField }: StepProps) {
  return (
    <div className="edv-reg-step">
      <div className="edv-reg-section">
        <SectionHeading icon={<Building2 className="h-3.5 w-3.5" aria-hidden="true" />}>
          Identity
        </SectionHeading>
        <div className="edv-reg-grid edv-reg-grid-2">
          <TextField
            id="institutionName"
            label="Institution name"
            required
            autoComplete="organization"
            placeholder="e.g. Northstar International School"
            value={form.institutionName}
            error={errors['institutionName']}
            onChange={(event) => updateField('institutionName', event.target.value)}
            className="sm:col-span-2"
          />
          <SelectField
            id="institutionType"
            label="Institution type"
            required
            value={form.institutionType}
            error={errors['institutionType']}
            placeholder="Select institution type"
            options={INSTITUTION_TYPE_OPTIONS}
            onChange={(event) =>
              updateField(
                'institutionType',
                event.target.value as RegistrationFormState['institutionType'],
              )
            }
          />
          <TextField
            id="establishedYear"
            label="Established year"
            inputMode="numeric"
            placeholder="e.g. 2008"
            maxLength={4}
            value={form.establishedYear}
            error={errors['establishedYear']}
            onChange={(event) =>
              updateField('establishedYear', event.target.value.replace(/[^\d]/g, '').slice(0, 4))
            }
          />
          <TextField
            id="affiliationBoard"
            label="Affiliation / board"
            placeholder="e.g. Cambridge Assessment International"
            value={form.affiliationBoard}
            error={errors['affiliationBoard']}
            onChange={(event) => updateField('affiliationBoard', event.target.value)}
          />
          <TextField
            id="websiteUrl"
            label="Website"
            type="url"
            inputMode="url"
            placeholder="https://school.edu"
            value={form.websiteUrl}
            error={errors['websiteUrl']}
            onChange={(event) => updateField('websiteUrl', event.target.value)}
          />
          <TextAreaField
            id="institutionDescription"
            label="About your institution"
            hint="A short description helps the review team understand your learning community."
            placeholder="Mission, student age range, approximate enrolment, and what you hope to achieve with EDVARQ."
            value={form.institutionDescription}
            error={errors['institutionDescription']}
            onChange={(event) => updateField('institutionDescription', event.target.value)}
            className="sm:col-span-2"
            maxLength={2000}
          />
        </div>
      </div>
      <div className="edv-reg-alert mt-5" data-tone="info">
        <Globe2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p className="m-0">
          Institution names are checked for duplicates against active tenants. Use the official
          registered name to avoid review delays.
        </p>
      </div>
    </div>
  );
}

export function LocationStep({ form, errors, updateField }: StepProps) {
  return (
    <div className="edv-reg-step">
      <div className="edv-reg-section">
        <SectionHeading icon={<MapPin className="h-3.5 w-3.5" aria-hidden="true" />}>
          Campus address
        </SectionHeading>
        <div className="edv-reg-grid edv-reg-grid-2">
          <TextField
            id="addressLine1"
            label="Address line 1"
            required
            autoComplete="address-line1"
            placeholder="Street address"
            value={form.addressLine1}
            error={errors['addressLine1']}
            onChange={(event) => updateField('addressLine1', event.target.value)}
            className="sm:col-span-2"
          />
          <TextField
            id="addressLine2"
            label="Address line 2"
            autoComplete="address-line2"
            placeholder="Building, campus, or landmark"
            value={form.addressLine2}
            error={errors['addressLine2']}
            onChange={(event) => updateField('addressLine2', event.target.value)}
            className="sm:col-span-2"
          />
          <TextField
            id="city"
            label="City"
            required
            autoComplete="address-level2"
            value={form.city}
            error={errors['city']}
            onChange={(event) => updateField('city', event.target.value)}
          />
          <TextField
            id="stateRegion"
            label="State / region"
            required
            autoComplete="address-level1"
            value={form.stateRegion}
            error={errors['stateRegion']}
            onChange={(event) => updateField('stateRegion', event.target.value)}
          />
          <TextField
            id="postalCode"
            label="Postal code"
            required
            autoComplete="postal-code"
            value={form.postalCode}
            error={errors['postalCode']}
            onChange={(event) => updateField('postalCode', event.target.value)}
          />
          <TextField
            id="country"
            label="Country"
            required
            autoComplete="country-name"
            value={form.country}
            error={errors['country']}
            onChange={(event) => updateField('country', event.target.value)}
          />
        </div>
      </div>

      <div className="edv-reg-section">
        <SectionHeading icon={<Phone className="h-3.5 w-3.5" aria-hidden="true" />}>
          Campus contact
        </SectionHeading>
        <div className="edv-reg-grid edv-reg-grid-2">
          <TextField
            id="contactPhone"
            label="Institution phone"
            required
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+1 555 010 2000"
            value={form.contactPhone}
            error={errors['contactPhone']}
            onChange={(event) => updateField('contactPhone', event.target.value)}
          />
          <TextField
            id="contactEmail"
            label="Institution email"
            required
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="office@school.edu"
            value={form.contactEmail}
            error={errors['contactEmail']}
            hint="Use an official campus domain mailbox where possible."
            onChange={(event) => updateField('contactEmail', event.target.value)}
          />
        </div>
      </div>
    </div>
  );
}

export function AdministratorStep({ form, errors, updateField }: StepProps) {
  return (
    <div className="edv-reg-step">
      <div className="edv-reg-section">
        <SectionHeading icon={<UserRound className="h-3.5 w-3.5" aria-hidden="true" />}>
          Lead administrator
        </SectionHeading>
        <div className="edv-reg-grid edv-reg-grid-2">
          <TextField
            id="adminFirstName"
            label="First name"
            required
            autoComplete="given-name"
            value={form.adminFirstName}
            error={errors['adminFirstName']}
            onChange={(event) => updateField('adminFirstName', event.target.value)}
          />
          <TextField
            id="adminLastName"
            label="Last name"
            required
            autoComplete="family-name"
            value={form.adminLastName}
            error={errors['adminLastName']}
            onChange={(event) => updateField('adminLastName', event.target.value)}
          />
          <TextField
            id="adminEmail"
            label="Administrator email"
            required
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="principal@school.edu"
            value={form.adminEmail}
            error={errors['adminEmail']}
            hint="This address receives the email verification link and the activation invitation."
            onChange={(event) => updateField('adminEmail', event.target.value)}
          />
          <TextField
            id="adminPhone"
            label="Administrator phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="Optional direct line"
            value={form.adminPhone}
            error={errors['adminPhone']}
            onChange={(event) => updateField('adminPhone', event.target.value)}
          />
          <TextField
            id="adminDesignation"
            label="Designation"
            required
            placeholder="e.g. Principal, Director, Head of School"
            value={form.adminDesignation}
            error={errors['adminDesignation']}
            onChange={(event) => updateField('adminDesignation', event.target.value)}
            className="sm:col-span-2"
          />
        </div>
      </div>

      <div className="edv-reg-alert mt-5" data-tone="info">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div>
          <p className="m-0 font-semibold">Verification-first onboarding</p>
          <p className="m-0 mt-1">
            The administrator email must be verified before the application enters review. The
            tenant and admin account are created only after Super Admin approval.
          </p>
        </div>
      </div>
    </div>
  );
}

interface VerificationStepProps extends StepProps {
  documents: InstitutionApplicationDocumentDto[];
  documentError?: string | undefined;
  uploadBusy: boolean;
  uploadError?: string | undefined;
  onUpload: (file: File, type: InstitutionDocumentType) => Promise<void>;
  onDeleteDocument: (documentId: string) => Promise<void>;
}

export function VerificationStep({
  documents,
  documentError,
  uploadBusy,
  uploadError,
  onUpload,
  onDeleteDocument,
}: VerificationStepProps) {
  const [documentType, setDocumentType] = useState<InstitutionDocumentType>(
    'REGISTRATION_CERTIFICATE',
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file === undefined) return;
    await onUpload(file, documentType);
  };

  return (
    <div className="edv-reg-step">
      <div className="edv-reg-section">
        <SectionHeading icon={<FileText className="h-3.5 w-3.5" aria-hidden="true" />}>
          Verification documents
        </SectionHeading>
        <div className="edv-reg-grid edv-reg-grid-2">
          <SelectField
            id="documentType"
            label="Document type"
            required
            value={documentType}
            options={DOCUMENT_TYPE_OPTIONS}
            onChange={(event) => setDocumentType(event.target.value as InstitutionDocumentType)}
          />
          <div className="flex items-end">
            <p className="edv-reg-hint m-0">
              PDF, PNG, JPG, or WEBP · up to 10 MB per file · maximum 8 documents.
            </p>
          </div>
        </div>

        <div className={`edv-reg-upload mt-4 ${uploadBusy ? 'opacity-70' : ''}`}>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
            aria-label="Upload verification document"
            disabled={uploadBusy || documents.length >= 8}
            onChange={(event) => void handleFile(event)}
          />
          <span className="edv-reg-upload-icon" aria-hidden="true">
            <UploadCloud className="h-5 w-5" />
          </span>
          <span className="text-sm font-bold text-[var(--reg-ink)]">
            {uploadBusy ? 'Uploading securely…' : 'Choose a document to upload'}
          </span>
          <span className="max-w-[34ch] text-xs leading-relaxed text-[var(--reg-muted)]">
            Click or drop a file here. Documents are stored privately and are only accessible to
            authorised platform reviewers.
          </span>
        </div>

        {uploadError !== undefined ? (
          <p role="alert" className="edv-reg-error">
            {uploadError}
          </p>
        ) : null}
        {documentError !== undefined ? (
          <p role="alert" className="edv-reg-error">
            {documentError}
          </p>
        ) : null}

        {documents.length > 0 ? (
          <div className="mt-5">
            <p className="mb-2 text-[11px] font-bold tracking-[0.08em] uppercase text-[var(--reg-muted)]">
              Uploaded · {documents.length} of 8
            </p>
            <ul className="m-0 list-none p-0">
              {documents.map((document) => (
                <li key={document.id} className="edv-reg-doc-row">
                  <span className="edv-reg-doc-icon" aria-hidden="true">
                    <FileText className="h-4.5 w-4.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-[var(--reg-ink)]">
                      {document.fileName}
                    </span>
                    <span className="block text-[11.5px] text-[var(--reg-muted)]">
                      {DOCUMENT_TYPE_LABELS[document.type]} · {formatFileSize(document.sizeBytes)}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF3] px-2 py-0.5 text-[10.5px] font-bold text-[#067647]">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Stored
                  </span>
                  <button
                    type="button"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#98A2B3] transition-colors hover:bg-[#FEF3F2] hover:text-[#B42318] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
                    aria-label={`Remove ${document.fileName}`}
                    disabled={deletingId === document.id}
                    onClick={async () => {
                      setDeletingId(document.id);
                      try {
                        await onDeleteDocument(document.id);
                      } finally {
                        setDeletingId(null);
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#E2EAF8] bg-[#FBFDFF] p-3 text-xs leading-relaxed text-[var(--reg-ink-soft)]">
            <BadgeCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--reg-blue)]"
              aria-hidden="true"
            />
            <span>
              At least one document is required. A registration certificate or accreditation
              certificate is usually sufficient for the first review pass.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

interface ReviewStepProps {
  form: RegistrationFormState;
  documents: InstitutionApplicationDocumentDto[];
  reference: string | null;
  termsAccepted: boolean;
  declarationAccepted: boolean;
  onTermsChange: (checked: boolean) => void;
  onDeclarationChange: (checked: boolean) => void;
  onEditStep: (step: number) => void;
  errors: FieldErrorMap;
}

function SummaryRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="edv-reg-summary-row">
      <dt>{label}</dt>
      <dd>{value !== undefined && value !== null && value.trim().length > 0 ? value : '—'}</dd>
    </div>
  );
}

function SummaryCard({
  title,
  stepIndex,
  onEdit,
  children,
}: {
  title: string;
  stepIndex: number;
  onEdit: (step: number) => void;
  children: ReactNode;
}) {
  return (
    <div className="edv-reg-summary-card">
      <div className="edv-reg-summary-head">
        <h3 className="edv-reg-summary-title">{title}</h3>
        <button
          type="button"
          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 text-[11.5px] font-bold text-[var(--reg-blue)] hover:bg-[#EFF6FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
          onClick={() => onEdit(stepIndex)}
        >
          <Pencil className="h-3 w-3" aria-hidden="true" />
          Edit
        </button>
      </div>
      <dl className="edv-reg-summary-list">{children}</dl>
    </div>
  );
}

export function ReviewStep({
  form,
  documents,
  reference,
  termsAccepted,
  declarationAccepted,
  onTermsChange,
  onDeclarationChange,
  onEditStep,
  errors,
}: ReviewStepProps) {
  return (
    <div className="edv-reg-step">
      <div className="grid gap-3">
        <SummaryCard title="Institution profile" stepIndex={0} onEdit={onEditStep}>
          <SummaryRow label="Name" value={form.institutionName} />
          <SummaryRow
            label="Type"
            value={
              INSTITUTION_TYPE_OPTIONS.find((option) => option.value === form.institutionType)
                ?.label ?? form.institutionType
            }
          />
          <SummaryRow label="Established" value={form.establishedYear} />
          <SummaryRow label="Affiliation" value={form.affiliationBoard} />
          <SummaryRow label="Website" value={form.websiteUrl} />
        </SummaryCard>

        <SummaryCard title="Location & contact" stepIndex={1} onEdit={onEditStep}>
          <SummaryRow
            label="Address"
            value={[
              form.addressLine1,
              form.addressLine2,
              form.city,
              form.stateRegion,
              form.postalCode,
              form.country,
            ]
              .filter((part) => part.trim().length > 0)
              .join(', ')}
          />
          <SummaryRow label="Phone" value={form.contactPhone} />
          <SummaryRow label="Email" value={form.contactEmail} />
        </SummaryCard>

        <SummaryCard title="Administrator" stepIndex={2} onEdit={onEditStep}>
          <SummaryRow label="Name" value={`${form.adminFirstName} ${form.adminLastName}`.trim()} />
          <SummaryRow label="Designation" value={form.adminDesignation} />
          <SummaryRow label="Email" value={form.adminEmail} />
          <SummaryRow label="Phone" value={form.adminPhone} />
        </SummaryCard>

        <SummaryCard title="Documents" stepIndex={3} onEdit={onEditStep}>
          {documents.length === 0 ? (
            <SummaryRow label="Uploaded" value="No documents uploaded" />
          ) : (
            documents.map((document) => (
              <SummaryRow
                key={document.id}
                label={DOCUMENT_TYPE_LABELS[document.type]}
                value={`${document.fileName} (${formatFileSize(document.sizeBytes)})`}
              />
            ))
          )}
        </SummaryCard>
      </div>

      <div className="mt-4 rounded-[14px] border border-[#DDE8FA] bg-[#F7FAFF] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--reg-ink-soft)]">
            <ShieldCheck className="h-4 w-4 text-[var(--reg-blue)]" aria-hidden="true" />
            Application reference
          </span>
          <span className="font-mono text-[12px] font-bold tracking-[0.04em] text-[#173A8F]">
            {reference ?? 'Assigned when you save the draft'}
          </span>
        </div>
      </div>

      <div className="mt-4 grid gap-2.5">
        <label className="edv-reg-check">
          <input
            type="checkbox"
            checked={declarationAccepted}
            onChange={(event) => onDeclarationChange(event.target.checked)}
            aria-invalid={errors['declarationAccepted'] !== undefined ? 'true' : 'false'}
          />
          <span>
            I confirm that the information and documents provided are accurate, complete, and
            submitted with authority to represent this institution.
          </span>
        </label>
        {errors['declarationAccepted'] !== undefined ? (
          <p role="alert" className="edv-reg-error m-0">
            {errors['declarationAccepted']}
          </p>
        ) : null}

        <label className="edv-reg-check">
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(event) => onTermsChange(event.target.checked)}
            aria-invalid={errors['termsAccepted'] !== undefined ? 'true' : 'false'}
          />
          <span>
            I accept the EDVARQ platform terms of service and acknowledge that a verification email
            will be sent to the administrator address before review begins.
          </span>
        </label>
        {errors['termsAccepted'] !== undefined ? (
          <p role="alert" className="edv-reg-error m-0">
            {errors['termsAccepted']}
          </p>
        ) : null}
      </div>

      <div className="edv-reg-alert mt-4" data-tone="info">
        <Mail className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p className="m-0">
          Submitting does not create your tenant yet. You will receive an email verification link,
          then a Super Admin reviews the application. Only an approval provisions the tenant and
          sends the administrator invitation.
        </p>
      </div>
    </div>
  );
}
