import { useEffect } from 'react';
import '../styles/landing.css';
import {
  Navbar,
  Hero,
  FeatureGrid,
  BentoFeatures,
  Stepper,
  RolePortals,
  InsightStats,
  FinalCTA,
  Footer,
  CursorGlow,
  SectionDivider,
} from '@/components/landing';

/**
 * EDVARQ public landing page.
 *
 * Rendered at the root route for unauthenticated visitors. Authenticated users
 * are redirected to their role dashboard by App's RootRedirect. All auth,
 * protected-route and dashboard behaviour is left untouched.
 *
 * The page alternates light and dark environments deliberately, with SVG
 * seams between them, so each section keeps its own character while the whole
 * experience stays one connected product story.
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
    <div className="edv-landing">
      <CursorGlow />
      <Navbar />

      <main id="main-content" tabIndex={-1} className="outline-none">
        <Hero />

        <SectionDivider from="#070D1F" to="#F5F8FF" variant="curve" />
        <FeatureGrid />

        <SectionDivider from="#F5F8FF" to="#0B1530" variant="diagonal" flip />
        <BentoFeatures />

        <SectionDivider from="#0B1530" to="#F5F8FF" variant="curve" flip />
        <Stepper />

        <SectionDivider from="#F5F8FF" to="#070D1F" variant="diagonal" />
        <RolePortals />

        <SectionDivider from="#070D1F" to="#F5F8FF" variant="curve" />
        <InsightStats />

        <SectionDivider from="#F5F8FF" to="#070D1F" variant="curve" flip />
        <FinalCTA />

        <Footer />
      </main>
    </div>
  );
}
