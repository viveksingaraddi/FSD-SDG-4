import { describe, it, expect, vi, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, getRoleHomePath } from './AuthContext';
import { LoginPage } from './LoginPage';
import { ProtectedRoute } from './ProtectedRoute';

describe('AuthContext, LoginPage, and ProtectedRoute', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('maps each UserRole to its canonical portal home path', () => {
    expect(getRoleHomePath('SUPER_ADMIN')).toBe('/super-admin');
    expect(getRoleHomePath('SCHOOL_ADMIN')).toBe('/admin');
    expect(getRoleHomePath('TEACHER')).toBe('/teacher');
    expect(getRoleHomePath('STUDENT')).toBe('/student');
    expect(getRoleHomePath('PARENT')).toBe('/parent');
  });

  it('validates login form inputs and signs in via cookie-backed API', async () => {
    const fetchMock = vi
      .fn()
      // Initial /api/v1/auth/me returns 401
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            type: 'https://httpstatuses.com/401',
            title: 'Unauthorized',
            status: 401,
            detail: 'Not authenticated',
          }),
          { status: 401, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      )
      // POST /api/v1/auth/login succeeds
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              user: {
                id: 'user-teacher-1',
                email: 'teacher@example.edu',
                role: 'TEACHER',
                schoolId: 'school-1',
                status: 'ACTIVE',
                permissions: [],
              },
            },
            meta: { requestId: 'req-login', timestamp: new Date().toISOString() },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/teacher"
              element={
                <ProtectedRoute allowedRoles={['TEACHER']}>
                  <div>Teacher Workspace</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    });

    // Submit empty form to verify Zod validation
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => {
      expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();
    });

    // Fill valid synthetic credentials and submit
    fireEvent.change(screen.getByLabelText(/institutional email/i), {
      target: { value: 'teacher@example.edu' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), {
      target: { value: 'SyntheticPass!123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Teacher Workspace')).toBeInTheDocument();
    });
  });

  it('redirects authenticated user to /unauthorized when role is disallowed', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            user: {
              id: 'user-student-1',
              email: 'student@example.edu',
              role: 'STUDENT',
              schoolId: 'school-1',
              status: 'ACTIVE',
              permissions: [],
            },
          },
          meta: { requestId: 'req-me', timestamp: new Date().toISOString() },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AuthProvider>
          <Routes>
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['SCHOOL_ADMIN']}>
                  <div>Admin Only</div>
                </ProtectedRoute>
              }
            />
            <Route path="/unauthorized" element={<div>Unauthorized View</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Unauthorized View')).toBeInTheDocument();
    });
  });

  it('renders activation success banner and pre-fills email when navigated from activation', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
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
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/login',
            state: { activated: true, email: 'activated.teacher@school.edu' },
          },
        ]}
      >
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/Your account has been successfully activated/i),
    ).toBeInTheDocument();

    const emailInput = screen.getByLabelText(/institutional email/i) as HTMLInputElement;
    expect(emailInput.value).toBe('activated.teacher@school.edu');
  });

  it('redirects each role to their dedicated portal home upon successful login', async () => {
    const roleRoutes: Array<{
      role: 'SUPER_ADMIN' | 'SCHOOL_ADMIN' | 'STUDENT' | 'PARENT';
      targetPath: string;
      portalText: string;
    }> = [
      { role: 'SUPER_ADMIN', targetPath: '/super-admin', portalText: 'Super Admin Portal' },
      { role: 'SCHOOL_ADMIN', targetPath: '/admin', portalText: 'School Admin Portal' },
      { role: 'STUDENT', targetPath: '/student', portalText: 'Student Portal' },
      { role: 'PARENT', targetPath: '/parent', portalText: 'Parent Portal' },
    ];

    for (const item of roleRoutes) {
      vi.unstubAllGlobals();
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              type: 'https://httpstatuses.com/401',
              title: 'Unauthorized',
              status: 401,
              detail: 'Not authenticated',
            }),
            { status: 401, headers: { 'Content-Type': 'application/problem+json' } },
          ),
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              data: {
                user: {
                  id: `user-${item.role.toLowerCase()}`,
                  email: `${item.role.toLowerCase()}@example.edu`,
                  role: item.role,
                  schoolId: item.role === 'SUPER_ADMIN' ? null : 'school-1',
                  status: 'ACTIVE',
                  permissions: [],
                },
              },
              meta: { requestId: 'req-login', timestamp: new Date().toISOString() },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );

      vi.stubGlobal('fetch', fetchMock);

      const { unmount } = render(
        <MemoryRouter initialEntries={['/login']}>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                path={item.targetPath}
                element={
                  <ProtectedRoute allowedRoles={[item.role]}>
                    <div>{item.portalText}</div>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </AuthProvider>
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
      });

      fireEvent.change(screen.getByLabelText(/institutional email/i), {
        target: { value: `${item.role.toLowerCase()}@example.edu` },
      });
      fireEvent.change(screen.getByPlaceholderText('Enter your password'), {
        target: { value: 'ValidPassword123!' },
      });
      fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(screen.getByText(item.portalText)).toBeInTheDocument();
      });

      unmount();
    }
  });

  it('supports password visibility toggle, remember-me email persistence, and recovery links', async () => {
    window.localStorage.removeItem('edvarq.auth.rememberedEmail');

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

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: /welcome back/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /forgot password\?/i })).toHaveAttribute(
      'href',
      '/forgot-password',
    );
    expect(screen.getByRole('link', { name: /activate account/i })).toHaveAttribute(
      'href',
      '/accept-invitation',
    );

    const passwordInput = screen.getByPlaceholderText('Enter your password') as HTMLInputElement;
    expect(passwordInput.type).toBe('password');

    const toggleBtn = screen.getByRole('button', { name: /show password/i });
    fireEvent.click(toggleBtn);
    expect(passwordInput.type).toBe('text');
    expect(screen.getByRole('button', { name: /hide password/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    const rememberCheckbox = screen.getByLabelText(/remember my email/i) as HTMLInputElement;
    fireEvent.click(rememberCheckbox);
    fireEvent.change(screen.getByLabelText(/institutional email/i), {
      target: { value: 'parent1@greenfield.example.invalid' },
    });
    fireEvent.change(passwordInput, { target: { value: 'WrongPassword123!' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(window.localStorage.getItem('edvarq.auth.rememberedEmail')).toBe(
        'parent1@greenfield.example.invalid',
      );
    });
  });

  it('displays failed login alert, expired session banner, and institution/support modals', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((input: string | Request | URL) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.endsWith('/api/v1/auth/login')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                type: 'https://httpstatuses.com/401',
                title: 'Unauthorized',
                status: 401,
                detail: 'Invalid institutional email or password.',
              }),
              { status: 401, headers: { 'Content-Type': 'application/problem+json' } },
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
      <MemoryRouter initialEntries={['/login?session=expired']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Session Expired')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /register your institution/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /activate admin invitation/i })).toHaveAttribute(
      'href',
      '/accept-invitation',
    );
    fireEvent.click(screen.getByRole('button', { name: /^close$/i }));

    fireEvent.click(screen.getByRole('button', { name: /support & help/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /got it/i }));

    fireEvent.change(screen.getByLabelText(/institutional email/i), {
      target: { value: 'teacher@example.edu' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), {
      target: { value: 'WrongPassword!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Sign-in failed')).toBeInTheDocument();
    expect(screen.getByText('Invalid institutional email or password.')).toBeInTheDocument();
  });

  it('presents a post-authentication workspace selector when backend returns multiple roles', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((input: string | Request | URL) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.endsWith('/api/v1/auth/login')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                user: {
                  id: 'u-multi',
                  email: 'multi@example.edu',
                  role: 'TEACHER',
                  roles: ['TEACHER', 'PARENT'],
                  schoolId: 'school-1',
                  status: 'ACTIVE',
                  permissions: [],
                },
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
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
            <Route path="/teacher" element={<div>Teacher Workspace</div>} />
            <Route path="/parent" element={<div>Parent Workspace</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    fireEvent.change(await screen.findByLabelText(/institutional email/i), {
      target: { value: 'multi@example.edu' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), {
      target: { value: 'ValidPassword123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByRole('heading', { level: 1, name: /select your workspace/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /parent \/ guardian portal/i }));

    await waitFor(() => {
      expect(screen.getByText('Parent Workspace')).toBeInTheDocument();
    });
  });
});
