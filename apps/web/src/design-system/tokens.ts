/**
 * Programmatic Design Token Mirror — EDVARQ Enterprise Design System
 * Aligned with apps/web/src/styles/globals.css and landing.css.
 *
 * Brand direction: deep midnight navy, electric blue, cyan clarity.
 * The `landing` branch is the public-marketing palette; the legacy token
 * branches remain untouched so authenticated portals keep their existing skin.
 */
export const DESIGN_TOKENS = {
  brand: {
    name: 'EDVARQ',
    tagline: 'One institution. One connected intelligence platform.',
    category: 'Enterprise Education Management & Institutional Intelligence SaaS',
    pendingNotice: 'The Edvarq name is a working brand pending trademark and domain clearance.',
  },
  colors: {
    brand: {
      primary: '#0f172a', // Deep Midnight Navy
      primaryHover: '#1e293b',
      primaryLight: '#f1f5f9',
      primaryDark: '#020617',
      accent: '#2563eb', // Electric Blue
      accentHover: '#1d4ed8',
      accentLight: '#dbeafe',
      accentSubtle: '#eff6ff',
    },
    surface: {
      canvas: '#f8fafc',
      card: '#ffffff',
      raised: '#f1f5f9',
      sunken: '#e2e8f0',
    },
    border: {
      default: '#cbd5e1',
      strong: '#94a3b8',
    },
    text: {
      primary: '#0f172a',
      secondary: '#334155',
      muted: '#64748b',
      inverse: '#ffffff',
    },
    semantic: {
      success: '#059669', // Restrained Emerald
      successBg: '#ecfdf5',
      warning: '#d97706', // Amber
      warningBg: '#fffbeb',
      danger: '#dc2626', // Accessible Red
      dangerBg: '#fef2f2',
      info: '#2563eb', // Electric Blue
      infoBg: '#eff6ff',
      neutral: '#475569',
      neutralBg: '#f1f5f9',
    },
    focusRing: '#2563eb',
  },
  typography: {
    fontSans: "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontMono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    scale: {
      xs: '0.75rem',
      sm: '0.875rem',
      base: '1rem',
      lg: '1.125rem',
      xl: '1.25rem',
      '2xl': '1.5rem',
      '3xl': '1.875rem',
      '4xl': '2.25rem',
    },
  },
  spacing: {
    0: '0',
    1: '0.25rem',
    2: '0.5rem',
    3: '0.75rem',
    4: '1rem',
    5: '1.25rem',
    6: '1.5rem',
    8: '2rem',
    10: '2.5rem',
    12: '3rem',
    16: '4rem',
  },
  layout: {
    sidebarWidth: '240px',
    sidebarCompact: '64px',
    bottomNavHeight: '56px',
    headerHeight: '64px',
    contentMaxWidth: '1440px',
  },
  breakpoints: {
    sm: '640px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
  },
  radius: {
    sm: '4px',
    md: '8px',
    lg: '12px',
    xl: '16px',
    full: '9999px',
  },
  zIndex: {
    sticky: 20,
    header: 30,
    sidebar: 40,
    toast: 60,
  },

  /** Public landing-page design system. */
  landing: {
    colors: {
      navy950: '#070D1F',
      navy900: '#0B1530',
      navy800: '#13214A',
      blue500: '#2F6BFF',
      blue400: '#5B8CFF',
      blue700: '#1D4ED8',
      cyan400: '#22D3EE',
      violet500: '#7C5CFF',
      violet400: '#A78BFA',
      emerald500: '#10B981',
      emerald700: '#047857',
      emeraldBg: '#ECFDF5',
      amber500: '#F59E0B',
      amber700: '#B45309',
      amberBg: '#FFFBEB',
      surface50: '#F5F8FF',
      surface0: '#FFFFFF',
      ink900: '#0B1530',
      ink600: '#3F4D6D',
      borderLight: '#E3E9F6',
      textOnDark: '#F2F5FF',
      textMutedOnDark: '#B4C0DC',
      footerMuted: '#8E9BBA',
      heroGradient: 'linear-gradient(90deg, #5B8CFF, #22D3EE)',
    },
    typography: {
      display: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
      body: "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      scale: {
        h1: 'clamp(2.75rem, 6vw, 4.75rem)',
        h2: 'clamp(2rem, 4vw, 3rem)',
        h3: '1.25rem',
        body: '1rem',
        small: '0.875rem',
        eyebrow: '0.75rem',
        button: '0.9375rem',
      },
      lineHeight: {
        heading: '1.1',
        body: '1.6',
      },
      letterSpacing: {
        heading: '-0.025em',
        eyebrow: '0.12em',
      },
    },
    spacing: {
      grid: '8px',
      sectionDesktop: '112px',
      sectionMobile: '72px',
      container: '1200px',
    },
    radius: {
      card: '20px',
      button: '12px',
    },
    shadows: {
      cardLight: '0 10px 30px rgba(11, 21, 48, 0.08)',
      cardLightHover: '0 20px 50px rgba(11, 21, 48, 0.14)',
      buttonGlow: '0 12px 32px rgba(47, 107, 255, 0.32)',
    },
    motion: {
      easeOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
      hover: '200ms',
      reveal: '700ms',
      stagger: '80ms',
    },
  },
} as const;
