import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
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
