import type {
  ApiMeta,
  ApproveInstitutionApplicationResultDto,
  CreateInstitutionApplicationResultDto,
  InstitutionApplicationDocumentDto,
  InstitutionApplicationDto,
  InstitutionApplicationStatusDto,
  InstitutionApplicationSummaryDto,
  InstitutionDocumentType,
  SubmitInstitutionApplicationResultDto,
  VerifyInstitutionEmailResultDto,
} from '@fsd-sdg4/contracts';
import type {
  ApproveInstitutionApplicationInput,
  InstitutionApplicationFilterQuery,
  RejectInstitutionApplicationInput,
  RequestInstitutionInformationInput,
  SubmitInstitutionApplicationInput,
  UpdateInstitutionApplicationInput,
} from '@fsd-sdg4/validation';
import { apiRequest } from '@/lib/apiClient';

function getApiBaseUrl(): string {
  const configured = import.meta.env['VITE_API_BASE_URL'] as string | undefined;
  if (configured !== undefined && configured.trim().length > 0) {
    return configured.replace(/\/+$/, '');
  }
  return '';
}

function registrationHeaders(token: string): Record<string, string> {
  return { 'X-Registration-Token': token };
}

export async function createInstitutionApplicationRequest(
  institutionName: string,
): Promise<CreateInstitutionApplicationResultDto> {
  const response = await apiRequest<CreateInstitutionApplicationResultDto>(
    '/api/v1/institution-registration/applications',
    { method: 'POST', body: { institutionName } },
  );
  return response.data;
}

export async function fetchInstitutionApplicationRequest(
  reference: string,
  token: string,
): Promise<InstitutionApplicationDto> {
  const response = await apiRequest<InstitutionApplicationDto>(
    `/api/v1/institution-registration/applications/${encodeURIComponent(reference)}`,
    { method: 'GET', headers: registrationHeaders(token) },
  );
  return response.data;
}

export async function updateInstitutionApplicationRequest(
  reference: string,
  token: string,
  patch: UpdateInstitutionApplicationInput,
): Promise<InstitutionApplicationDto> {
  const response = await apiRequest<InstitutionApplicationDto>(
    `/api/v1/institution-registration/applications/${encodeURIComponent(reference)}`,
    { method: 'PATCH', headers: registrationHeaders(token), body: patch },
  );
  return response.data;
}

export async function uploadInstitutionDocumentRequest(
  reference: string,
  token: string,
  file: File,
  type: InstitutionDocumentType,
): Promise<InstitutionApplicationDocumentDto> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('type', type);

  const response = await apiRequest<InstitutionApplicationDocumentDto>(
    `/api/v1/institution-registration/applications/${encodeURIComponent(reference)}/documents`,
    {
      method: 'POST',
      headers: registrationHeaders(token),
      body: formData,
      timeoutMs: 60_000,
    },
  );
  return response.data;
}

export async function deleteInstitutionDocumentRequest(
  reference: string,
  token: string,
  documentId: string,
): Promise<void> {
  await apiRequest<{ deleted: boolean }>(
    `/api/v1/institution-registration/applications/${encodeURIComponent(reference)}/documents/${encodeURIComponent(documentId)}`,
    { method: 'DELETE', headers: registrationHeaders(token) },
  );
}

export async function submitInstitutionApplicationRequest(
  reference: string,
  token: string,
  payload: SubmitInstitutionApplicationInput,
): Promise<SubmitInstitutionApplicationResultDto> {
  const response = await apiRequest<SubmitInstitutionApplicationResultDto>(
    `/api/v1/institution-registration/applications/${encodeURIComponent(reference)}/submit`,
    { method: 'POST', headers: registrationHeaders(token), body: payload, timeoutMs: 60_000 },
  );
  return response.data;
}

export async function resendInstitutionVerificationRequest(
  reference: string,
  token: string,
): Promise<{ delivered: boolean; verificationExpiresAt: string; verificationUrl?: string }> {
  const response = await apiRequest<{
    delivered: boolean;
    verificationExpiresAt: string;
    verificationUrl?: string;
  }>('/api/v1/institution-registration/resend-verification', {
    method: 'POST',
    headers: registrationHeaders(token),
    body: { reference },
  });
  return response.data;
}

export async function verifyInstitutionEmailRequest(
  token: string,
): Promise<VerifyInstitutionEmailResultDto> {
  const response = await apiRequest<VerifyInstitutionEmailResultDto>(
    '/api/v1/institution-registration/verify-email',
    { method: 'POST', body: { token } },
  );
  return response.data;
}

export async function fetchInstitutionApplicationStatusRequest(
  reference: string,
): Promise<InstitutionApplicationStatusDto> {
  const response = await apiRequest<InstitutionApplicationStatusDto>(
    `/api/v1/institution-registration/status/${encodeURIComponent(reference)}`,
    { method: 'GET' },
  );
  return response.data;
}

// ─── Super Admin review ─────────────────────────────────────────────────────

export async function fetchInstitutionApplicationsRequest(
  query: InstitutionApplicationFilterQuery,
): Promise<{ items: InstitutionApplicationSummaryDto[]; meta?: ApiMeta }> {
  const params = new URLSearchParams();
  if (query.status !== undefined) params.set('status', query.status);
  if (query.search !== undefined) params.set('search', query.search);
  params.set('page', String(query.page));
  params.set('limit', String(query.limit));

  const response = await apiRequest<{
    items: InstitutionApplicationSummaryDto[];
    meta?: ApiMeta;
  }>(`/api/v1/super-admin/institution-applications?${params.toString()}`, { method: 'GET' });
  return response.data;
}

export async function fetchInstitutionApplicationDetailRequest(
  id: string,
): Promise<InstitutionApplicationDto> {
  const response = await apiRequest<InstitutionApplicationDto>(
    `/api/v1/super-admin/institution-applications/${encodeURIComponent(id)}`,
    { method: 'GET' },
  );
  return response.data;
}

export async function startInstitutionReviewRequest(
  id: string,
): Promise<InstitutionApplicationDto> {
  const response = await apiRequest<InstitutionApplicationDto>(
    `/api/v1/super-admin/institution-applications/${encodeURIComponent(id)}/start-review`,
    { method: 'POST' },
  );
  return response.data;
}

export async function approveInstitutionApplicationRequest(
  id: string,
  input: ApproveInstitutionApplicationInput,
): Promise<ApproveInstitutionApplicationResultDto> {
  const response = await apiRequest<ApproveInstitutionApplicationResultDto>(
    `/api/v1/super-admin/institution-applications/${encodeURIComponent(id)}/approve`,
    { method: 'POST', body: input },
  );
  return response.data;
}

export async function rejectInstitutionApplicationRequest(
  id: string,
  input: RejectInstitutionApplicationInput,
): Promise<InstitutionApplicationDto> {
  const response = await apiRequest<InstitutionApplicationDto>(
    `/api/v1/super-admin/institution-applications/${encodeURIComponent(id)}/reject`,
    { method: 'POST', body: input },
  );
  return response.data;
}

export async function requestInstitutionInformationRequest(
  id: string,
  input: RequestInstitutionInformationInput,
): Promise<InstitutionApplicationDto> {
  const response = await apiRequest<InstitutionApplicationDto>(
    `/api/v1/super-admin/institution-applications/${encodeURIComponent(id)}/request-info`,
    { method: 'POST', body: input },
  );
  return response.data;
}

export async function downloadInstitutionDocumentRequest(
  applicationId: string,
  documentId: string,
  fileName: string,
): Promise<void> {
  const url = `${getApiBaseUrl()}/api/v1/super-admin/institution-applications/${encodeURIComponent(applicationId)}/documents/${encodeURIComponent(documentId)}`;
  const response = await fetch(url, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/octet-stream' },
  });

  if (!response.ok) {
    throw new Error(`Unable to download document (HTTP ${response.status}).`);
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}
