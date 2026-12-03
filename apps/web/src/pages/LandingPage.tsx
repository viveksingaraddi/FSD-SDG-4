import { useEffect } from 'react';
import {
  Navbar,
  Hero,
  TwoWayGallery,
  PlatformCapabilities,
  HowItWorks,
  RoleCards,
  ImpactSection,
  FinalCta,
  Footer,
} from '@/components/landing';

/**
 * EDVARQ public landing page.
 *
 * Rendered at the root route for unauthenticated visitors. Authenticated users
 * are redirected to their role dashboard by App's RootRedirect. All auth,
 * protected-route and dashboard behaviour is left untouched.
 */
export default function LandingPage() {
  useEffect(() => {
    document.title =
      'EDVARQ — Intelligent Education Management & Student Success Platform';

    const description =
      'One intelligent platform connecting school operations, classroom learning, student progress and family engagement.';

    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', description);
    }

    const setOg = (name: string, value: string) => {
      let el = document.querySelector(`meta[property="${name}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute('property', name);
        document.head.appendChild(el);
      }
      el.setAttribute('content', value);
    };

    setOg('og:title', 'EDVARQ — Intelligent Education Management Platform');
    setOg('og:description', description);
    setOg('og:type', 'website');
    setOg('twitter:card', 'summary_large_image');
  }, []);

  return (
    <div className="bg-[var(--color-surface-canvas)] text-[var(--color-text-primary)]">
      <Navbar />
      <main id="main-content" tabIndex={-1} className="outline-none">
        <Hero />
        <TwoWayGallery />
        <PlatformCapabilities />
        <HowItWorks />
        <RoleCards />
        <ImpactSection />
        <FinalCta />
        <Footer />
      </main>
    </div>
  );
}
