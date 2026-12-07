import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileCheck2,
  FileText,
  MailCheck,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type {
  InstitutionApplicationDto,
  InstitutionApplicationStatus,
  InstitutionApplicationSummaryDto,
} from '@fsd-sdg4/contracts';
import { AppShell } from '@/components/layout/AppShell';
import { Alert, Badge, Button, Modal, useToast } from '@/components/ui';
import { ApiClientError } from '@/lib/apiClient';
import {
  APPLICATION_STATUS_META,
  DOCUMENT_TYPE_LABELS,
  formatDateTime,
  formatFileSize,
} from '@/features/registration/registrationLabels';
import {
  approveInstitutionApplicationRequest,
  downloadInstitutionDocumentRequest,
  fetchInstitutionApplicationDetailRequest,
  fetchInstitutionApplicationsRequest,
  rejectInstitutionApplicationRequest,
  requestInstitutionInformationRequest,
  startInstitutionReviewRequest,
} from '@/features/registration/registrationApi';

type StatusFilter = 'ALL' | InstitutionApplicationStatus;
type ReviewAction = 'approve' | 'reject' | 'request-info' | null;

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'All requests' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'UNDER_REVIEW', label: 'Under review' },
  { value: 'ADDITIONAL_INFORMATION_REQUIRED', label: 'Info needed' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
];

const PAGE_SIZE = 20;

function statusToneClasses(status: InstitutionApplicationStatus): string {
  const tone = APPLICATION_STATUS_META[status].tone;
  switch (tone) {
    case 'success':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    case 'danger':
      return 'border-red-200 bg-red-50 text-red-800';
    case 'progress':
      return 'border-blue-200 bg-blue-50 text-blue-800';
    default:
      return 'border-amber-200 bg-amber-50 text-amber-800';
  }
}

function statusIcon(status: InstitutionApplicationStatus) {
  switch (status) {
    case 'APPROVED':
      return <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />;
    case 'REJECTED':
      return <XCircle className="h-3.5 w-3.5" aria-hidden="true" />;
    case 'ADDITIONAL_INFORMATION_REQUIRED':
      return <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />;
    case 'UNDER_REVIEW':
      return <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />;
    default:
      return <Clock className="h-3.5 w-3.5" aria-hidden="true" />;
  }
}

function ApplicationStatusBadge({ status }: { status: InstitutionApplicationStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${statusToneClasses(status)}`}
    >
      {statusIcon(status)}
      {APPLICATION_STATUS_META[status].label}
    </span>
  );
}

function errorDetail(error: unknown): string {
  if (error instanceof ApiClientError) return error.detail;
  if (error instanceof Error) return error.message;
  return 'The request could not be completed.';
}

export default function InstitutionRequestsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reviewAction, setReviewAction] = useState<ReviewAction>(null);
  const [approvalCode, setApprovalCode] = useState('');
  const [approvalSubdomain, setApprovalSubdomain] = useState('');
  const [approvalMessage, setApprovalMessage] = useState('');
  const [reviewMessage, setReviewMessage] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const filter = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      search: search.trim(),
      ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
    }),
    [page, statusFilter, search],
  );

  const listQuery = useQuery({
    queryKey: ['institution-applications', filter],
    queryFn: () => fetchInstitutionApplicationsRequest(filter),
    staleTime: 15_000,
  });

  const detailQuery = useQuery({
    queryKey: ['institution-application', selectedId],
    queryFn: () => fetchInstitutionApplicationDetailRequest(selectedId as string),
    enabled: selectedId !== null,
    staleTime: 5_000,
  });

  const refresh = async (): Promise<void> => {
    await queryClient.invalidateQueries({ queryKey: ['institution-applications'] });
    if (selectedId !== null) {
      await queryClient.invalidateQueries({ queryKey: ['institution-application', selectedId] });
    }
  };

  const startReviewMutation = useMutation({
    mutationFn: (id: string) => startInstitutionReviewRequest(id),
    onSuccess: async () => {
      showToast({ title: 'Review started', variant: 'success' });
      await refresh();
    },
    onError: (error) => setActionError(errorDetail(error)),
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) =>
      approveInstitutionApplicationRequest(id, {
        ...(approvalCode.trim().length > 0 ? { code: approvalCode.trim() } : {}),
        ...(approvalSubdomain.trim().length > 0 ? { subdomain: approvalSubdomain.trim() } : {}),
        message: approvalMessage.trim().length > 0 ? approvalMessage.trim() : undefined,
      }),
    onSuccess: async (result) => {
      showToast({
        title: 'Institution approved',
        description: result.emailDelivered
          ? 'Tenant provisioned and administrator invitation delivered.'
          : 'Tenant provisioned. Invitation delivery could not be confirmed — review the invitation log.',
        variant: result.emailDelivered ? 'success' : 'warning',
      });
      setReviewAction(null);
      setSelectedId(null);
      await refresh();
    },
    onError: (error) => setActionError(errorDetail(error)),
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) =>
      rejectInstitutionApplicationRequest(id, { reason: reviewMessage.trim() }),
    onSuccess: async () => {
      showToast({ title: 'Application rejected', variant: 'warning' });
      setReviewAction(null);
      setReviewMessage('');
      await refresh();
    },
    onError: (error) => setActionError(errorDetail(error)),
  });

  const requestInfoMutation = useMutation({
    mutationFn: (id: string) =>
      requestInstitutionInformationRequest(id, { message: reviewMessage.trim() }),
    onSuccess: async () => {
      showToast({ title: 'Additional information requested', variant: 'info' });
      setReviewAction(null);
      setReviewMessage('');
      await refresh();
    },
    onError: (error) => setActionError(errorDetail(error)),
  });

  const applications = listQuery.data?.items ?? [];
  const meta = listQuery.data?.meta;
  const total = meta?.total ?? applications.length;
  const totalPages = Math.max(1, meta?.totalPages ?? 1);
  const detail = detailQuery.data;

  const openDetail = (application: InstitutionApplicationSummaryDto): void => {
    setSelectedId(application.id);
    setReviewAction(null);
    setActionError(null);
    setReviewMessage('');
    setApprovalCode('');
    setApprovalSubdomain('');
    setApprovalMessage('');
  };

  const runSearch = (): void => {
    setPage(1);
    setSearch(searchInput);
  };

  const handleDownload = async (
    applicationId: string,
    documentId: string,
    fileName: string,
  ): Promise<void> => {
    setDownloadingId(documentId);
    try {
      await downloadInstitutionDocumentRequest(applicationId, documentId, fileName);
    } catch (error) {
      showToast({ title: 'Download failed', description: errorDetail(error), variant: 'danger' });
    } finally {
      setDownloadingId(null);
    }
  };

  const reviewable =
    detail !== undefined &&
    ['SUBMITTED', 'UNDER_REVIEW', 'ADDITIONAL_INFORMATION_REQUIRED'].includes(detail.status);

  return (
    <AppShell
      title="Institution Requests"
      breadcrumbs={[{ label: 'Platform', to: '/super-admin' }, { label: 'Institution requests' }]}
    >
      <div className="space-y-5">
        <section className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[linear-gradient(135deg,#0B1530_0%,#13214A_58%,#173A8F_100%)] p-5 text-white shadow-lg sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{
              backgroundImage: 'radial-gradient(rgba(180,192,220,0.55) 0.7px, transparent 0.7px)',
              backgroundSize: '22px 22px',
            }}
          />
          <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10.5px] font-bold tracking-[0.12em] uppercase text-[#C9DBFF]">
                <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                Platform governance
              </p>
              <h1 className="mt-3 font-heading-jakarta text-2xl font-extrabold tracking-[-0.02em] sm:text-[28px]">
                Institution onboarding requests
              </h1>
              <p className="mt-2 max-w-[68ch] text-[13px] leading-relaxed text-[#B4C0DC]">
                Every verified application, document, and administrator record in one review
                surface. Approval provisions an isolated tenant and sends the administrator
                invitation; nothing is created before approval.
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => void listQuery.refetch()}
              loading={listQuery.isFetching}
              leftIcon={<RefreshCw className="h-4 w-4" />}
              className="border-white/20 bg-white/10 text-white hover:bg-white/15"
            >
              Refresh
            </Button>
          </div>
        </section>

        <section className="rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
              {FILTERS.map((filterItem) => (
                <button
                  key={filterItem.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(filterItem.value);
                    setPage(1);
                  }}
                  aria-pressed={statusFilter === filterItem.value}
                  className={`inline-flex min-h-[36px] items-center rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)] ${
                    statusFilter === filterItem.value
                      ? 'border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)] text-white'
                      : 'border-[var(--color-border-default)] bg-white text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-sunken)]'
                  }`}
                >
                  {filterItem.label}
                </button>
              ))}
            </div>

            <form
              className="flex min-w-[240px] flex-1 items-center gap-2 sm:max-w-sm"
              onSubmit={(event) => {
                event.preventDefault();
                runSearch();
              }}
            >
              <label htmlFor="institution-request-search" className="sr-only">
                Search institution requests
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
                  aria-hidden="true"
                />
                <input
                  id="institution-request-search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search name, reference, or email"
                  className="min-h-[40px] w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-white pr-3 pl-9 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-brand-primary)] focus:ring-2 focus:ring-[var(--color-brand-primary)]/20 focus:outline-none"
                />
              </div>
              <Button type="submit" variant="secondary">
                Search
              </Button>
            </form>
          </div>

          {listQuery.isError ? (
            <Alert variant="danger" title="Unable to load institution requests" className="mt-4">
              {errorDetail(listQuery.error)}
            </Alert>
          ) : null}

          <div className="mt-4 hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_80px] gap-3 border-b border-[var(--color-border-default)] px-3 pb-2 text-[10.5px] font-bold tracking-[0.07em] uppercase text-[var(--color-text-muted)] lg:grid">
            <span>Institution</span>
            <span>Administrator</span>
            <span>Status</span>
            <span>Submitted</span>
            <span className="text-right">Docs</span>
          </div>

          {listQuery.isLoading ? (
            <div className="mt-4 space-y-2" role="status" aria-label="Loading institution requests">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-16 animate-pulse rounded-xl bg-[var(--color-surface-sunken)]"
                />
              ))}
            </div>
          ) : applications.length === 0 ? (
            <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-[var(--color-border-strong)] px-4 py-10 text-center">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-surface-sunken)] text-[var(--color-brand-primary)]">
                <Building2 className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-sm font-bold text-[var(--color-text-primary)]">
                No applications match this view
              </h2>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--color-text-secondary)]">
                Verified applications appear here after the applicant confirms their administrator
                email. Drafts and unverified applications are intentionally excluded.
              </p>
            </div>
          ) : (
            <ul className="mt-2 list-none divide-y divide-[var(--color-border-default)] p-0">
              {applications.map((application) => (
                <li key={application.id}>
                  <button
                    type="button"
                    onClick={() => openDetail(application)}
                    className="grid w-full grid-cols-1 gap-2 rounded-lg px-3 py-3 text-left transition-colors hover:bg-[var(--color-surface-sunken)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-primary)] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_80px] lg:items-center lg:gap-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[var(--color-text-primary)]">
                        {application.institutionName}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--color-text-muted)]">
                        <span className="font-mono font-semibold tracking-[0.03em] text-[#173A8F]">
                          {application.reference}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{application.city ?? 'Location pending'}</span>
                      </p>
                    </div>
                    <div className="min-w-0 text-[12px] text-[var(--color-text-secondary)]">
                      <span className="block truncate font-semibold text-[var(--color-text-primary)]">
                        {[application.adminFirstName, application.adminLastName]
                          .filter(Boolean)
                          .join(' ') || 'Administrator pending'}
                      </span>
                      <span className="block truncate">{application.adminEmail ?? '—'}</span>
                    </div>
                    <div>
                      <ApplicationStatusBadge status={application.status} />
                    </div>
                    <div className="text-[11.5px] text-[var(--color-text-secondary)]">
                      {formatDateTime(application.submittedAt ?? application.updatedAt)}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11.5px] text-[var(--color-text-secondary)] lg:justify-end">
                      <span className="inline-flex items-center gap-1 lg:hidden">
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        {application.documentsCount} docs
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <FileText className="hidden h-3.5 w-3.5 lg:inline" aria-hidden="true" />
                        {application.documentsCount}
                      </span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-default)] pt-3 text-xs text-[var(--color-text-secondary)]">
            <p className="m-0">
              {total} verified application{total === 1 ? '' : 's'} · page {page} of {totalPages}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || listQuery.isFetching}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                leftIcon={<ChevronLeft className="h-4 w-4" />}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages || listQuery.isFetching}
                onClick={() => setPage((current) => current + 1)}
                rightIcon={<ChevronRight className="h-4 w-4" />}
              >
                Next
              </Button>
            </div>
          </div>
        </section>

        <p className="text-[11.5px] leading-relaxed text-[var(--color-text-muted)]">
          Looking for an existing tenant?{' '}
          <Link
            to="/super-admin/schools"
            className="font-semibold text-[var(--color-brand-primary)] hover:underline"
          >
            Open the schools directory
          </Link>
          .
        </p>
      </div>

      <Modal
        open={selectedId !== null}
        onClose={() => {
          setSelectedId(null);
          setReviewAction(null);
          setActionError(null);
        }}
        title={detail?.institutionName ?? 'Institution application'}
        description={
          detail !== undefined
            ? `${detail.reference} · ${APPLICATION_STATUS_META[detail.status].label}`
            : 'Loading verified application details…'
        }
        size="lg"
        footer={
          detail !== undefined && reviewable ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {detail.status === 'SUBMITTED' ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={startReviewMutation.isPending}
                    onClick={() => startReviewMutation.mutate(detail.id)}
                  >
                    Mark under review
                  </Button>
                ) : null}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setReviewAction('request-info');
                    setActionError(null);
                  }}
                >
                  Request information
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setReviewAction('reject');
                    setActionError(null);
                  }}
                >
                  Reject
                </Button>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  setReviewAction('approve');
                  setActionError(null);
                }}
                leftIcon={<CheckCircle2 className="h-4 w-4" />}
              >
                Approve institution
              </Button>
            </div>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setSelectedId(null)}>
              Close
            </Button>
          )
        }
      >
        <div className="max-h-[64vh] space-y-4 overflow-y-auto pr-1">
          {detailQuery.isLoading ? (
            <div className="space-y-3" role="status" aria-label="Loading application details">
              <div className="h-5 w-52 animate-pulse rounded bg-[var(--color-surface-sunken)]" />
              <div className="h-24 animate-pulse rounded-xl bg-[var(--color-surface-sunken)]" />
              <div className="h-32 animate-pulse rounded-xl bg-[var(--color-surface-sunken)]" />
            </div>
          ) : null}

          {detailQuery.isError ? (
            <Alert variant="danger" title="Unable to load application">
              {errorDetail(detailQuery.error)}
            </Alert>
          ) : null}

          {detail !== undefined ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <ApplicationStatusBadge status={detail.status} />
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                    detail.emailVerified
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-amber-200 bg-amber-50 text-amber-800'
                  }`}
                >
                  <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {detail.emailVerified ? 'Email verified' : 'Email not verified'}
                </span>
                {detail.schoolId !== null ? (
                  <Badge variant="success">Tenant provisioned</Badge>
                ) : null}
              </div>

              <dl className="grid gap-2.5 sm:grid-cols-2">
                <DetailItem label="Reference" value={detail.reference} mono />
                <DetailItem
                  label="Submitted"
                  value={formatDateTime(detail.submittedAt ?? detail.updatedAt)}
                />
                <DetailItem
                  label="Institution type"
                  value={detail.institutionType?.replaceAll('_', ' ') ?? '—'}
                />
                <DetailItem label="Established" value={detail.establishedYear?.toString() ?? '—'} />
                <DetailItem label="Website" value={detail.websiteUrl ?? '—'} />
                <DetailItem label="Affiliation" value={detail.affiliationBoard ?? '—'} />
                <DetailItem
                  label="Campus address"
                  value={[
                    detail.addressLine1,
                    detail.addressLine2,
                    detail.city,
                    detail.stateRegion,
                    detail.postalCode,
                    detail.country,
                  ]
                    .filter((part): part is string => part !== null && part.length > 0)
                    .join(', ')}
                  wide
                />
                <DetailItem label="Campus phone" value={detail.contactPhone ?? '—'} />
                <DetailItem label="Campus email" value={detail.contactEmail ?? '—'} />
                <DetailItem
                  label="Administrator"
                  value={
                    [detail.adminFirstName, detail.adminLastName].filter(Boolean).join(' ') || '—'
                  }
                />
                <DetailItem label="Designation" value={detail.adminDesignation ?? '—'} />
                <DetailItem label="Admin email" value={detail.adminEmail ?? '—'} />
                <DetailItem label="Admin phone" value={detail.adminPhone ?? '—'} />
              </dl>

              {detail.institutionDescription !== null ? (
                <div className="rounded-xl border border-[var(--color-border-default)] bg-[var(--color-surface-sunken)] p-3">
                  <p className="text-[10.5px] font-bold tracking-[0.07em] uppercase text-[var(--color-text-muted)]">
                    About the institution
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--color-text-primary)]">
                    {detail.institutionDescription}
                  </p>
                </div>
              ) : null}

              <div>
                <h3 className="flex items-center gap-2 text-[11px] font-bold tracking-[0.07em] uppercase text-[var(--color-text-secondary)]">
                  <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                  Documents · {detail.documents.length}
                </h3>
                {detail.documents.length === 0 ? (
                  <p className="mt-2 text-xs text-[var(--color-text-secondary)]">
                    No documents were uploaded.
                  </p>
                ) : (
                  <ul className="mt-2 list-none space-y-2 p-0">
                    {detail.documents.map((document) => (
                      <li
                        key={document.id}
                        className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--color-border-default)] bg-white p-2.5"
                      >
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF4FF] text-[var(--color-brand-primary)]">
                          <FileText className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12.5px] font-semibold text-[var(--color-text-primary)]">
                            {document.fileName}
                          </span>
                          <span className="block text-[11px] text-[var(--color-text-muted)]">
                            {DOCUMENT_TYPE_LABELS[document.type]} ·{' '}
                            {formatFileSize(document.sizeBytes)}
                          </span>
                        </span>
                        <span className="text-[10.5px] font-bold uppercase text-[var(--color-text-muted)]">
                          {document.status}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          loading={downloadingId === document.id}
                          onClick={() =>
                            void handleDownload(detail.id, document.id, document.fileName)
                          }
                          leftIcon={<Download className="h-3.5 w-3.5" />}
                        >
                          Download
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {detail.reviewMessage !== null ? (
                <div className="rounded-xl border border-[#DDE8FA] bg-[#F7FAFF] p-3">
                  <p className="text-[10.5px] font-bold tracking-[0.07em] uppercase text-[var(--color-text-muted)]">
                    Latest review message
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-[12.5px] leading-relaxed text-[var(--color-text-primary)]">
                    {detail.reviewMessage}
                  </p>
                </div>
              ) : null}

              {reviewAction !== null ? (
                <ReviewActionPanel
                  action={reviewAction}
                  application={detail}
                  code={approvalCode}
                  subdomain={approvalSubdomain}
                  message={reviewAction === 'approve' ? approvalMessage : reviewMessage}
                  onCodeChange={setApprovalCode}
                  onSubdomainChange={setApprovalSubdomain}
                  onMessageChange={(value) => {
                    if (reviewAction === 'approve') setApprovalMessage(value);
                    else setReviewMessage(value);
                  }}
                  error={actionError}
                  submitting={
                    approveMutation.isPending ||
                    rejectMutation.isPending ||
                    requestInfoMutation.isPending
                  }
                  onCancel={() => {
                    setReviewAction(null);
                    setActionError(null);
                  }}
                  onConfirm={() => {
                    setActionError(null);
                    if (reviewAction === 'approve') approveMutation.mutate(detail.id);
                    if (reviewAction === 'reject') rejectMutation.mutate(detail.id);
                    if (reviewAction === 'request-info') requestInfoMutation.mutate(detail.id);
                  }}
                />
              ) : null}
            </>
          ) : null}
        </div>
      </Modal>
    </AppShell>
  );
}

function DetailItem({
  label,
  value,
  mono = false,
  wide = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
  wide?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border border-[var(--color-border-default)] bg-white p-2.5 ${wide ? 'sm:col-span-2' : ''}`}
    >
      <dt className="text-[10px] font-bold tracking-[0.07em] uppercase text-[var(--color-text-muted)]">
        {label}
      </dt>
      <dd
        className={`mt-0.5 text-[12.5px] font-semibold break-words text-[var(--color-text-primary)] ${mono ? 'font-mono tracking-[0.03em]' : ''}`}
      >
        {value.length > 0 ? value : '—'}
      </dd>
    </div>
  );
}

function ReviewActionPanel({
  action,
  application,
  code,
  subdomain,
  message,
  onCodeChange,
  onSubdomainChange,
  onMessageChange,
  error,
  submitting,
  onCancel,
  onConfirm,
}: {
  action: Exclude<ReviewAction, null>;
  application: InstitutionApplicationDto;
  code: string;
  subdomain: string;
  message: string;
  onCodeChange: (value: string) => void;
  onSubdomainChange: (value: string) => void;
  onMessageChange: (value: string) => void;
  error: string | null;
  submitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const title =
    action === 'approve'
      ? 'Approve and provision tenant'
      : action === 'reject'
        ? 'Reject application'
        : 'Request additional information';

  return (
    <div className="rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface-sunken)] p-3.5">
      <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)]">
        {action === 'approve' ? (
          <ShieldCheck className="h-4 w-4 text-[var(--color-brand-primary)]" aria-hidden="true" />
        ) : action === 'reject' ? (
          <ShieldAlert
            className="h-4 w-4 text-[var(--color-semantic-danger-fg)]"
            aria-hidden="true"
          />
        ) : (
          <AlertTriangle
            className="h-4 w-4 text-[var(--color-semantic-warning-fg)]"
            aria-hidden="true"
          />
        )}
        {title}
      </h3>

      <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--color-text-secondary)]">
        {action === 'approve'
          ? `This atomically creates an active tenant for ${application.institutionName}, an inactive School Administrator account for ${application.adminEmail ?? 'the administrator'}, and a one-time invitation. Documents are marked verified.`
          : action === 'reject'
            ? 'The applicant receives the reason below by email. No tenant or account is created.'
            : 'The applicant receives this message by email and can securely resume the draft to respond.'}
      </p>

      {action === 'approve' ? (
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          <label className="text-xs font-semibold text-[var(--color-text-secondary)]">
            School code (optional)
            <input
              value={code}
              onChange={(event) => onCodeChange(event.target.value.toUpperCase())}
              placeholder="Auto-generated"
              className="mt-1 min-h-[38px] w-full rounded-lg border border-[var(--color-border-strong)] bg-white px-3 font-mono text-xs text-[var(--color-text-primary)] focus:border-[var(--color-brand-primary)] focus:ring-2 focus:ring-[var(--color-brand-primary)]/20 focus:outline-none"
            />
          </label>
          <label className="text-xs font-semibold text-[var(--color-text-secondary)]">
            Subdomain (optional)
            <input
              value={subdomain}
              onChange={(event) => onSubdomainChange(event.target.value.toLowerCase())}
              placeholder="Auto-generated from name"
              className="mt-1 min-h-[38px] w-full rounded-lg border border-[var(--color-border-strong)] bg-white px-3 font-mono text-xs text-[var(--color-text-primary)] focus:border-[var(--color-brand-primary)] focus:ring-2 focus:ring-[var(--color-brand-primary)]/20 focus:outline-none"
            />
          </label>
        </div>
      ) : null}

      <label className="mt-3 block text-xs font-semibold text-[var(--color-text-secondary)]">
        {action === 'approve'
          ? 'Approval note (optional)'
          : action === 'reject'
            ? 'Rejection reason'
            : 'Information requested'}
        <textarea
          value={message}
          onChange={(event) => onMessageChange(event.target.value)}
          rows={3}
          required={action !== 'approve'}
          className="mt-1 w-full rounded-lg border border-[var(--color-border-strong)] bg-white px-3 py-2 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-brand-primary)] focus:ring-2 focus:ring-[var(--color-brand-primary)]/20 focus:outline-none"
        />
      </label>

      {error !== null ? (
        <p
          role="alert"
          className="mt-2 text-xs font-semibold text-[var(--color-semantic-danger-fg)]"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button
          variant={action === 'reject' ? 'danger' : 'primary'}
          size="sm"
          loading={submitting}
          disabled={
            action === 'approve'
              ? false
              : action === 'reject'
                ? message.trim().length < 10
                : message.trim().length < 10
          }
          onClick={onConfirm}
        >
          {action === 'approve'
            ? 'Confirm approval'
            : action === 'reject'
              ? 'Confirm rejection'
              : 'Send request'}
        </Button>
      </div>
    </div>
  );
}
