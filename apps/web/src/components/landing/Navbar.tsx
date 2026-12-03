import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ChevronRight } from 'lucide-react';
import { Button, EdvarqLogo } from '@/components/ui';

interface NavLinkItem {
  label: string;
  href: string;
}

const NAV_LINKS: NavLinkItem[] = [
  { label: 'Product', href: '#platform-capabilities' },
  { label: 'Solutions', href: '#how-it-works' },
  { label: 'Features', href: '#two-way-gallery' },
  { label: 'About', href: '#impact' },
  { label: 'Contact', href: '#final-cta' },
];

/**
 * Premium navigation.
 * Transparent by default, becomes a refined glass surface on scroll.
 * Responsive mobile drawer with smooth transitions.
 */
export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleScroll = useCallback(() => {
    setScrolled(window.scrollY > 10);
  }, []);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  const closeMenu = () => setMobileOpen(false);

  const navClasses = `
    fixed inset-x-0 top-0 z-[var(--z-header)] flex items-center justify-between
    px-4 sm:px-6 py-3 lg:px-8 lg:py-4 transition-colors duration-[var(--transition-base)]
    ${scrolled
      ? 'bg-[var(--color-surface-elevated)]/85 backdrop-blur-md border-b border-[var(--color-border-default)] shadow-sm'
      : 'bg-transparent'}
  `;

  return (
    <nav className={navClasses} aria-label="Main navigation">
      <div className="flex w-full items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            to="/"
            onClick={closeMenu}
            className="flex items-center gap-2 shrink-0"
            aria-label="EDVARQ home"
          >
            <EdvarqLogo variant="full" size="md" theme="light" subtitle="Platform" />
          </Link>
        </div>

        <div className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.label}
              to={item.href}
              onClick={closeMenu}
              className="text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-brand-accent)] focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] rounded-[var(--radius-md)] px-2 py-2"
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="hidden lg:flex items-center gap-3">
          <Link
            to="/login"
            onClick={closeMenu}
            className="text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-brand-accent)]"
          >
            Login
          </Link>
          <Button size="sm">Get Started</Button>
        </div>

        <button
          type="button"
          className="lg:hidden inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-sunken)]"
          onClick={() => setMobileOpen(true)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      <div className={`${mobileOpen ? '' : 'hidden'} fixed inset-0 z-[var(--z-drawer)] flex flex-col`}>
        <div
          className="absolute inset-x-0 top-0 bottom-0 bg-black/25 backdrop-blur-sm"
          onClick={closeMenu}
          aria-hidden="true"
        />
        <div className="relative w-full max-w-xs mx-auto h-full bg-[var(--color-surface-elevated)] border-l border-[var(--color-border-default)] shadow-2xl flex flex-col">
          <div className="flex items-center justify-between border-b border-[var(--color-border-default)] px-5 py-4">
            <EdvarqLogo variant="mark" size="md" theme="light" />
            <button
              type="button"
              onClick={closeMenu}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-sunken)]"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-5 py-3 space-y-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                to={item.href}
                onClick={closeMenu}
                className="flex min-h-[44px] items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-sunken)] hover:text-[var(--color-brand-accent)]"
              >
                {item.label} <ChevronRight className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" />
              </Link>
            ))}
          </nav>
          <div className="border-t border-[var(--color-border-default)] px-5 py-4 space-y-2">
            <Link
              to="/login"
              onClick={closeMenu}
              className="flex min-h-[44px] items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-sunken)] hover:text-[var(--color-brand-accent)]"
            >
              Login
            </Link>
            <Button size="sm" fullWidth onClick={closeMenu}>
              Get Started
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}
