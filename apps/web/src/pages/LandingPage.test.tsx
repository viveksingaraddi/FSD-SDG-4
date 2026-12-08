import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LandingPage from './LandingPage';

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <LandingPage />
    </MemoryRouter>,
  );
}

describe('LandingPage', () => {
  it('renders the hero headline and supporting copy', () => {
    renderPage();
    expect(
      screen.getByRole('heading', { level: 1, name: /education, connected/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/One intelligent platform connecting/i)).toBeInTheDocument();
  });

  it('renders all major sections', () => {
    renderPage();
    expect(document.getElementById('hero')).not.toBeNull();
    expect(document.getElementById('two-way-gallery')).not.toBeNull();
    expect(document.getElementById('platform-capabilities')).not.toBeNull();
    expect(document.getElementById('how-it-works')).not.toBeNull();
    expect(document.getElementById('impact')).not.toBeNull();
    expect(document.getElementById('final-cta')).not.toBeNull();
  });

  it('renders one connected-capabilities section with six feature cards', () => {
    renderPage();

    const featureHeadings = screen.getAllByRole('heading', {
      level: 2,
      name: /built around how schools actually work/i,
    });
    expect(featureHeadings).toHaveLength(1);

    const coreFeatures = [
      'Parent Engagement',
      'Attendance Intelligence',
      'Academic Performance',
      'Assessments & Assignments',
      'Fee & Finance Management',
      'Timetable & Scheduling',
    ];

    for (const feature of coreFeatures) {
      expect(screen.getByRole('heading', { level: 3, name: feature })).toBeInTheDocument();
      const exploreLinks = screen.getAllByRole('link', { name: 'Explore' });
      const linkForFeature = exploreLinks.find((l) => l.getAttribute('href') === '/login');
      expect(linkForFeature).toBeInTheDocument();
    }
  });

  it('renders four complete insight cards with trend badges and charts', () => {
    renderPage();

    expect(
      screen.getByRole('heading', {
        level: 2,
        name: /better insights\. better decisions\. better learning\./i,
      }),
    ).toBeInTheDocument();

    const statLabels = [
      'Schools connected',
      'Students supported',
      'Teachers empowered',
      'Average attendance rate',
    ];

    for (const label of statLabels) {
      expect(screen.getByRole('heading', { level: 3, name: label })).toBeInTheDocument();
    }

    expect(screen.getByText('12.4%')).toBeInTheDocument();
    expect(screen.getByText('8.6%')).toBeInTheDocument();
    expect(screen.getByText('6.1%')).toBeInTheDocument();
    expect(screen.getByText('1.8%')).toBeInTheDocument();

    expect(screen.getAllByRole('img', { name: /trend chart/i })).toHaveLength(4);
  });

  it('renders the final CTA as a standalone section with trust signals', () => {
    renderPage();

    const cta = document.getElementById('final-cta');
    expect(cta).not.toBeNull();
    expect(
      within(cta as HTMLElement).getByRole('heading', {
        level: 2,
        name: /build a better connected learning experience/i,
      }),
    ).toBeInTheDocument();
    expect(within(cta as HTMLElement).getByText(/secure by design/i)).toBeInTheDocument();
    expect(
      within(cta as HTMLElement).getByText(/human-reviewed student support/i),
    ).toBeInTheDocument();
    expect(within(cta as HTMLElement).getByText(/wcag 2\.2 aa/i)).toBeInTheDocument();
  });

  it('renders the footer newsletter form with an accessible email field', () => {
    renderPage();

    expect(screen.getByRole('contentinfo')).toBeInTheDocument();

    const emailInput = screen.getByLabelText(/work email/i);
    expect(emailInput).toHaveAttribute('type', 'email');
    expect(emailInput).toHaveAttribute('autocomplete', 'email');

    expect(screen.getByRole('button', { name: /subscribe/i })).toBeInTheDocument();
  });

  it('connects Get Started and Login CTAs to the /login route', () => {
    renderPage();
    const getStartedLinks = screen.getAllByRole('link', { name: /get started/i });
    expect(getStartedLinks.length).toBeGreaterThan(0);
    getStartedLinks.forEach((link) => {
      expect(link).toHaveAttribute('href', '/login');
    });
    const loginLinks = screen.getAllByRole('link', { name: /^login$/i });
    expect(loginLinks.length).toBeGreaterThan(0);
    loginLinks.forEach((link) => {
      expect(link).toHaveAttribute('href', '/login');
    });
  });
});
