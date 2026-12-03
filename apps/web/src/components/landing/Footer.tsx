import { Link } from 'react-router-dom';
import { EdvarqLogo } from '@/components/ui';

/**
 * Footer with Edvarq branding, product links, platform roles, company and
 * contact information. No invented addresses, phone numbers or legal claims.
 */
export function Footer() {
  const productLinks = [
    { label: 'Platform', href: '#platform-capabilities' },
    { label: 'Features', href: '#two-way-gallery' },
    { label: 'Solutions', href: '#how-it-works' },
    { label: 'About', href: '#impact' },
    { label: 'Get Started', href: '/login' },
  ];

  const roleLinks = [
    { label: 'School Administrator', href: '/login' },
    { label: 'Teacher', href: '/login' },
    { label: 'Student', href: '/login' },
    { label: 'Parent / Guardian', href: '/login' },
  ];

  const companyLinks = [
    { label: 'Privacy Policy', href: '#', preventDefault: true },
    { label: 'Terms of Service', href: '#', preventDefault: true },
  ];

  return (
    <footer className="border-t border-[var(--color-border-default)] bg-[var(--color-surface-card)]">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          {/* Brand */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <EdvarqLogo variant="full" size="sm" theme="light" />
            </div>
            <p className="text-sm text-[var(--color-text-muted)] leading-relaxed max-w-xs">
              One institution. One connected intelligence platform.
            </p>
            <p className="mt-4 text-[10px] text-[var(--color-text-muted)]">
              The Edvarq name is a working brand pending trademark and domain clearance.
            </p>
          </div>

          {/* Product */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-primary)] mb-6">
              Product
            </h3>
            <ul className="space-y-3">
              {productLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.href}
                    className="text-sm text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-brand-accent)]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform roles */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-primary)] mb-6">
              Platform roles
            </h3>
            <ul className="space-y-3">
              {roleLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.href}
                    className="text-sm text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-brand-accent)]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-primary)] mb-6">
              Company
            </h3>
            <ul className="space-y-3">
              {companyLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.href}
                    onClick={(e) => {
                      if (link.preventDefault) e.preventDefault();
                    }}
                    className="text-sm text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-brand-accent)]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-[var(--color-border-default)] pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-[11px] text-[var(--color-text-muted)]">
            © 2026 EDVARQ. All rights reserved.
          </p>
          <div className="flex items-center gap-6 text-[11px] text-[var(--color-text-muted)]">
            <Link
              to="#"
              onClick={(e) => e.preventDefault()}
              className="transition-colors hover:text-[var(--color-brand-accent)]"
            >
              Privacy Policy
            </Link>
            <Link
              to="#"
              onClick={(e) => e.preventDefault()}
              className="transition-colors hover:text-[var(--color-brand-accent)]"
            >
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
