import {
  API_ROUTES,
  type ChildAcademicReportDto,
  type ChildAssignmentsResponseDto,
  type ChildAttendanceMonthSummaryDto,
  type ChildSupportPlanDto,
  type ParentAbsenceNoteResponseDto,
  type ParentChildSummaryDto,
  type ParentFamilyOverviewDto,
  type ParentMessageDto,
  type ParentMessagesResponseDto,
} from '@fsd-sdg4/contracts';
import { apiGet, apiPatch, apiPost } from '@/lib/apiClient';

export function fetchParentOverview(signal?: AbortSignal): Promise<ParentFamilyOverviewDto> {
  return apiGet<ParentFamilyOverviewDto>(
    API_ROUTES.PARENT.OVERVIEW,
    signal ? { signal } : undefined,
  );
}

export function fetchLinkedChildren(signal?: AbortSignal): Promise<ParentChildSummaryDto[]> {
  return apiGet<ParentChildSummaryDto[]>(
    API_ROUTES.PARENT.CHILDREN,
    signal ? { signal } : undefined,
  );
}

export function fetchChildAttendance(
  studentId: string,
  month?: string,
  signal?: AbortSignal,
  year?: number,
): Promise<ChildAttendanceMonthSummaryDto> {
  const base = API_ROUTES.PARENT.CHILD_ATTENDANCE.replace(':studentId', studentId);
  const params = new URLSearchParams();
  if (month) params.set('month', month);
  if (year !== undefined) params.set('year', String(year));
  const query = params.toString();
  const url = query ? `${base}?${query}` : base;
  return apiGet<ChildAttendanceMonthSummaryDto>(url, signal ? { signal } : undefined);
}

export function submitAbsenceNote(
  studentId: string,
  payload: { attendanceRecordId: string; reason: string },
): Promise<ParentAbsenceNoteResponseDto> {
  const url = API_ROUTES.PARENT.ABSENCE_NOTES.replace(':studentId', studentId);
  return apiPost<ParentAbsenceNoteResponseDto>(url, payload);
}

export function fetchChildAssignments(
  studentId: string,
  signal?: AbortSignal,
): Promise<ChildAssignmentsResponseDto> {
  const url = API_ROUTES.PARENT.CHILD_ASSIGNMENTS.replace(':studentId', studentId);
  return apiGet<ChildAssignmentsResponseDto>(url, signal ? { signal } : undefined);
}

export function fetchChildGrades(
  studentId: string,
  signal?: AbortSignal,
  filters?: { term?: string; subjectId?: string },
): Promise<ChildAcademicReportDto> {
  const base = API_ROUTES.PARENT.CHILD_GRADES.replace(':studentId', studentId);
  const params = new URLSearchParams();
  if (filters?.term && filters.term !== 'ALL') params.set('term', filters.term);
  if (filters?.subjectId && filters.subjectId !== 'ALL') params.set('subjectId', filters.subjectId);
  const query = params.toString();
  const url = query ? `${base}?${query}` : base;
  return apiGet<ChildAcademicReportDto>(url, signal ? { signal } : undefined);
}

export function fetchChildReportCard(
  studentId: string,
  signal?: AbortSignal,
  term?: string,
): Promise<ChildAcademicReportDto> {
  const base = API_ROUTES.PARENT.CHILD_REPORT_CARD.replace(':studentId', studentId);
  const url = term && term !== 'ALL' ? `${base}?term=${encodeURIComponent(term)}` : base;
  return apiGet<ChildAcademicReportDto>(url, signal ? { signal } : undefined);
}

export function fetchChildSupportPlans(
  studentId: string,
  signal?: AbortSignal,
): Promise<ChildSupportPlanDto[]> {
  const url = API_ROUTES.PARENT.CHILD_SUPPORT_PLANS.replace(':studentId', studentId);
  return apiGet<ChildSupportPlanDto[]>(url, signal ? { signal } : undefined);
}

export function updateChildSupportAction(
  studentId: string,
  actionId: string,
  status: 'PENDING' | 'COMPLETED',
): Promise<{ id: string; status: 'PENDING' | 'COMPLETED'; completedAt: string | null }> {
  const url = API_ROUTES.PARENT.SUPPORT_ACTION_UPDATE.replace(':studentId', studentId).replace(
    ':actionId',
    actionId,
  );
  return apiPatch<{ id: string; status: 'PENDING' | 'COMPLETED'; completedAt: string | null }>(
    url,
    { status },
  );
}

export function fetchChildMessages(
  studentId: string,
  signal?: AbortSignal,
): Promise<ParentMessagesResponseDto> {
  const url = API_ROUTES.PARENT.CHILD_MESSAGES.replace(':studentId', studentId);
  return apiGet<ParentMessagesResponseDto>(url, signal ? { signal } : undefined);
}

export function sendChildMessage(
  studentId: string,
  payload: { teacherUserId: string; subject: string; body: string },
): Promise<ParentMessageDto> {
  const url = API_ROUTES.PARENT.CHILD_MESSAGES.replace(':studentId', studentId);
  return apiPost<ParentMessageDto>(url, payload);
}
