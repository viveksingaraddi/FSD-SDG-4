import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileCheck2,
  FileSearch,
  FileText,
  Inbox,
  MailCheck,
  RefreshCw,
  Search,
  SearchX,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import type {
  InstitutionApplicationDto,
  InstitutionApplicationStatus,
  InstitutionApplicationSummaryDto,
} from '@fsd-sdg4/contracts';
import { AppShell } from '@/components/layout/AppShell';
import { Button, DetailDrawer, Skeleton, useToast } from '@/components/ui';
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

/** Banner shortcuts mirror the three actionable queue states. */
const BANNER_SHORTCUTS: { value: StatusFilter; label: string; dot: string }[] = [
  { value: 'SUBMITTED', label: 'Submitted', dot: 'bg-sky-300' },
  { value: 'UNDER_REVIEW', label: 'Under review', dot: 'bg-indigo-300' },
  { value: 'ADDITIONAL_INFORMATION_REQUIRED', label: 'Info needed', dot: 'bg-amber-300' },
];

const PAGE_SIZE = 20;

const STATUS_FILTER_VALUES = FILTERS.map((item) => item.value);

function isStatusFilter(value: string | null): value is StatusFilter {
  return value !== null && STATUS_FILTER_VALUES.includes(value as StatusFilter);
}

/** Dark-theme chip palette (>= 4.5:1 on the slate surface). */
function statusToneClasses(status: InstitutionApplicationStatus): string {
  const tone = APPLICATION_STATUS_META[status].tone;
  switch (tone) {
    case 'success':
      return 'border-emerald-400/25 bg-emerald-400/10 text-emerald-200';
    case 'danger':
      return 'border-red-400/25 bg-red-400/10 text-red-200';
    case 'progress':
      return 'border-sky-400/25 bg-sky-400/10 text-sky-200';
    default:
      return 'border-amber-400/25 bg-amber-400/10 text-amber-100';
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
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${statusToneClasses(status)}`}
    >
      {statusIcon(status)}
      {APPLICATION_STATUS_META[status].label}
    </span>
  );
}

function formatRelative(value: string | null | undefined): string {
  if (value === null || value === undefined || value.length === 0) return '—';
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return '—';
  const diffMs = Date.now() - timestamp;
  if (diffMs < 0) return 'just now';
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function errorDetail(error: unknown): string {
  if (error instanceof ApiClientError) return error.detail;
  if (error instanceof Error) return error.message;
  return 'The request could not be completed.';
}

/** Dark-theme alert used for page and action failures. */
function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-[var(--radius-control)] border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 text-red-200/90">{children}</p>
      </div>
    </div>
  );
}

function EmptyRequests({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-indigo-400/20 bg-indigo-400/10 text-indigo-200">
        {icon}
      </span>
      <h2 className="mt-3 text-sm font-semibold text-slate-100">{title}</h2>
      <p className="mt-1 max-w-[52ch] text-xs leading-relaxed text-slate-400">{description}</p>
      <div className="mt-4">{action}</div>
    </div>
  );
}

export default function InstitutionRequestsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const statusFilter = useMemo<StatusFilter>(() => {
    const raw = searchParams.get('status');
    return isStatusFilter(raw) ? raw : 'ALL';
  }, [searchParams]);

  const search = (searchParams.get('q') ?? '').trim();

  const page = useMemo(() => {
    const raw = Number.parseInt(searchParams.get('page') ?? '1', 10);
    return Number.isFinite(raw) && raw > 0 ? raw : 1;
  }, [searchParams]);

  const updateQuery = useCallback(
    (updates: Record<string, string | null>) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          for (const [key, value] of Object.entries(updates)) {
            if (value === null || value.length === 0) next.delete(key);
            else next.set(key, value);
          }
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const [searchInput, setSearchInput] = useState(search);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reviewAction, setReviewAction] = useState<ReviewAction>(null);
  const [approvalCode, setApprovalCode] = useState('');
  const [approvalSubdomain, setApprovalSubdomain] = useState('');
  const [approvalMessage, setApprovalMessage] = useState('');
  const [reviewMessage, setReviewMessage] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Keep the input in step with the URL when it changes from outside (back/forward,
  // filter shortcuts) while leaving in-progress typing untouched.
  useEffect(() => {
    setSearchInput((current) => (current.trim() === search ? current : search));
  }, [search]);

  // 300ms debounce: typing commits to the query string and resets to page 1.
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === search) return undefined;
    const timer = window.setTimeout(() => {
      updateQuery({ q: trimmed, page: null });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, search, updateQuery]);

  // "/" focuses search from anywhere on the page (unless already typing).
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      event.preventDefault();
      searchRef.current?.focus();
      searchRef.current?.select();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const applyStatusFilter = useCallback(
    (value: StatusFilter) => {
      updateQuery({ status: value === 'ALL' ? null : value, page: null });
    },
    [updateQuery],
  );

  const filter = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      search,
      ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
    }),
    [page, search, statusFilter],
  );

  const listQuery = useQuery({
    queryKey: ['institution-applications', filter],
    queryFn: () => fetchInstitutionApplicationsRequest(filter),
    staleTime: 15_000,
  });

  // Per-status counts for the filter pills. Uses the existing list endpoint with
  // limit=1 and shares the invalidation prefix with the main list.
  const facetQueries = useQueries({
    queries: FILTERS.map((item) => ({
      queryKey: ['institution-applications', 'count', item.value],
      queryFn: () =>
        fetchInstitutionApplicationsRequest({
          page: 1,
          limit: 1,
          search: '',
          ...(item.value === 'ALL' ? {} : { status: item.value }),
        }),
      staleTime: 60_000,
    })),
  });

  const counts = useMemo(() => {
    const map = new Map<StatusFilter, number | undefined>();
    FILTERS.forEach((item, index) => {
      map.set(item.value, facetQueries[index]?.data?.meta?.total);
    });
    return map;
  }, [facetQueries]);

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

  const isBusy = listQuery.isPending || listQuery.isFetching;
  const hasRows = applications.length > 0;
  const activeFilterLabel =
    FILTERS.find((item) => item.value === statusFilter)?.label ?? 'this status';

  const openDetail = (application: InstitutionApplicationSummaryDto): void => {
    setSelectedId(application.id);
    setReviewAction(null);
    setActionError(null);
    setReviewMessage('');
    setApprovalCode('');
    setApprovalSubdomain('');
    setApprovalMessage('');
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    updateQuery({ q: searchInput.trim(), page: null });
  };

  const clearSearch = (): void => {
    setSearchInput('');
    updateQuery({ q: null, page: null });
    searchRef.current?.focus();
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

  const emptyState = (() => {
    if (search.length > 0) {
      return (
        <EmptyRequests
          icon={<SearchX className="h-5 w-5" aria-hidden="true" />}
          title={`No results for “${search}”`}
          description="Try a different institution name, reference, or administrator email."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={clearSearch}
              leftIcon={<X className="h-3.5 w-3.5" />}
            >
              Clear search
            </Button>
          }
        />
      );
    }
    if (statusFilter !== 'ALL') {
      return (
        <EmptyRequests
          icon={<FileSearch className="h-5 w-5" aria-hidden="true" />}
          title={`No requests in “${activeFilterLabel}”`}
          description={`Nothing is currently awaiting action in ${activeFilterLabel}.`}
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => applyStatusFilter('ALL')}
              leftIcon={<X className="h-3.5 w-3.5" />}
            >
              Clear filter
            </Button>
          }
        />
      );
    }
    return (
      <EmptyRequests
        icon={<Inbox className="h-5 w-5" aria-hidden="true" />}
        title="No applications yet"
        description="Only email-verified applications appear here — drafts and unverified submissions stay hidden."
        action={
          <Button
            variant="outline"
            size="sm"
            loading={listQuery.isFetching}
            onClick={() => void listQuery.refetch()}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh queue
          </Button>
        }
      />
    );
  })();

  return (
    <AppShell
      title="Institution Requests"
      breadcrumbs={[{ label: 'Platform', to: '/super-admin' }, { label: 'Institution requests' }]}
    >
      <div className="edv-page space-y-5 pb-24">
        <section className="relative overflow-hidden rounded-[var(--radius-xl)] border border-white/10 bg-[linear-gradient(135deg,#0B1530_0%,#13214A_58%,#173A8F_100%)] px-5 py-4 text-white shadow-lg sm:px-7 sm:py-5">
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
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10.5px] font-bold tracking-[0.12em] text-[#C9DBFF] uppercase">
                <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                Platform governance
              </p>
              <h1 className="mt-2.5 font-heading-jakarta text-2xl font-extrabold tracking-[-0.02em] sm:text-[28px]">
                Institution onboarding requests
              </h1>
              <p className="mt-2 max-w-[60ch] text-[13px] leading-relaxed text-[#B4C0DC]">
                Every verified application, document, and administrator record in one review
                surface. Approval provisions an isolated tenant and sends the administrator
                invitation; nothing is created before approval.
              </p>
            </div>

            <div className="flex min-w-0 flex-col items-start gap-2.5 sm:items-end">
              <Button
                variant="ghost"
                onClick={() => void listQuery.refetch()}
                loading={listQuery.isFetching}
                leftIcon={<RefreshCw className="h-4 w-4" />}
                className="text-white/90 hover:bg-white/10 hover:text-white"
              >
                Refresh
              </Button>
              <div className="flex flex-wrap items-center gap-2">
                {BANNER_SHORTCUTS.map((shortcut) => {
                  const count = counts.get(shortcut.value);
                  const active = statusFilter === shortcut.value;
                  return (
                    <button
                      key={shortcut.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => applyStatusFilter(shortcut.value)}
                      className={`inline-flex min-h-[32px] items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 ${
                        active
                          ? 'border-white/40 bg-white/20 text-white'
                          : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${shortcut.dot}`}
                        aria-hidden="true"
                      />
                      {shortcut.label}
                      <span className="tabular-nums text-white">
                        {count === undefined ? '—' : count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[var(--radius-xl)] border border-white/10 bg-[var(--color-surface-elevated)] p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="group"
              aria-label="Filter by status"
              className="-mx-1 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 lg:pb-0"
            >
              {FILTERS.map((filterItem) => {
                const active = statusFilter === filterItem.value;
                const count = counts.get(filterItem.value);
                return (
                  <button
                    key={filterItem.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => applyStatusFilter(filterItem.value)}
                    className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border px-3 text-xs font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)] lg:min-h-[36px] ${
                      active
                        ? 'border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700'
                        : 'border-white/15 bg-transparent text-slate-300 hover:bg-white/5 hover:text-slate-100'
                    }`}
                  >
                    <span>{filterItem.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {count === undefined ? '—' : count}
                    </span>
                  </button>
                );
              })}
            </div>

            <form
              role="search"
              onSubmit={handleSearchSubmit}
              className="flex w-full items-center gap-2 lg:w-auto lg:max-w-xs"
            >
              <label htmlFor="institution-request-search" className="sr-only">
                Search institution requests
              </label>
              <p id="institution-request-search-hint" className="sr-only">
                Press the slash key to focus this field. Results update as you type.
              </p>
              <div className="relative w-full">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
                  aria-hidden="true"
                />
                <input
                  ref={searchRef}
                  id="institution-request-search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  aria-describedby="institution-request-search-hint"
                  placeholder="Search name, reference, or email"
                  className="min-h-[44px] w-full rounded-[var(--radius-control)] border border-white/15 bg-[var(--color-surface-canvas)] pr-9 pl-9 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none md:min-h-[40px] [&::-webkit-search-cancel-button]:appearance-none"
                />
                {searchInput.length > 0 ? (
                  <button
                    type="button"
                    onClick={clearSearch}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-1.5 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[var(--color-text-muted)] transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <kbd
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border border-white/15 px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-text-muted)]"
                  >
                    /
                  </kbd>
                )}
              </div>
            </form>
          </div>

          {listQuery.isError ? (
            <div className="mt-4">
              <Notice title="Unable to load institution requests">
                {errorDetail(listQuery.error)}
              </Notice>
            </div>
          ) : null}

          {hasRows && !isBusy && !listQuery.isError ? (
            <div className="mt-4 hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_80px] gap-3 border-b border-white/10 px-3 pb-2 text-[10.5px] font-bold tracking-[0.07em] text-slate-400 uppercase lg:grid">
              <span>Institution</span>
              <span>Administrator</span>
              <span>Status</span>
              <span>Submitted</span>
              <span className="text-right">Docs</span>
            </div>
          ) : null}

          <div aria-busy={isBusy}>
            {isBusy ? (
              <div
                className="mt-4 space-y-2"
                role="status"
                aria-label="Loading institution requests"
              >
                {Array.from({ length: 5 }).map((_, index) => (
                  <Skeleton key={index} className="h-16 w-full rounded-xl" />
                ))}
              </div>
            ) : listQuery.isError ? null : applications.length === 0 ? (
              emptyState
            ) : (
              <ul className="mt-2 list-none divide-y divide-white/5 p-0">
                {applications.map((application) => {
                  const submittedAt = application.submittedAt ?? application.updatedAt;
                  return (
                    <li key={application.id}>
                      <button
                        type="button"
                        onClick={() => openDetail(application)}
                        className="group grid w-full grid-cols-1 gap-2 rounded-lg px-3 py-3 text-left transition-colors duration-150 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_80px] lg:items-center lg:gap-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[var(--color-text-primary)]">
                            {application.institutionName}
                          </p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--color-text-muted)]">
                            <span className="font-mono font-semibold tracking-[0.03em] text-indigo-300">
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
                          <time dateTime={submittedAt} title={formatDateTime(submittedAt)}>
                            <span className="group-hover:hidden group-focus-visible:hidden">
                              {formatRelative(submittedAt)}
                            </span>
                            <span className="hidden group-hover:inline group-focus-visible:inline">
                              {formatDateTime(submittedAt)}
                            </span>
                          </time>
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
                  );
                })}
              </ul>
            )}
          </div>

          {!listQuery.isError ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs text-slate-400">
              <p className="m-0">
                {total} verified application{total === 1 ? '' : 's'}
                {totalPages > 1 ? ` · page ${page} of ${totalPages}` : ''}
              </p>
              {totalPages > 1 ? (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1 || listQuery.isFetching}
                    aria-disabled={page <= 1 || listQuery.isFetching}
                    onClick={() => updateQuery({ page: page - 1 > 1 ? String(page - 1) : null })}
                    leftIcon={<ChevronLeft className="h-4 w-4" />}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages || listQuery.isFetching}
                    aria-disabled={page >= totalPages || listQuery.isFetching}
                    onClick={() => updateQuery({ page: String(page + 1) })}
                    rightIcon={<ChevronRight className="h-4 w-4" />}
                  >
                    Next
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>

        <p className="text-[11.5px] leading-relaxed text-[var(--color-text-muted)]">
          Looking for an existing tenant?{' '}
          <Link to="/super-admin/schools" className="font-semibold text-indigo-300 hover:underline">
            Open the schools directory
          </Link>
          .
        </p>
      </div>

      <DetailDrawer
        open={selectedId !== null}
        onClose={() => {
          setSelectedId(null);
          setReviewAction(null);
          setActionError(null);
        }}
        title={detail?.institutionName ?? 'Institution application'}
        subtitle={
          detail !== undefined
            ? `${detail.reference} · ${APPLICATION_STATUS_META[detail.status].label}`
            : 'Loading verified application details…'
        }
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
        <div className="space-y-4">
          {detailQuery.isLoading ? (
            <div className="space-y-3" role="status" aria-label="Loading application details">
              <Skeleton className="h-5 w-52" />
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-32 w-full rounded-xl" />
            </div>
          ) : null}

          {detailQuery.isError ? (
            <Notice title="Unable to load application">{errorDetail(detailQuery.error)}</Notice>
          ) : null}

          {detail !== undefined ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <ApplicationStatusBadge status={detail.status} />
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                    detail.emailVerified
                      ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-200'
                      : 'border-amber-400/25 bg-amber-400/10 text-amber-100'
                  }`}
                >
                  <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {detail.emailVerified ? 'Email verified' : 'Email not verified'}
                </span>
                {detail.schoolId !== null ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-bold text-emerald-200">
                    <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Tenant provisioned
                  </span>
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
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <p className="text-[10.5px] font-bold tracking-[0.07em] text-slate-400 uppercase">
                    About the institution
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--color-text-primary)]">
                    {detail.institutionDescription}
                  </p>
                </div>
              ) : null}

              <div>
                <h3 className="flex items-center gap-2 text-[11px] font-bold tracking-[0.07em] text-slate-400 uppercase">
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
                        className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-2.5"
                      >
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-indigo-300">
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
                        <span className="text-[10.5px] font-bold text-slate-400 uppercase">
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
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <p className="text-[10.5px] font-bold tracking-[0.07em] text-slate-400 uppercase">
                    Latest review message
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed whitespace-pre-wrap text-[var(--color-text-primary)]">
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
      </DetailDrawer>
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
      className={`rounded-xl border border-white/10 bg-white/[0.02] p-2.5 ${wide ? 'sm:col-span-2' : ''}`}
    >
      <dt className="text-[10px] font-bold tracking-[0.07em] text-slate-400 uppercase">{label}</dt>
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
    <div className="rounded-xl border border-white/15 bg-white/[0.04] p-3.5">
      <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)]">
        {action === 'approve' ? (
          <ShieldCheck className="h-4 w-4 text-indigo-300" aria-hidden="true" />
        ) : action === 'reject' ? (
          <ShieldAlert className="h-4 w-4 text-red-300" aria-hidden="true" />
        ) : (
          <AlertTriangle className="h-4 w-4 text-amber-300" aria-hidden="true" />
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
              className="mt-1 min-h-[38px] w-full rounded-lg border border-white/15 bg-[var(--color-surface-canvas)] px-3 font-mono text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none"
            />
          </label>
          <label className="text-xs font-semibold text-[var(--color-text-secondary)]">
            Subdomain (optional)
            <input
              value={subdomain}
              onChange={(event) => onSubdomainChange(event.target.value.toLowerCase())}
              placeholder="Auto-generated from name"
              className="mt-1 min-h-[38px] w-full rounded-lg border border-white/15 bg-[var(--color-surface-canvas)] px-3 font-mono text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none"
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
          className="mt-1 w-full rounded-lg border border-white/15 bg-[var(--color-surface-canvas)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none"
        />
      </label>

      {error !== null ? (
        <p role="alert" className="mt-2 text-xs font-semibold text-red-200">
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
          disabled={action === 'approve' ? false : message.trim().length < 10}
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
