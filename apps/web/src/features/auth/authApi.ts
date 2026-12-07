import { API_ROUTES, type UserRole } from '@fsd-sdg4/contracts';
import { apiGet, apiPost } from '@/lib/apiClient';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  roles?: UserRole[];
  schoolId: string | null;
  status: string;
  permissions: string[];
}

export interface LoginCredentials {
  email: string;
  password: string;
}

interface AuthUserEnvelope {
  user: AuthUser;
}

export async function fetchMe(signal?: AbortSignal): Promise<AuthUser> {
  const data = await apiGet<AuthUserEnvelope>(API_ROUTES.AUTH.ME, signal ? { signal } : undefined);
  return data.user;
}

export async function loginRequest(credentials: LoginCredentials): Promise<AuthUser> {
  const data = await apiPost<AuthUserEnvelope>(API_ROUTES.AUTH.LOGIN, credentials);
  return data.user;
}

export async function logoutRequest(): Promise<void> {
  await apiPost<unknown>(API_ROUTES.AUTH.LOGOUT);
}

export async function requestPasswordResetOtp(email: string): Promise<{ message: string }> {
  return apiPost<{ message: string }>(API_ROUTES.AUTH.FORGOT_PASSWORD, { email });
}

export async function verifyPasswordResetOtp(payload: {
  email: string;
  otp: string;
}): Promise<{ verified: boolean; resetToken: string; email: string }> {
  return apiPost<{ verified: boolean; resetToken: string; email: string }>(
    API_ROUTES.AUTH.VERIFY_RESET_OTP,
    payload,
  );
}

export async function resetPasswordWithToken(payload: {
  token: string;
  newPassword: string;
}): Promise<{ reset: boolean }> {
  return apiPost<{ reset: boolean }>(API_ROUTES.AUTH.RESET_PASSWORD, payload);
}
