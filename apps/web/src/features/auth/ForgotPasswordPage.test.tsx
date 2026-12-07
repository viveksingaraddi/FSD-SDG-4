import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '@/components/ui';
import { AuthProvider } from './AuthContext';
import { ForgotPasswordPage } from './ForgotPasswordPage';
import { LoginPage } from './LoginPage';
import * as authApi from './authApi';

function renderAuthFlow(initialPath = '/forgot-password') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: 0 }, mutations: { retry: 0 } },
  });

  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            success: false,
            status: 401,
            title: 'Unauthorized',
            detail: 'Not authenticated',
          }),
          { status: 401, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    ),
  );

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Forgot Password with Gmail OTP Flow', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('displays a Forgot password? link on the Login page', async () => {
    renderAuthFlow('/login');
    const link = await screen.findByRole('link', { name: /Forgot password\?/i });
    expect(link).toHaveAttribute('href', '/forgot-password');
  });

  it('guides user through email request, 6-digit Gmail OTP verification, and password reset', async () => {
    const reqSpy = vi.spyOn(authApi, 'requestPasswordResetOtp').mockResolvedValueOnce({
      message:
        'If an active account matches that email address, a 6-digit verification OTP has been sent to your email.',
    });
    const verifySpy = vi.spyOn(authApi, 'verifyPasswordResetOtp').mockResolvedValueOnce({
      verified: true,
      resetToken: 'verified-single-use-reset-token-1234',
      email: 'student1@greenfield.example.invalid',
    });
    const resetSpy = vi.spyOn(authApi, 'resetPasswordWithToken').mockResolvedValueOnce({
      reset: true,
    });

    renderAuthFlow('/forgot-password');

    // Step 1: Email entry
    const emailInput = screen.getByLabelText(/Account email/i);
    fireEvent.change(emailInput, { target: { value: 'student1@greenfield.example.invalid' } });
    fireEvent.click(screen.getByRole('button', { name: /Send 6-Digit Gmail OTP/i }));

    await waitFor(() => {
      expect(reqSpy).toHaveBeenCalledWith('student1@greenfield.example.invalid');
    });

    // Step 2: 6-digit OTP entry
    const otpInput = await screen.findByLabelText(/6-Digit Verification OTP/i);
    fireEvent.change(otpInput, { target: { value: '482915' } });
    fireEvent.click(screen.getByRole('button', { name: /Verify OTP & Continue/i }));

    await waitFor(() => {
      expect(verifySpy).toHaveBeenCalledWith({
        email: 'student1@greenfield.example.invalid',
        otp: '482915',
      });
    });

    // Step 3: Establish new password
    const newPassInput = await screen.findByLabelText(/^New password/i);
    const confirmPassInput = screen.getByLabelText(/Confirm new password/i);
    fireEvent.change(newPassInput, { target: { value: 'NewStudentPass#2026' } });
    fireEvent.change(confirmPassInput, { target: { value: 'NewStudentPass#2026' } });
    fireEvent.click(screen.getByRole('button', { name: /Reset Password & Sign In/i }));

    await waitFor(() => {
      expect(resetSpy).toHaveBeenCalledWith({
        token: 'verified-single-use-reset-token-1234',
        newPassword: 'NewStudentPass#2026',
      });
    });

    // Redirects back to Login with success banner
    expect(await screen.findByText('Password Reset Successful')).toBeInTheDocument();
  });
});
