import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import { LoginPage } from './LoginPage';
import { StaffLoginPage } from './StaffLoginPage';
import { SELECTED_ROLE_STORAGE_KEY } from './loginTokens';

function mockUnauthenticatedFetch() {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          type: 'https://httpstatuses.com/401',
          title: 'Unauthorized',
          status: 401,
          detail: 'Not authenticated',
        }),
        { status: 401, headers: { 'Content-Type': 'application/problem+json' } },
      ),
    ),
  );
}

describe('Edvarq Login Redesign — multi-role, accessibility & states', () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('supports keyboard arrow navigation on RoleSelector and persists selected role in localStorage', async () => {
    mockUnauthenticatedFetch();

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    const radiogroup = await screen.findByRole('radiogroup', {
      name: /select your workspace role/i,
    });
    expect(radiogroup).toBeInTheDocument();

    const adminRadio = screen.getByRole('radio', { name: /school admin/i });
    const teacherRadio = screen.getByRole('radio', { name: /teacher/i });
    const studentRadio = screen.getByRole('radio', { name: /student/i });
    const parentRadio = screen.getByRole('radio', { name: /parent/i });

    expect(adminRadio).toHaveAttribute('aria-checked', 'true');

    // ArrowRight moves to Teacher
    fireEvent.keyDown(adminRadio, { key: 'ArrowRight' });
    expect(teacherRadio).toHaveAttribute('aria-checked', 'true');
    expect(window.localStorage.getItem(SELECTED_ROLE_STORAGE_KEY)).toBe('TEACHER');

    // ArrowRight moves to Student and adapts the identifier label
    fireEvent.keyDown(teacherRadio, { key: 'ArrowRight' });
    expect(studentRadio).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByLabelText(/student id or school email/i)).toBeInTheDocument();

    // ArrowRight moves to Parent and reveals one-time code toggle
    fireEvent.keyDown(studentRadio, { key: 'ArrowRight' });
    expect(parentRadio).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByLabelText(/mobile number or email/i)).toBeInTheDocument();

    const otpToggle = screen.getByRole('button', { name: /use one-time code instead/i });
    fireEvent.click(otpToggle);
    expect(await screen.findByLabelText(/one-time code/i)).toHaveAttribute(
      'autocomplete',
      'one-time-code',
    );
  });

  it('displays rate-limit countdown timer on HTTP 429 and moves trademark disclaimer + staff login to footer', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((input: string | Request | URL) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.endsWith('/api/v1/auth/login')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                type: 'https://httpstatuses.com/429',
                title: 'Too Many Requests',
                status: 429,
                detail: 'Too many sign-in attempts.',
              }),
              { status: 429, headers: { 'Content-Type': 'application/problem+json' } },
            ),
          );
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({
              type: 'https://httpstatuses.com/401',
              title: 'Unauthorized',
              status: 401,
              detail: 'Not authenticated',
            }),
            { status: 401, headers: { 'Content-Type': 'application/problem+json' } },
          ),
        );
      }),
    );

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/staff/login" element={<StaffLoginPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    const footer = await screen.findByRole('contentinfo');
    expect(footer).toHaveTextContent(/working brand pending trademark/i);
    const staffLink = screen.getByRole('link', { name: /platform staff sign in/i });
    expect(staffLink).toHaveAttribute('href', '/staff/login');

    fireEvent.change(screen.getByLabelText(/institutional email/i), {
      target: { value: 'admin@school.edu' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), {
      target: { value: 'Password123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText(/too many sign-in attempts/i)).toBeInTheDocument();
      expect(screen.getByText(/try again in 30s/i)).toBeInTheDocument();
    });
  });

  it('renders /staff/login with credentials step followed by MFA verification step', async () => {
    mockUnauthenticatedFetch();

    render(
      <MemoryRouter initialEntries={['/staff/login']}>
        <AuthProvider>
          <Routes>
            <Route path="/staff/login" element={<StaffLoginPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: /staff sign in/i }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/staff email/i), {
      target: { value: 'staff@edvarq.org' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), {
      target: { value: 'StaffPass!123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /continue to mfa/i }));

    expect(
      await screen.findByRole('heading', { level: 1, name: /two-factor verification/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/authenticator code/i)).toBeInTheDocument();
  });
});
