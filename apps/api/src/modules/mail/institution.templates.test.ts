import { describe, expect, it } from 'vitest';
import { renderInstitutionEmail, type InstitutionEmailTemplateType } from './mail.templates.js';

const TYPES: InstitutionEmailTemplateType[] = [
  'VERIFICATION',
  'SUBMITTED',
  'INFO_REQUIRED',
  'APPROVED',
  'REJECTED',
];

describe('renderInstitutionEmail', () => {
  it.each(TYPES)('renders a %s email without throwing and escapes the institution name', (type) => {
    const rendered = renderInstitutionEmail({
      type,
      recipientEmail: 'registrar@example.test',
      recipientName: 'Synthetic Registrar',
      institutionName: 'Synthetic <Academy> & Co',
      reference: 'EDV-2026-AB12CD34',
      actionUrl: 'https://app.example.test/register/status/EDV-2026-AB12CD34',
      message: type === 'INFO_REQUIRED' ? 'Please upload a clearer certificate.' : undefined,
    });

    expect(rendered.subject.length).toBeGreaterThan(0);
    expect(rendered.html).toContain('EDV-2026-AB12CD34');
    expect(rendered.html).toContain('Synthetic &lt;Academy&gt; &amp; Co');
    expect(rendered.text).toContain('Synthetic <Academy> & Co');
    expect(rendered.html).not.toContain('Synthetic <Academy> & Co');
  });

  it('formats an expiry without mixing dateStyle/timeStyle with timeZoneName', () => {
    expect(() =>
      renderInstitutionEmail({
        type: 'VERIFICATION',
        recipientEmail: 'registrar@example.test',
        institutionName: 'Synthetic Learning Academy',
        reference: 'EDV-2026-AB12CD34',
        actionUrl: 'https://app.example.test/register/verify?token=synthetic',
        expiresAt: new Date('2026-12-08T10:30:00.000Z'),
      }),
    ).not.toThrow();
  });
});
