-- CreateEnum
CREATE TYPE "InstitutionType" AS ENUM ('K12_SCHOOL', 'HIGHER_EDUCATION', 'VOCATIONAL_TRAINING', 'EARLY_CHILDHOOD', 'OTHER');

-- CreateEnum
CREATE TYPE "InstitutionApplicationStatus" AS ENUM ('DRAFT', 'EMAIL_VERIFICATION_PENDING', 'SUBMITTED', 'UNDER_REVIEW', 'ADDITIONAL_INFORMATION_REQUIRED', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "InstitutionDocumentType" AS ENUM ('REGISTRATION_CERTIFICATE', 'ACCREDITATION_CERTIFICATE', 'GOVERNMENT_ID', 'TAX_CLEARANCE', 'OTHER');

-- CreateEnum
CREATE TYPE "InstitutionDocumentStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "InstitutionEmailTokenPurpose" AS ENUM ('EMAIL_VERIFICATION');

-- CreateTable
CREATE TABLE "institution_applications" (
    "id" UUID NOT NULL,
    "reference" VARCHAR(32) NOT NULL,
    "status" "InstitutionApplicationStatus" NOT NULL DEFAULT 'DRAFT',
    "institution_name" VARCHAR(200) NOT NULL,
    "institutionType" "InstitutionType",
    "affiliation_board" VARCHAR(200),
    "established_year" INTEGER,
    "website_url" VARCHAR(255),
    "institution_description" TEXT,
    "address_line1" VARCHAR(200),
    "address_line2" VARCHAR(200),
    "city" VARCHAR(100),
    "state_region" VARCHAR(100),
    "postal_code" VARCHAR(20),
    "country" VARCHAR(100),
    "contact_phone" VARCHAR(32),
    "contact_email" VARCHAR(255),
    "admin_first_name" VARCHAR(100),
    "admin_last_name" VARCHAR(100),
    "admin_email" VARCHAR(255),
    "admin_phone" VARCHAR(32),
    "admin_designation" VARCHAR(120),
    "draft_token_hash" VARCHAR(255) NOT NULL,
    "draft_token_expires_at" TIMESTAMPTZ(6) NOT NULL,
    "last_autosaved_at" TIMESTAMPTZ(6),
    "email_verified_at" TIMESTAMPTZ(6),
    "verification_email_sent_at" TIMESTAMPTZ(6),
    "submitted_at" TIMESTAMPTZ(6),
    "under_review_at" TIMESTAMPTZ(6),
    "decision_at" TIMESTAMPTZ(6),
    "review_message" TEXT,
    "internal_notes" TEXT,
    "reviewed_by_user_id" UUID,
    "school_id" UUID,
    "admin_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "institution_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_application_documents" (
    "id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "type" "InstitutionDocumentType" NOT NULL,
    "status" "InstitutionDocumentStatus" NOT NULL DEFAULT 'PENDING',
    "file_name" VARCHAR(255) NOT NULL,
    "storage_key" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(120) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "checksum_sha256" VARCHAR(64) NOT NULL,
    "uploaded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" TIMESTAMPTZ(6),

    CONSTRAINT "institution_application_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_application_email_tokens" (
    "id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "token_hash" VARCHAR(255) NOT NULL,
    "purpose" "InstitutionEmailTokenPurpose" NOT NULL DEFAULT 'EMAIL_VERIFICATION',
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "used_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "institution_application_email_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "institution_applications_reference_key" ON "institution_applications"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "institution_applications_draft_token_hash_key" ON "institution_applications"("draft_token_hash");

-- CreateIndex
CREATE UNIQUE INDEX "institution_applications_school_id_key" ON "institution_applications"("school_id");

-- CreateIndex
CREATE INDEX "institution_applications_status_submitted_at_idx" ON "institution_applications"("status", "submitted_at" DESC);

-- CreateIndex
CREATE INDEX "institution_applications_admin_email_idx" ON "institution_applications"("admin_email");

-- CreateIndex
CREATE INDEX "institution_applications_institution_name_idx" ON "institution_applications"("institution_name");

-- CreateIndex
CREATE UNIQUE INDEX "institution_application_documents_storage_key_key" ON "institution_application_documents"("storage_key");

-- CreateIndex
CREATE INDEX "institution_application_documents_application_id_type_idx" ON "institution_application_documents"("application_id", "type");

-- CreateIndex
CREATE UNIQUE INDEX "institution_application_email_tokens_token_hash_key" ON "institution_application_email_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "institution_application_email_tokens_application_id_purpose_idx" ON "institution_application_email_tokens"("application_id", "purpose", "expires_at");

-- AddForeignKey
ALTER TABLE "institution_applications" ADD CONSTRAINT "institution_applications_reviewed_by_user_id_fkey" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_applications" ADD CONSTRAINT "institution_applications_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_applications" ADD CONSTRAINT "institution_applications_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_application_documents" ADD CONSTRAINT "institution_application_documents_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "institution_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_application_email_tokens" ADD CONSTRAINT "institution_application_email_tokens_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "institution_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
