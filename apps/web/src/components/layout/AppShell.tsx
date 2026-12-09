import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Breadcrumbs,
  CommandPalette,
  type CommandItem,
  Drawer,
  DropdownMenu,
  EdvarqLogo,
  EdvarqMark,
  IconButton,
  Tooltip,
  type BreadcrumbItem,
} from '@/components/ui';
import { ROLE_LABELS, getNavGroups, type NavItem } from '@/config/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { useTheme } from '@/lib/theme';

export interface AppShellProps {
  title?: string | undefined;
  breadcrumbs?: BreadcrumbItem[] | undefined;
  children: ReactNode;
}

const SIDEBAR_STORAGE_KEY = 'edvarq:sidebar-collapsed';

function readCollapsedPreference(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function AppShell({ title, breadcrumbs, children }: AppShellProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(readCollapsedPreference);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  const navGroups = useMemo(() => (user ? getNavGroups(user.role) : []), [user]);
  const navItems: NavItem[] = useMemo(
    () => navGroups.flatMap((group) => group.items),
    [navGroups],
  );
  const roleLabel = user ? ROLE_LABELS[user.role] : 'Guest';

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
    } catch {
      // Non-fatal: the preference simply won't persist.
    }
  }, [collapsed]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!notificationsOpen) return;
    const handleOutsideClick = (event: MouseEvent): void => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setNotificationsOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [notificationsOpen]);

  const handleLogout = async (): Promise<void> => {
    await logout();
    navigate('/login', { replace: true });
  };

  const commandItems: CommandItem[] = useMemo(() => {
    const fromNav: CommandItem[] = navGroups.flatMap((group) =>
      group.items.map((item) => {
        const Icon = item.icon;
        return {
          id: `nav-${item.id}`,
          label: item.label,
          group: group.label,
          to: item.to,
          icon: <Icon className="h-4 w-4" aria-hidden="true" />,
        };
      }),
    );
    return [
      ...fromNav,
      {
        id: 'toggle-theme',
        label: `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`,
        group: 'Preferences',
        icon:
          theme === 'dark' ? (
            <Sun className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4" aria-hidden="true" />
          ),
        onSelect: toggleTheme,
      },
      {
        id: 'sign-out',
        label: 'Sign out',
        group: 'Account',
        icon: <LogOut className="h-4 w-4" aria-hidden="true" />,
        onSelect: () => {
          void handleLogout();
        },
      },
    ];
  }, [navGroups, theme, toggleTheme]);

  const navLinkClasses = (isActive: boolean, isCollapsed: boolean): string =>
    [
      'group relative flex min-h-[40px] items-center gap-2.5 rounded-[var(--radius-control)] px-2.5 py-2 text-sm font-medium transition-colors',
      isCollapsed ? 'justify-center px-2' : '',
      isActive
        ? 'bg-[var(--color-brand-accent-subtle)] text-[var(--color-brand-accent)]'
        : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-sunken)] hover:text-[var(--color-text-primary)]',
    ]
      .filter(Boolean)
      .join(' ');

  const renderItem = (item: NavItem, isCollapsed: boolean, onNavigate?: () => void) => {
    const Icon = item.icon;
    const link = (
      <NavLink
        to={item.to}
        end={item.end ?? false}
        onClick={onNavigate}
        aria-label={isCollapsed ? item.label : undefined}
        className={({ isActive }) => navLinkClasses(isActive, isCollapsed)}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        {!isCollapsed && <span className="truncate">{item.label}</span>}
      </NavLink>
    );
    return isCollapsed ? (
      <Tooltip key={item.id} content={item.label}>
        {link}
      </Tooltip>
    ) : (
      <div key={item.id}>{link}</div>
    );
  };

  return (
    <div className="flex min-h-dvh bg-[var(--color-surface-canvas)] text-[var(--color-text-primary)]">
      {/* Desktop sidebar (>=1024px), collapsible */}
      <aside
        aria-label="Primary navigation"
        className={`hidden shrink-0 flex-col border-r border-[var(--color-border-default)] bg-[var(--color-surface-elevated)] transition-[width] duration-200 ease-out lg:flex ${
          collapsed ? 'w-[76px]' : 'w-[240px]'
        }`}
      >
        <div
          className={`flex h-16 shrink-0 items-center border-b border-[var(--color-border-default)] ${
            collapsed ? 'justify-center px-2' : 'px-4'
          }`}
        >
          {collapsed ? (
            <EdvarqMark size={28} theme={theme} />
          ) : (
            <EdvarqLogo size="md" theme={theme} subtitle={roleLabel} />
          )}
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto p-2">
          {navGroups.map((group) => (
            <div key={group.id}>
              {!collapsed && (
                <p className="px-2 pb-1 text-[10px] font-semibold tracking-[0.08em] text-[var(--color-text-muted)] uppercase">
                  {group.label}
                </p>
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.id}>{renderItem(item, collapsed)}</li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-[var(--color-border-default)] p-2">
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex min-h-[40px] w-full items-center gap-2.5 rounded-[var(--radius-control)] px-2.5 text-xs font-medium text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-sunken)] hover:text-[var(--color-text-primary)]"
          >
            {collapsed ? (
              <PanelLeftOpen className="mx-auto h-4 w-4" aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Tablet icon rail (768px – 1023px) */}
      <aside
        aria-label="Compact navigation"
        className="hidden w-[64px] shrink-0 flex-col border-r border-[var(--color-border-default)] bg-[var(--color-surface-elevated)] md:flex lg:hidden"
      >
        <div className="flex h-16 items-center justify-center border-b border-[var(--color-border-default)]">
          <EdvarqMark size={28} theme={theme} />
        </div>
        <nav className="flex-1 overflow-y-auto p-2">
          <ul className="space-y-0.5">
            {navItems.map((item) => (
              <li key={item.id}>{renderItem(item, true)}</li>
            ))}
          </ul>
        </nav>
      </aside>

      {/* Mobile navigation drawer (<768px) */}
      <Drawer
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        title="Navigation"
        side="left"
      >
        <div className="mb-4 flex items-center justify-between border-b border-[var(--color-border-default)] pb-3">
          <EdvarqLogo size="sm" theme={theme} subtitle={roleLabel} />
          <Badge variant="brand">{roleLabel}</Badge>
        </div>
        <nav aria-label="Mobile drawer navigation" className="space-y-4">
          {navGroups.map((group) => (
            <div key={group.id}>
              <p className="px-1 pb-1 text-[10px] font-semibold tracking-[0.08em] text-[var(--color-text-muted)] uppercase">
                {group.label}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.id}>
                    <NavLink
                      to={item.to}
                      end={item.end ?? false}
                      onClick={() => setMobileNavOpen(false)}
                      className={({ isActive }) => navLinkClasses(isActive, false)}
                    >
                      <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </Drawer>

      {/* Main content column */}
      <div className="flex min-w-0 flex-1 flex-col pb-[56px] md:pb-0">
        <header className="sticky top-0 z-[var(--z-sticky)] flex h-16 items-center justify-between gap-3 border-b border-[var(--color-border-default)] bg-[var(--color-surface-elevated)]/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <IconButton
              icon={<Menu className="h-5 w-5" />}
              label="Open navigation menu"
              className="md:hidden"
              onClick={() => setMobileNavOpen(true)}
            />
            <div className="min-w-0">
              {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}
              {title && (
                <h1 className="truncate text-sm font-semibold text-[var(--color-text-primary)] sm:text-base">
                  {title}
                </h1>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command palette"
              className="hidden min-h-[36px] items-center gap-2 rounded-[var(--radius-control)] border border-[var(--color-border-default)] bg-[var(--color-surface-canvas)] px-2.5 text-xs text-[var(--color-text-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)] sm:flex"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Search</span>
              <kbd className="ml-2 rounded border border-[var(--color-border-default)] px-1 font-mono text-[10px]">
                ⌘K
              </kbd>
            </button>

            <div className="relative" ref={notificationRef}>
              <IconButton
                icon={<Bell className="h-5 w-5" />}
                label="Notifications"
                variant="ghost"
                aria-expanded={notificationsOpen}
                onClick={() => setNotificationsOpen((prev) => !prev)}
              />
              {notificationsOpen && (
                <div
                  role="dialog"
                  aria-label="Notifications"
                  className="edv-popover absolute right-0 top-full mt-2 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border-default)] bg-[var(--color-surface-elevated)] shadow-2xl"
                >
                  <div className="flex items-center justify-between border-b border-[var(--color-border-default)] px-4 py-2.5">
                    <p className="text-sm font-semibold">Notifications</p>
                    <Badge variant="neutral">0 new</Badge>
                  </div>
                  <div className="flex flex-col items-center gap-1.5 px-4 py-6 text-center">
                    <CheckCircle2
                      className="h-6 w-6 text-[var(--color-semantic-success)]"
                      aria-hidden="true"
                    />
                    <p className="text-sm font-medium text-[var(--color-text-primary)]">
                      You&apos;re all caught up
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Security and account alerts will appear here.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {user && (
              <DropdownMenu
                triggerLabel="Open account menu"
                trigger={
                  <span className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-control)] px-1.5 hover:bg-[var(--color-surface-sunken)]">
                    <Avatar name={user.email} size="sm" />
                    <span className="hidden text-left sm:block">
                      <span
                        className="block max-w-[160px] truncate text-xs font-medium text-[var(--color-text-primary)]"
                        title={user.email}
                      >
                        {user.email}
                      </span>
                      <span className="block text-[11px] text-[var(--color-text-muted)]">
                        {roleLabel}
                      </span>
                    </span>
                  </span>
                }
                items={[
                  {
                    id: 'role-info',
                    label: `Role: ${roleLabel}`,
                    icon: <UserIcon className="h-4 w-4" />,
                    disabled: true,
                    onSelect: () => {},
                  },
                  {
                    id: 'toggle-theme',
                    label: `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`,
                    icon:
                      theme === 'dark' ? (
                        <Sun className="h-4 w-4" />
                      ) : (
                        <Moon className="h-4 w-4" />
                      ),
                    onSelect: toggleTheme,
                  },
                  {
                    id: 'sign-out',
                    label: 'Sign out',
                    icon: <LogOut className="h-4 w-4" />,
                    danger: true,
                    onSelect: () => {
                      void handleLogout();
                    },
                  },
                ]}
              />
            )}
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-5 pb-28 outline-none sm:px-6 md:pb-24"
        >
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation (<768px) */}
      {navItems.length > 0 && (
        <nav
          aria-label="Mobile bottom navigation"
          className="fixed inset-x-0 bottom-0 z-[var(--z-sticky)] flex h-[56px] items-center justify-around border-t border-[var(--color-border-default)] bg-[var(--color-surface-elevated)] px-1 md:hidden"
        >
          {navItems.slice(0, 4).map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.id}
                to={item.to}
                end={item.end ?? false}
                className={({ isActive }) =>
                  [
                    'flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-[var(--radius-control)] px-2 text-[11px] font-medium',
                    isActive
                      ? 'text-[var(--color-brand-accent)]'
                      : 'text-[var(--color-text-muted)]',
                  ].join(' ')
                }
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="max-w-[72px] truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      )}

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} items={commandItems} />
    </div>
  );
}
