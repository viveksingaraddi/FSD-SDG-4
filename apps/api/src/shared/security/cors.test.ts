import { describe, expect, it } from 'vitest';
import { isOriginAllowed, parseAllowedOrigins } from './cors.js';

describe('CORS Origin Validation', () => {
  const allowed = parseAllowedOrigins(
    'http://localhost:5173,https://app.edvarq.vercel.app,https://*.example.com',
  );

  it('allows undefined origin (server-to-server / non-browser / same-origin curl)', () => {
    expect(isOriginAllowed(undefined, allowed)).toBe(true);
  });

  it('allows explicitly listed origins', () => {
    expect(isOriginAllowed('http://localhost:5173', allowed)).toBe(true);
    expect(isOriginAllowed('https://app.edvarq.vercel.app', allowed)).toBe(true);
    expect(isOriginAllowed('https://app.edvarq.vercel.app/', allowed)).toBe(true);
  });

  it('allows wildcard domain matches', () => {
    expect(isOriginAllowed('https://sub.example.com', allowed)).toBe(true);
    expect(isOriginAllowed('https://portal.example.com', allowed)).toBe(true);
  });

  it('allows Vercel deployment preview and project origins', () => {
    expect(isOriginAllowed('https://edvarq.vercel.app/', allowed)).toBe(true);
    expect(isOriginAllowed('https://fsd-sdg-4-git-develop-user.vercel.app', allowed)).toBe(true);
    expect(isOriginAllowed('https://preview-123.vercel.app', allowed)).toBe(true);
  });

  it('allows local development origins on any port', () => {
    expect(isOriginAllowed('http://localhost:3000', allowed)).toBe(true);
    expect(isOriginAllowed('http://127.0.0.1:4173', allowed)).toBe(true);
    expect(isOriginAllowed('http://localhost:5174', allowed)).toBe(true);
  });

  it('rejects disallowed third-party origins', () => {
    expect(isOriginAllowed('https://malicious.example.org', allowed)).toBe(false);
    expect(isOriginAllowed('https://evil-hacker.com', allowed)).toBe(false);
    expect(isOriginAllowed('https://notexample.com', allowed)).toBe(false);
  });

  it('allows wildcard * if configured', () => {
    expect(isOriginAllowed('https://anywhere.org', ['*'])).toBe(true);
  });
});
