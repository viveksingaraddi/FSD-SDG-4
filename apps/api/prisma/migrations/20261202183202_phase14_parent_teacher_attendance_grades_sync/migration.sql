-- AlterTable
ALTER TABLE "assessment_results" ADD COLUMN     "is_published" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "parent_remarks" VARCHAR(500);

-- AlterTable
ALTER TABLE "assessments" ADD COLUMN     "published_at" TIMESTAMPTZ(6),
ADD COLUMN     "status" "PublishStatus" NOT NULL DEFAULT 'DRAFT',
ADD COLUMN     "term" VARCHAR(64) NOT NULL DEFAULT 'Term 1';

-- AlterTable
ALTER TABLE "assignment_submissions" ADD COLUMN     "internal_notes" VARCHAR(500),
ADD COLUMN     "is_published" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "attendance_records" ADD COLUMN     "internal_notes" VARCHAR(500),
ADD COLUMN     "parent_note" VARCHAR(500),
ADD COLUMN     "parent_note_submitted_at" TIMESTAMPTZ(6);

-- AlterTable
ALTER TABLE "feedbacks" ADD COLUMN     "is_parent_visible" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "assessments_school_id_course_offering_id_status_idx" ON "assessments"("school_id", "course_offering_id", "status");

-- Backfill pre-existing assessments that already have recorded results so live seeded data remains published
UPDATE "assessments" a
SET "status" = 'PUBLISHED', "published_at" = COALESCE(a."published_at", NOW())
WHERE EXISTS (SELECT 1 FROM "assessment_results" ar WHERE ar."assessment_id" = a."id");

UPDATE "assessment_results"
SET "is_published" = true;
