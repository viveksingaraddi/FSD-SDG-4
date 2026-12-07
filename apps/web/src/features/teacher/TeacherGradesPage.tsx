import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { CheckCircle2, ClipboardEdit, Plus } from 'lucide-react';
import type { CreateTeacherAssessmentInput } from '@fsd-sdg4/validation';
import { AppShell } from '@/components/layout/AppShell';
import {
  Badge,
  Button,
  DataTable,
  ErrorState,
  FormField,
  Heading,
  Input,
  Modal,
  Select,
  Skeleton,
  Text,
  useToast,
} from '@/components/ui';
import {
  createTeacherAssessment,
  fetchAssessmentResultsRoster,
  fetchTeacherAssessments,
  fetchTeacherClasses,
  publishAssessment,
  submitAssessmentResults,
} from './teacherApi';

interface LocalResultEntry {
  studentId: string;
  score: string;
  gradeLetter: string;
  parentRemarks: string;
  notes: string;
}

export function TeacherGradesPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [activeAssessmentId, setActiveAssessmentId] = useState<string | null>(null);
  const [localResults, setLocalResults] = useState<Record<string, LocalResultEntry>>({});

  const assessmentsQuery = useQuery({
    queryKey: ['teacher', 'assessments'],
    queryFn: ({ signal }) => fetchTeacherAssessments(signal),
  });

  const classesQuery = useQuery({
    queryKey: ['teacher', 'classes'],
    queryFn: ({ signal }) => fetchTeacherClasses(signal),
  });

  const resultsRosterQuery = useQuery({
    queryKey: ['teacher', 'assessment-results', activeAssessmentId],
    queryFn: ({ signal }) => fetchAssessmentResultsRoster(activeAssessmentId!, signal),
    enabled: Boolean(activeAssessmentId),
  });

  useEffect(() => {
    if (resultsRosterQuery.data?.students) {
      const next: Record<string, LocalResultEntry> = {};
      for (const s of resultsRosterQuery.data.students) {
        next[s.studentId] = {
          studentId: s.studentId,
          score: s.score !== null ? String(s.score) : '',
          gradeLetter: s.gradeLetter ?? '',
          parentRemarks: s.parentRemarks ?? s.feedback ?? '',
          notes: s.notes ?? '',
        };
      }
      setLocalResults(next);
    }
  }, [resultsRosterQuery.data]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<{
    courseOfferingId: string;
    title: string;
    term: string;
    assessmentDate: string;
    weightPercentage: number;
    maxMarks: number;
    status: 'DRAFT' | 'PUBLISHED';
  }>({
    defaultValues: {
      courseOfferingId: '',
      title: '',
      term: 'Term 1',
      assessmentDate: new Date().toISOString().slice(0, 10),
      weightPercentage: 20,
      maxMarks: 100,
      status: 'DRAFT',
    },
  });

  const createMutation = useMutation({
    mutationFn: (values: CreateTeacherAssessmentInput) => createTeacherAssessment(values),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['teacher'] });
      void queryClient.invalidateQueries({ queryKey: ['parent'] });
      showToast({
        title: 'Assessment Configured',
        description: `"${created.title}" (${created.status}) scheduled for ${created.assessmentDate}.`,
        variant: 'success',
      });
      setModalOpen(false);
      reset();
    },
  });

  const saveResultsMutation = useMutation({
    mutationFn: (vars: { publishAssessment: boolean }) => {
      if (!activeAssessmentId) throw new Error('No assessment selected.');
      const entries = Object.values(localResults)
        .filter((e) => e.score.trim() !== '')
        .map((e) => ({
          studentId: e.studentId,
          score: Number(e.score),
          gradeLetter: e.gradeLetter.trim() || undefined,
          parentRemarks: e.parentRemarks.trim() || undefined,
          notes: e.notes.trim() || undefined,
          isPublished: vars.publishAssessment,
        }));
      return submitAssessmentResults(activeAssessmentId, {
        publishAssessment: vars.publishAssessment,
        results: entries,
      });
    },
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['teacher'] });
      void queryClient.invalidateQueries({ queryKey: ['parent'] });
      showToast({
        variant: 'success',
        title: res.published ? 'Results Published' : 'Draft Results Saved',
        description: res.published
          ? `Published ${res.recordedCount} examination results to student & parent portals.`
          : `Saved ${res.recordedCount} draft examination scores (hidden from parents until published).`,
      });
      setActiveAssessmentId(null);
    },
    onError: (err) => {
      showToast({
        variant: 'danger',
        title: 'Unable to save examination results',
        description: err instanceof Error ? err.message : 'Please verify entered marks.',
      });
    },
  });

  const publishToggleMutation = useMutation({
    mutationFn: (vars: { assessmentId: string; nextStatus: 'DRAFT' | 'PUBLISHED' }) =>
      publishAssessment(vars.assessmentId, {
        status: vars.nextStatus,
        publishAllResults: true,
      }),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['teacher'] });
      void queryClient.invalidateQueries({ queryKey: ['parent'] });
      showToast({
        variant: 'success',
        title:
          res.status === 'PUBLISHED' ? 'Examination Published' : 'Examination Reverted to Draft',
        description:
          res.status === 'PUBLISHED'
            ? 'Parents and students can now view published results.'
            : 'Results are hidden from parents while in DRAFT status.',
      });
    },
  });

  return (
    <AppShell
      title="Examinations & Grades"
      breadcrumbs={[
        { label: 'Faculty Portal', to: '/teacher' },
        { label: 'Examinations & Grades' },
      ]}
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Heading level={2} size="h2" className="text-xl font-bold">
              Examinations &amp; Evaluation Center
            </Heading>
            <Text variant="small" className="text-[var(--color-text-muted)] mt-1">
              Configure curriculum examinations, record marks, add parent-facing remarks, and
              publish academic progress.
            </Text>
          </div>
          <Button
            variant="primary"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setModalOpen(true)}
          >
            Create Assessment
          </Button>
        </div>

        {assessmentsQuery.isError ? (
          <ErrorState
            title="Failed to load examinations"
            description="Could not fetch examination records."
            onRetry={() => void assessmentsQuery.refetch()}
          />
        ) : (
          <DataTable
            ariaLabel="Examinations list"
            loading={assessmentsQuery.isLoading}
            rows={assessmentsQuery.data ?? []}
            getRowKey={(r) => r.id}
            emptyTitle="No examinations configured"
            emptyDescription="Create an examination or quiz to track student academic scores."
            columns={[
              {
                key: 'title',
                header: 'Assessment Title',
                render: (r) => (
                  <div>
                    <p className="font-semibold text-sm text-[var(--color-text-primary)]">
                      {r.title}
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {r.className} - {r.sectionName} &bull; {r.subjectName} &bull; {r.term}
                    </p>
                  </div>
                ),
              },
              {
                key: 'date',
                header: 'Date',
                render: (r) => (
                  <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                    {r.assessmentDate}
                  </span>
                ),
              },
              {
                key: 'weight',
                header: 'Term Weight',
                render: (r) => <Badge variant="brand">{r.weightPercentage}%</Badge>,
              },
              {
                key: 'maxMarks',
                header: 'Max Marks',
                render: (r) => (
                  <span className="font-mono text-xs font-semibold">{r.maxMarks}</span>
                ),
              },
              {
                key: 'recorded',
                header: 'Results Logged',
                render: (r) => (
                  <div className="text-xs">
                    <span className="font-semibold text-emerald-600">{r.recordedResultsCount}</span>{' '}
                    / <span>{r.totalEnrolledCount} students</span>
                  </div>
                ),
              },
              {
                key: 'status',
                header: 'Visibility',
                render: (r) => (
                  <Badge variant={r.status === 'PUBLISHED' ? 'success' : 'warning'}>
                    {r.status}
                  </Badge>
                ),
              },
              {
                key: 'actions',
                header: 'Actions',
                render: (r) => (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<ClipboardEdit className="h-3.5 w-3.5" />}
                      onClick={() => setActiveAssessmentId(r.id)}
                    >
                      Enter Marks
                    </Button>
                    <Button
                      variant={r.status === 'PUBLISHED' ? 'ghost' : 'primary'}
                      size="sm"
                      leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                      loading={publishToggleMutation.isPending}
                      onClick={() =>
                        publishToggleMutation.mutate({
                          assessmentId: r.id,
                          nextStatus: r.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED',
                        })
                      }
                    >
                      {r.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                    </Button>
                  </div>
                ),
              },
            ]}
          />
        )}
      </div>

      {/* Create Assessment Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Configure New Examination / Assessment"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="create-assessment-form"
              variant="primary"
              loading={isSubmitting || createMutation.isPending}
            >
              Save Examination
            </Button>
          </>
        }
      >
        <form
          id="create-assessment-form"
          onSubmit={handleSubmit((data) =>
            createMutation.mutate(data as CreateTeacherAssessmentInput),
          )}
          className="space-y-4"
        >
          <FormField label="Class & Subject" error={errors.courseOfferingId?.message} required>
            {(props) => (
              <Select
                {...props}
                {...register('courseOfferingId', { required: 'Please select an offering' })}
                options={[
                  { value: '', label: 'Select assigned course offering...' },
                  ...(classesQuery.data?.map((c) => ({
                    value: c.courseOfferingId,
                    label: `${c.className} - ${c.sectionName} : ${c.subjectName}`,
                  })) ?? []),
                ]}
              />
            )}
          </FormField>

          <FormField label="Assessment Title" error={errors.title?.message} required>
            {(props) => (
              <Input
                {...props}
                {...register('title', { required: 'Title is required' })}
                placeholder="e.g. Mid-Term Assessment: Algebra & Number Theory"
              />
            )}
          </FormField>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Academic Term" error={errors.term?.message} required>
              {(props) => (
                <Select
                  {...props}
                  {...register('term', { required: 'Term is required' })}
                  options={[
                    { value: 'Term 1', label: 'Term 1' },
                    { value: 'Term 2', label: 'Term 2' },
                    { value: 'Final', label: 'Final Term' },
                  ]}
                />
              )}
            </FormField>

            <FormField label="Initial Visibility" error={errors.status?.message}>
              {(props) => (
                <Select
                  {...props}
                  {...register('status')}
                  options={[
                    { value: 'DRAFT', label: 'Draft (Hidden from parents)' },
                    { value: 'PUBLISHED', label: 'Published (Visible when graded)' },
                  ]}
                />
              )}
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <FormField label="Exam Date" error={errors.assessmentDate?.message} required>
              {(props) => (
                <Input
                  {...props}
                  type="date"
                  {...register('assessmentDate', { required: 'Date is required' })}
                />
              )}
            </FormField>

            <FormField label="Weight (%)" error={errors.weightPercentage?.message} required>
              {(props) => (
                <Input
                  {...props}
                  type="number"
                  {...register('weightPercentage', { valueAsNumber: true })}
                />
              )}
            </FormField>

            <FormField label="Max Marks" error={errors.maxMarks?.message} required>
              {(props) => (
                <Input
                  {...props}
                  type="number"
                  {...register('maxMarks', { valueAsNumber: true })}
                />
              )}
            </FormField>
          </div>
        </form>
      </Modal>

      {/* Assessment Results & Publishing Modal */}
      <Modal
        open={activeAssessmentId !== null}
        onClose={() => setActiveAssessmentId(null)}
        title={
          resultsRosterQuery.data
            ? `Record Marks: ${resultsRosterQuery.data.assessment.title}`
            : 'Record Examination Marks'
        }
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setActiveAssessmentId(null)}>
              Cancel
            </Button>
            <Button
              variant="outline"
              loading={saveResultsMutation.isPending}
              disabled={Object.values(localResults).every((r) => r.score.trim() === '')}
              onClick={() => saveResultsMutation.mutate({ publishAssessment: false })}
            >
              Save Draft
            </Button>
            <Button
              variant="primary"
              loading={saveResultsMutation.isPending}
              disabled={Object.values(localResults).every((r) => r.score.trim() === '')}
              onClick={() => saveResultsMutation.mutate({ publishAssessment: true })}
            >
              Save &amp; Publish Results
            </Button>
          </>
        }
      >
        {resultsRosterQuery.isLoading ? (
          <Skeleton className="h-48 w-full" />
        ) : resultsRosterQuery.isError ? (
          <ErrorState
            title="Unable to load student roster"
            description="Please try again."
            onRetry={() => void resultsRosterQuery.refetch()}
          />
        ) : (
          resultsRosterQuery.data && (
            <div className="space-y-4">
              <Text variant="small" className="text-[var(--color-text-muted)]">
                {resultsRosterQuery.data.assessment.subjectName} &bull;{' '}
                {resultsRosterQuery.data.assessment.term} &bull; Max Marks:{' '}
                <strong>{resultsRosterQuery.data.assessment.maxMarks}</strong>. Internal notes are
                never visible to parents; Parent-Facing Remarks appear on Academic Progress.
              </Text>
              <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
                {resultsRosterQuery.data.students.map((student) => {
                  const entry = localResults[student.studentId] ?? {
                    studentId: student.studentId,
                    score: '',
                    gradeLetter: '',
                    parentRemarks: '',
                    notes: '',
                  };
                  return (
                    <div
                      key={student.studentId}
                      className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] p-3 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold">
                            {student.firstName} {student.lastName}
                          </p>
                          <p className="text-xs text-[var(--color-text-muted)]">
                            {student.studentIdNumber}
                          </p>
                        </div>
                        <Badge variant={student.isPublished ? 'success' : 'neutral'}>
                          {student.isPublished ? 'Published' : 'Draft'}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                        <Input
                          type="number"
                          min={0}
                          max={resultsRosterQuery.data.assessment.maxMarks}
                          step="0.5"
                          placeholder={`Score / ${resultsRosterQuery.data.assessment.maxMarks}`}
                          aria-label={`Score for ${student.firstName} ${student.lastName}`}
                          value={entry.score}
                          onChange={(e) =>
                            setLocalResults((prev) => ({
                              ...prev,
                              [student.studentId]: { ...entry, score: e.target.value },
                            }))
                          }
                        />
                        <Input
                          placeholder="Grade (auto)"
                          aria-label={`Grade letter for ${student.firstName} ${student.lastName}`}
                          value={entry.gradeLetter}
                          onChange={(e) =>
                            setLocalResults((prev) => ({
                              ...prev,
                              [student.studentId]: { ...entry, gradeLetter: e.target.value },
                            }))
                          }
                        />
                        <Input
                          placeholder="Parent-facing remark"
                          aria-label={`Parent remark for ${student.firstName} ${student.lastName}`}
                          value={entry.parentRemarks}
                          onChange={(e) =>
                            setLocalResults((prev) => ({
                              ...prev,
                              [student.studentId]: { ...entry, parentRemarks: e.target.value },
                            }))
                          }
                        />
                        <Input
                          placeholder="Internal note (staff only)"
                          aria-label={`Internal note for ${student.firstName} ${student.lastName}`}
                          value={entry.notes}
                          onChange={(e) =>
                            setLocalResults((prev) => ({
                              ...prev,
                              [student.studentId]: { ...entry, notes: e.target.value },
                            }))
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )
        )}
      </Modal>
    </AppShell>
  );
}

export default TeacherGradesPage;
