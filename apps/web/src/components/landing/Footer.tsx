import { useEffect, useId, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { EdvarqLogo } from '@/components/ui';
import { Button } from './ui/Button';

type SocialNetwork = 'linkedin' | 'x' | 'youtube' | 'github';

function SocialGlyph({ network }: { network: SocialNetwork }) {
  const paths: Record<SocialNetwork, string> = {
    linkedin:
      'M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm6 0h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.45c0-1.3-.02-2.97-1.81-2.97-1.82 0-2.1 1.42-2.1 2.88V21H9V9Z',
    x: 'M18.9 2H22l-7.1 8.1L23 22h-6.6l-5.2-6.8L5.3 22H2.2l7.6-8.7L1.7 2h6.8l4.7 6.2L18.9 2Zm-1.1 18h1.7L6.3 3.9H4.5L17.8 20Z',
    youtube:
      'M23 12s0-3.4-.4-5c-.2-.9-.9-1.6-1.8-1.8C19.2 4.8 12 4.8 12 4.8s-7.2 0-8.8.4c-.9.2-1.6.9-1.8 1.8C1 8.6 1 12 1 12s0 3.4.4 5c.2.9.9 1.6 1.8 1.8 1.6.4 8.8.4 8.8.4s7.2 0 8.8-.4c.9-.2 1.6-.9 1.8-1.8.4-1.6.4-5 .4-5ZM9.8 15.3V8.7l6 3.3-6 3.3Z',
    github:
      'M12 2C6.5 2 2 6.6 2 12.2c0 4.5 2.9 8.3 6.8 9.7.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.4-3.4-1.4-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.6 2.4 1.1 3 .9.1-.7.4-1.1.7-1.4-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.6 0 0 .8-.3 2.7 1a9.3 9.3 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.3.2 2.3.1 2.6.6.7 1 1.6 1 2.7 0 3.9-2.3 4.7-4.6 5 .4.3.7.9.7 1.8v2.7c0 .3.2.6.7.5A10.2 10.2 0 0 0 22 12.2C22 6.6 17.5 2 12 2Z',
  };

  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={paths[network]} />
    </svg>
  );
}

interface FooterLink {
  label: string;
  href: string;
  placeholder?: boolean;
}

const LINK_COLUMNS: Array<{ title: string; links: FooterLink[] }> = [
  {
    title: 'Product',
    links: [
      { label: 'Platform', href: '#platform-capabilities' },
      { label: 'Features', href: '#two-way-gallery' },
      { label: 'Solutions', href: '#how-it-works' },
      { label: 'About', href: '#impact' },
      { label: 'Get Started', href: '/login' },
    ],
  },
  {
    title: 'Platform roles',
    links: [
      { label: 'School Administrator', href: '/login' },
      { label: 'Teacher', href: '/login' },
      { label: 'Student', href: '/login' },
      { label: 'Parent / Guardian', href: '/login' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '#impact' },
      { label: 'Contact', href: '#final-cta' },
      { label: 'Privacy Policy', href: '#', placeholder: true },
      { label: 'Terms of Service', href: '#', placeholder: true },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Product updates', href: '#newsletter' },
      { label: 'Accessibility', href: '#', placeholder: true },
      { label: 'Security', href: '#', placeholder: true },
      { label: 'Contact', href: '#final-cta' },
    ],
  },
];

const SOCIAL_LINKS: Array<{ label: string; network: SocialNetwork }> = [
  { label: 'EDVARQ on LinkedIn', network: 'linkedin' },
  { label: 'EDVARQ on X', network: 'x' },
  { label: 'EDVARQ on YouTube', network: 'youtube' },
  { label: 'EDVARQ on GitHub', network: 'github' },
];

type NewsletterStatus = 'idle' | 'error' | 'success';

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

/**
 * Footer — navy surface with a visible brand lockup, four link columns,
 * newsletter form with floating label and a local success toast.
 *
 * The newsletter is intentionally a demo form: no network request is made and
 * no email address is stored.
 */
export function Footer() {
  const emailId = useId();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<NewsletterStatus>('idle');
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    if (!showToast) return;
    const timer = window.setTimeout(() => setShowToast(false), 4600);
    return () => window.clearTimeout(timer);
  }, [showToast]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isEmail(email)) {
      setStatus('error');
      return;
    }

    setStatus('success');
    setShowToast(true);
  };

  return (
    <footer className="edv-footer" aria-labelledby="footer-heading">
      <div className="edv-footer-glow" aria-hidden="true" />
      <div className="edv-container">
        <h2 id="footer-heading" className="sr-only">
          EDVARQ footer
        </h2>

        <div className="edv-footer-grid">
          <div className="edv-footer-brand">
            <EdvarqLogo variant="full" size="lg" theme="dark" />
            <p>One institution. One connected intelligence platform.</p>
            <p className="edv-footer-notice">
              The Edvarq name is a working brand pending trademark and domain clearance.
            </p>

            <div className="edv-newsletter" id="newsletter">
              <span className="edv-newsletter-label">Product updates</span>
              <form className="edv-newsletter-form" onSubmit={handleSubmit} noValidate>
                <div className="edv-field">
                  <input
                    id={emailId}
                    type="email"
                    name="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (status !== 'idle') setStatus('idle');
                    }}
                    placeholder=" "
                    autoComplete="email"
                    aria-invalid={status === 'error'}
                    aria-describedby={`${emailId}-note${status === 'error' ? ` ${emailId}-error` : ''}`}
                    required
                  />
                  <label htmlFor={emailId}>Work email</label>
                  {status === 'success' ? (
                    <span className="edv-field-check" aria-hidden="true">
                      <Check size={16} />
                    </span>
                  ) : null}
                </div>
                <Button type="submit" size="sm" arrow>
                  Subscribe
                </Button>
              </form>
              {status === 'error' ? (
                <p className="edv-newsletter-error" id={`${emailId}-error`} role="alert">
                  Enter a valid email address.
                </p>
              ) : null}
              <p className="edv-newsletter-note" id={`${emailId}-note`}>
                Demo form — no email address is stored.
              </p>
            </div>

            <div className="edv-socials" aria-label="EDVARQ social channels">
              {SOCIAL_LINKS.map((social) => (
                <a
                  key={social.label}
                  href="#"
                  className="edv-social"
                  aria-label={social.label}
                  onClick={(event) => event.preventDefault()}
                >
                  <SocialGlyph network={social.network} />
                </a>
              ))}
            </div>
          </div>

          {LINK_COLUMNS.map((column) => (
            <div className="edv-footer-col" key={column.title}>
              <h3>{column.title}</h3>
              <ul>
                {column.links.map((link) => (
                  <li key={`${column.title}-${link.label}`}>
                    <a
                      href={link.href}
                      className="edv-footer-link"
                      onClick={
                        link.placeholder ? (event) => event.preventDefault() : undefined
                      }
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="edv-footer-bottom">
          <p>© 2026 EDVARQ. All rights reserved.</p>
          <div className="edv-footer-legal">
            <a href="#" onClick={(event) => event.preventDefault()}>
              Privacy Policy
            </a>
            <a href="#" onClick={(event) => event.preventDefault()}>
              Terms of Service
            </a>
          </div>
        </div>
      </div>

      {showToast ? (
        <div className="edv-toast" role="status" aria-live="polite">
          <span className="edv-toast-icon" aria-hidden="true">
            <Check size={16} />
          </span>
          <div>
            <strong>You are on the list.</strong>
            <span>Thanks — this demo form does not store your email.</span>
          </div>
        </div>
      ) : null}
    </footer>
  );
}
