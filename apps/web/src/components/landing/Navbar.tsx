import { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, X, ChevronRight } from 'lucide-react';
import { EdvarqLogo } from '@/components/ui';
import { useActiveSection } from './hooks/useActiveSection';
import { useScrolled } from './hooks/useScrolled';
import { Button } from './ui/Button';

interface NavLinkItem {
  label: string;
  href: string;
  sectionId: string;
}

const NAV_LINKS: NavLinkItem[] = [
  { label: 'Features', href: '#two-way-gallery', sectionId: 'two-way-gallery' },
  { label: 'Product', href: '#platform-capabilities', sectionId: 'platform-capabilities' },
  { label: 'Solutions', href: '#how-it-works', sectionId: 'how-it-works' },
  { label: 'About', href: '#impact', sectionId: 'impact' },
  { label: 'Contact', href: '#final-cta', sectionId: 'final-cta' },
];

/**
 * Sticky navigation: transparent over the hero, then a blurred navy glass bar.
 * Active section links get an underline that grows from the centre.
 */
export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const scrolled = useScrolled(18);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const sectionIds = useMemo(
    () => [
      'hero',
      'two-way-gallery',
      'platform-capabilities',
      'how-it-works',
      'roles',
      'impact',
      'final-cta',
    ],
    [],
  );
  const activeSection = useActiveSection(sectionIds);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  return (
    <header className={`edv-nav ${scrolled ? 'edv-nav--scrolled' : ''}`}>
      <nav className="edv-nav-inner" aria-label="Main navigation">
        <a href="#hero" className="edv-nav-brand" aria-label="EDVARQ home">
          <EdvarqLogo variant="full" size="md" theme="dark" subtitle="Platform" />
        </a>

        <div className="edv-nav-links">
          {NAV_LINKS.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className={`edv-nav-link ${activeSection === item.sectionId ? 'edv-nav-link--active' : ''}`}
              aria-current={activeSection === item.sectionId ? 'true' : undefined}
            >
              {item.label}
            </a>
          ))}
        </div>

        <div className="edv-nav-actions">
          <a href="/login" className="edv-nav-login">
            Login
          </a>
          <Button to="/login" size="sm" arrow>
            Get Started
          </Button>
        </div>

        <button
          type="button"
          className="edv-nav-menu-button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
        >
          <Menu size={20} aria-hidden="true" />
        </button>
      </nav>

      {mobileOpen ? (
        <>
          <div
            className="edv-mobile-backdrop"
            data-open="true"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div
            id="mobile-navigation"
            className="edv-mobile-drawer"
            data-open="true"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
          >
            <div className="edv-mobile-drawer-header">
              <EdvarqLogo variant="full" size="sm" theme="dark" subtitle="Platform" />
              <button
                ref={closeButtonRef}
                type="button"
                className="edv-nav-menu-button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="edv-mobile-drawer-body">
              <nav aria-label="Mobile navigation">
                {NAV_LINKS.map((item, index) => (
                  <a
                    key={item.label}
                    href={item.href}
                    className="edv-mobile-drawer-link"
                    style={{ ['--i' as string]: `${index}` }}
                    onClick={() => setMobileOpen(false)}
                  >
                    {item.label}
                    <ChevronRight size={16} aria-hidden="true" />
                  </a>
                ))}
              </nav>
            </div>

            <div className="edv-mobile-drawer-footer">
              <a
                href="/login"
                className="edv-mobile-drawer-link"
                onClick={() => setMobileOpen(false)}
              >
                Login
                <ChevronRight size={16} aria-hidden="true" />
              </a>
              <Button to="/login" fullWidth arrow onClick={() => setMobileOpen(false)}>
                Get Started
              </Button>
            </div>
          </div>
        </>
      ) : null}
    </header>
  );
}
