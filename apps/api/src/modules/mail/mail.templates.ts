import type { UserRole } from '@prisma/client';

export type EmailTemplateType =
  'INVITATION_INITIAL' | 'INVITATION_RESEND' | 'INVITATION_EXPIRY_NOTICE';

export interface InvitationEmailTemplateParams {
  type?: EmailTemplateType | undefined;
  recipientEmail: string;
  recipientName?: string | null | undefined;
  role: UserRole;
  schoolName?: string | null | undefined;
  childName?: string | null | undefined;
  invitationUrl: string;
  expiresAt: Date;
  supportEmail?: string | undefined;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return 'Platform Super Administrator';
    case 'SCHOOL_ADMIN':
      return 'School Administrator';
    case 'TEACHER':
      return 'Teacher';
    case 'STUDENT':
      return 'Student';
    case 'PARENT':
      return 'Parent / Legal Guardian';
    default:
      return role;
  }
}

function getRoleDescription(role: UserRole, schoolName: string, childName?: string | null): string {
  switch (role) {
    case 'SCHOOL_ADMIN':
      return `You have been provisioned as the initial School Administrator for ${schoolName}. You will oversee staff onboarding, student admissions, academic configurations, and tenant policies.`;
    case 'TEACHER':
      return `You have been invited to join the teaching faculty at ${schoolName}. You will be able to manage your course sections, take daily attendance, publish assignments, and grade student submissions.`;
    case 'STUDENT':
      return `Your student account at ${schoolName} has been created. You will have access to your daily schedules, course resources, assignments, and academic progress reports.`;
    case 'PARENT':
      return childName
        ? `Your parent/guardian account has been created for ${schoolName} to stay connected with ${childName}'s learning journey. You will be able to monitor ${childName}'s attendance records, academic achievements, and school communications.`
        : `Your parent/guardian account has been created for ${schoolName}. You will be able to monitor your child's attendance records, academic achievements, and school communications.`;
    case 'SUPER_ADMIN':
      return `You have been granted platform administrator privileges on the EDVARQ Enterprise Education Management Platform.`;
    default:
      return `You have been invited to access the EDVARQ portal for ${schoolName}.`;
  }
}

export function renderInvitationEmail(params: InvitationEmailTemplateParams): RenderedEmail {
  const {
    type = 'INVITATION_INITIAL',
    recipientEmail,
    recipientName,
    role,
    schoolName = 'EDVARQ Institutional Intelligence',
    childName,
    invitationUrl,
    expiresAt,
    supportEmail = 'support@edvarq.vercel.app',
  } = params;

  const roleLabel = getRoleLabel(role);
  const targetSchool = schoolName || 'EDVARQ Institutional Intelligence';
  const formattedExpiry = expiresAt.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });

  const greetingName = recipientName?.trim() ? recipientName.trim() : recipientEmail;

  let subject: string;
  let headline: string;
  let subheadline: string;

  if (type === 'INVITATION_RESEND') {
    subject = `[Action Required] Re-issued Activation Invitation — ${targetSchool}`;
    headline = 'Your Account Activation Link Has Been Re-issued';
    subheadline = `A fresh activation invitation was requested for your ${roleLabel} account at ${targetSchool}.`;
  } else if (type === 'INVITATION_EXPIRY_NOTICE') {
    subject = `[Notice] Your Activation Link is Expiring Soon — ${targetSchool}`;
    headline = 'Your Account Invitation is Expiring Soon';
    subheadline = `Your pending ${roleLabel} account activation link for ${targetSchool} will expire shortly.`;
  } else {
    subject = `Welcome to ${targetSchool} — Activate Your ${roleLabel} Account`;
    headline = `Welcome to ${targetSchool}`;
    subheadline = `You have been invited to join the EDVARQ Platform as a ${roleLabel}.`;
  }

  const roleDescription = getRoleDescription(role, targetSchool, childName);

  // Responsive, inline-styled email template compatible with Gmail, Apple Mail, and Outlook
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
  <!--[if mso]>
  <style type="text/css">
    body, table, td {font-family: Arial, Helvetica, sans-serif !important;}
  </style>
  <![endif]-->
</head>
<body style="margin: 0; padding: 0; background-color: #F8FAFC; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1E293B; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #F8FAFC; padding: 32px 16px;">
    <tr>
      <td align="center">
        <!-- Main Email Container (max 600px) -->
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #FFFFFF; border-radius: 12px; overflow: hidden; border: 1px solid #E2E8F0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          
          <!-- Header Banner -->
          <tr>
            <td style="background-color: #0F172A; padding: 28px 32px; text-align: left;">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <span style="display: inline-block; background-color: #2563EB; color: #FFFFFF; font-weight: 700; font-size: 11px; letter-spacing: 0.5px; padding: 4px 10px; border-radius: 6px; text-transform: uppercase;">
                      EDVARQ INTELLIGENCE
                    </span>
                    <h1 style="margin: 12px 0 0 0; color: #FFFFFF; font-size: 22px; font-weight: 700; line-height: 1.3;">
                      EDVARQ
                    </h1>
                    <p style="margin: 4px 0 0 0; color: #94A3B8; font-size: 13px; font-weight: 400;">
                      One institution. One connected intelligence platform.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 32px;">
              <h2 style="margin: 0 0 8px 0; color: #0F172A; font-size: 18px; font-weight: 600;">
                ${escapeHtml(headline)}
              </h2>
              <p style="margin: 0 0 20px 0; color: #475569; font-size: 14px; line-height: 1.5;">
                ${escapeHtml(subheadline)}
              </p>

              <p style="margin: 0 0 16px 0; color: #1E293B; font-size: 14px; line-height: 1.6;">
                Hello <strong>${escapeHtml(greetingName)}</strong>,
              </p>

              <p style="margin: 0 0 20px 0; color: #334155; font-size: 14px; line-height: 1.6;">
                ${escapeHtml(roleDescription)}
              </p>

              <!-- Account Details Card -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #F1F5F9; border-radius: 8px; border: 1px solid #CBD5E1; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 16px 20px;">
                    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="padding-bottom: 6px; color: #64748B; font-size: 12px; font-weight: 600; text-transform: uppercase;">Institution</td>
                        <td style="padding-bottom: 6px; color: #0F172A; font-size: 13px; font-weight: 600; text-align: right;">${escapeHtml(targetSchool)}</td>
                      </tr>
                      <tr>
                        <td style="padding-bottom: 6px; color: #64748B; font-size: 12px; font-weight: 600; text-transform: uppercase;">Assigned Role</td>
                        <td style="padding-bottom: 6px; color: #2563EB; font-size: 13px; font-weight: 600; text-align: right;">${escapeHtml(roleLabel)}</td>
                      </tr>
                      <tr>
                        <td style="color: #64748B; font-size: 12px; font-weight: 600; text-transform: uppercase;">Invitation Expiry</td>
                        <td style="color: #DC2626; font-size: 13px; font-weight: 600; text-align: right;">${escapeHtml(formattedExpiry)}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Activation CTA Button -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                <tr>
                  <td align="center">
                    <a href="${invitationUrl}" target="_blank" style="display: inline-block; background-color: #2563EB; color: #FFFFFF; font-size: 15px; font-weight: 600; text-decoration: none; padding: 14px 32px; border-radius: 8px; box-shadow: 0 2px 4px rgba(37, 99, 235, 0.2);">
                      Activate My Account &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Fallback Plain URL -->
              <p style="margin: 0 0 16px 0; color: #64748B; font-size: 12px; line-height: 1.5;">
                If the button above does not work, copy and paste this secure link directly into your browser:
              </p>
              <div style="background-color: #F8FAFC; border: 1px dashed #CBD5E1; border-radius: 6px; padding: 10px 12px; word-break: break-all; margin-bottom: 24px;">
                <a href="${invitationUrl}" style="color: #2563EB; font-size: 12px; text-decoration: underline;">
                  ${escapeHtml(invitationUrl)}
                </a>
              </div>

              <!-- Security Notice -->
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="border-left: 3px solid #EAB308; background-color: #FEFCE8; border-radius: 0 6px 6px 0; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 12px 16px;">
                    <p style="margin: 0; color: #713F12; font-size: 12px; line-height: 1.5;">
                      <strong>Security Notice:</strong> This activation link is unique to you, single-use, and valid for 7 days. Once activated, you will establish your private password. EDVARQ administrators will never ask for your password.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Need Help Section -->
              <p style="margin: 0; color: #64748B; font-size: 12px; line-height: 1.5;">
                If you did not expect this invitation or need technical assistance, please reach out to your school administrator or email <a href="mailto:${supportEmail}" style="color: #2563EB; text-decoration: none;">${escapeHtml(supportEmail)}</a>.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #F8FAFC; padding: 20px 32px; border-top: 1px solid #E2E8F0; text-align: center;">
              <p style="margin: 0 0 6px 0; color: #64748B; font-size: 12px; font-weight: 600;">
                EDVARQ &bull; Enterprise Education Management
              </p>
              <p style="margin: 0 0 6px 0; color: #94A3B8; font-size: 11px;">
                One institution. One connected intelligence platform.
              </p>
              <p style="margin: 0 0 6px 0; color: #94A3B8; font-size: 11px;">
                &copy; ${new Date().getFullYear()} EDVARQ. All rights reserved. Automated security notification.
              </p>
              <p style="margin: 0; color: #94A3B8; font-size: 10px;">
                The Edvarq name is a working brand pending trademark and domain clearance.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  // Clean, structured plain-text fallback
  const text = `=======================================================
EDVARQ — ENTERPRISE EDUCATION MANAGEMENT
One institution. One connected intelligence platform.
=======================================================

${headline.toUpperCase()}
${subheadline}

Hello ${greetingName},

${roleDescription}

INVITATION DETAILS:
- Institution:     ${targetSchool}
- Assigned Role:   ${roleLabel}
- Expiration:      ${formattedExpiry} (7 days)

To activate your account and establish your password, visit the link below:
${invitationUrl}

SECURITY NOTICE:
This activation link is unique to you, single-use, and expires after 7 days.
EDVARQ administrators will never ask for your password.

NEED HELP?
If you did not expect this email, contact your school administrator or email ${supportEmail}.

-------------------------------------------------------
(c) ${new Date().getFullYear()} EDVARQ. All rights reserved.
The Edvarq name is a working brand pending trademark and domain clearance.
`;

  return { subject, html, text };
}

export interface PasswordResetOtpEmailTemplateParams {
  recipientEmail: string;
  role: UserRole;
  schoolName?: string | null | undefined;
  otp: string;
  expiresAt: Date;
  supportEmail?: string | undefined;
}

export function renderPasswordResetOtpEmail(
  params: PasswordResetOtpEmailTemplateParams,
): RenderedEmail {
  const {
    recipientEmail,
    role,
    schoolName = 'EDVARQ Institutional Intelligence',
    otp,
    expiresAt,
    supportEmail = 'support@edvarq.vercel.app',
  } = params;

  const roleLabel = getRoleLabel(role);
  const targetSchool = schoolName || 'EDVARQ Institutional Intelligence';
  const formattedExpiry = expiresAt.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });

  const subject = `[EDVARQ Security] Your Password Reset Verification Code`;
  const spacedOtp = otp.split('').join(' ');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F8FAFC; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1E293B; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #F8FAFC; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #FFFFFF; border-radius: 12px; overflow: hidden; border: 1px solid #E2E8F0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          <tr>
            <td style="background-color: #0F172A; padding: 28px 32px; text-align: left;">
              <span style="display: inline-block; background-color: #2563EB; color: #FFFFFF; font-weight: 700; font-size: 11px; letter-spacing: 0.5px; padding: 4px 10px; border-radius: 6px; text-transform: uppercase;">
                EDVARQ SECURITY VERIFICATION
              </span>
              <h1 style="margin: 12px 0 0 0; color: #FFFFFF; font-size: 22px; font-weight: 700; line-height: 1.3;">
                Password Reset Verification Code
              </h1>
              <p style="margin: 4px 0 0 0; color: #94A3B8; font-size: 13px;">
                One institution. One connected intelligence platform.
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding: 32px;">
              <p style="margin: 0 0 16px 0; color: #1E293B; font-size: 14px; line-height: 1.6;">
                Hello <strong>${escapeHtml(recipientEmail)}</strong>,
              </p>
              <p style="margin: 0 0 20px 0; color: #334155; font-size: 14px; line-height: 1.6;">
                We received a request to reset the password for your <strong>${escapeHtml(roleLabel)}</strong> account associated with <strong>${escapeHtml(targetSchool)}</strong>. Enter the 6-digit verification OTP below to continue resetting your password.
              </p>

              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #EFF6FF; border: 2px solid #2563EB; border-radius: 10px; margin-bottom: 24px;">
                <tr>
                  <td align="center" style="padding: 24px 16px;">
                    <p style="margin: 0 0 8px 0; color: #1E40AF; font-size: 11px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;">
                      One-Time Verification Code
                    </p>
                    <div style="font-family: 'SFMono-Regular', Menlo, Monaco, Consolas, monospace; font-size: 34px; font-weight: 700; letter-spacing: 8px; color: #0F172A;">
                      ${escapeHtml(otp)}
                    </div>
                    <p style="margin: 10px 0 0 0; color: #475569; font-size: 12px;">
                      Valid for 10 minutes (expires at ${escapeHtml(formattedExpiry)})
                    </p>
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="border-left: 3px solid #EAB308; background-color: #FEFCE8; border-radius: 0 6px 6px 0; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 12px 16px;">
                    <p style="margin: 0; color: #713F12; font-size: 12px; line-height: 1.5;">
                      <strong>Security Warning:</strong> Never share this verification code with anyone, including school staff or administrators. If you did not request a password reset, you can safely ignore this email—your existing password remains unchanged.
                    </p>
                  </td>
                </tr>
              </table>

              <p style="margin: 0; color: #64748B; font-size: 12px; line-height: 1.5;">
                Need help? Contact your institution administrator or email <a href="mailto:${supportEmail}" style="color: #2563EB; text-decoration: none;">${escapeHtml(supportEmail)}</a>.
              </p>
            </td>
          </tr>

          <tr>
            <td style="background-color: #F8FAFC; padding: 20px 32px; border-top: 1px solid #E2E8F0; text-align: center;">
              <p style="margin: 0 0 4px 0; color: #64748B; font-size: 12px; font-weight: 600;">
                EDVARQ &bull; Institutional Security
              </p>
              <p style="margin: 0; color: #94A3B8; font-size: 10px;">
                The Edvarq name is a working brand pending trademark and domain clearance.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `=======================================================
EDVARQ — PASSWORD RESET VERIFICATION OTP
=======================================================

Hello ${recipientEmail},

We received a password reset request for your ${roleLabel} account at ${targetSchool}.

YOUR 6-DIGIT VERIFICATION OTP: ${spacedOtp}

This code is valid for 10 minutes (expires at ${formattedExpiry}).

SECURITY WARNING:
Never share this OTP with anyone. If you did not request a password reset, please ignore this email.

Need help? Contact ${supportEmail}.
`;

  return { subject, html, text };
}

export interface LoginOtpEmailTemplateParams {
  recipientEmail: string;
  role: UserRole;
  schoolName?: string | null | undefined;
  otp: string;
  expiresAt: Date;
  ipAddress?: string | null | undefined;
  supportEmail?: string | undefined;
}

/**
 * Sign-in second-factor email for privileged (Admin / Super Admin) accounts.
 * Intentionally separate from the password-reset template so a phishing message
 * that mimics one flow cannot be mistaken for the other.
 */
export function renderLoginOtpEmail(params: LoginOtpEmailTemplateParams): RenderedEmail {
  const {
    recipientEmail,
    role,
    schoolName = 'EDVARQ Institutional Intelligence',
    otp,
    expiresAt,
    ipAddress,
    supportEmail = 'support@fsd-sdg4.edu',
  } = params;

  const roleLabel = getRoleLabel(role);
  const targetSchool = schoolName || 'EDVARQ Institutional Intelligence';
  const formattedExpiry = expiresAt.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });

  const subject = '[EDVARQ Security] Your Sign-In Verification Code';
  const spacedOtp = otp.split('').join(' ');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F8FAFC; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1E293B; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #F8FAFC; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #FFFFFF; border-radius: 12px; overflow: hidden; border: 1px solid #E2E8F0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          <tr>
            <td style="background-color: #0F172A; padding: 28px 32px; text-align: left;">
              <span style="display: inline-block; background-color: #4F46E5; color: #FFFFFF; font-weight: 700; font-size: 11px; letter-spacing: 0.5px; padding: 4px 10px; border-radius: 6px; text-transform: uppercase;">
                EDVARQ SIGN-IN VERIFICATION
              </span>
              <h1 style="margin: 12px 0 0 0; color: #FFFFFF; font-size: 22px; font-weight: 700; line-height: 1.3;">
                Sign-In Verification Code
              </h1>
              <p style="margin: 4px 0 0 0; color: #94A3B8; font-size: 13px;">
                Administrative accounts require a one-time code at every sign-in.
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding: 32px;">
              <p style="margin: 0 0 16px 0; color: #1E293B; font-size: 14px; line-height: 1.6;">
                Hello <strong>${escapeHtml(recipientEmail)}</strong>,
              </p>
              <p style="margin: 0 0 20px 0; color: #334155; font-size: 14px; line-height: 1.6;">
                Your password for the <strong>${escapeHtml(roleLabel)}</strong> account at <strong>${escapeHtml(targetSchool)}</strong> was accepted. Enter the 6-digit code below to finish signing in.
              </p>

              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #EEF2FF; border: 2px solid #4F46E5; border-radius: 10px; margin-bottom: 24px;">
                <tr>
                  <td align="center" style="padding: 24px 16px;">
                    <p style="margin: 0 0 8px 0; color: #3730A3; font-size: 11px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;">
                      One-Time Sign-In Code
                    </p>
                    <div style="font-family: 'SFMono-Regular', Menlo, Monaco, Consolas, monospace; font-size: 34px; font-weight: 700; letter-spacing: 8px; color: #0F172A;">
                      ${escapeHtml(otp)}
                    </div>
                    <p style="margin: 10px 0 0 0; color: #475569; font-size: 12px;">
                      Valid for 10 minutes (expires at ${escapeHtml(formattedExpiry)})
                    </p>
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="border-left: 3px solid #EAB308; background-color: #FEFCE8; border-radius: 0 6px 6px 0; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 12px 16px;">
                    <p style="margin: 0; color: #713F12; font-size: 12px; line-height: 1.5;">
                      <strong>Security Warning:</strong> EDVARQ support will never ask you for this code. If you did not attempt to sign in${
                        ipAddress ? ` from ${escapeHtml(ipAddress)}` : ''
                      }, change your password immediately and notify your platform administrator.
                    </p>
                  </td>
                </tr>
              </table>

              <p style="margin: 0; color: #64748B; font-size: 12px; line-height: 1.5;">
                Need help? Contact your institution administrator or email <a href="mailto:${supportEmail}" style="color: #4F46E5; text-decoration: none;">${escapeHtml(supportEmail)}</a>.
              </p>
            </td>
          </tr>

          <tr>
            <td style="background-color: #F8FAFC; padding: 20px 32px; border-top: 1px solid #E2E8F0; text-align: center;">
              <p style="margin: 0 0 4px 0; color: #64748B; font-size: 12px; font-weight: 600;">
                EDVARQ &bull; Institutional Security
              </p>
              <p style="margin: 0; color: #94A3B8; font-size: 10px;">
                The Edvarq name is a working brand pending trademark and domain clearance.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `=======================================================
EDVARQ — SIGN-IN VERIFICATION CODE
=======================================================

Hello ${recipientEmail},

Your password for the ${roleLabel} account at ${targetSchool} was accepted.
Enter this 6-digit code to finish signing in:

YOUR SIGN-IN CODE: ${spacedOtp}

This code is valid for 10 minutes (expires at ${formattedExpiry}).

SECURITY WARNING:
EDVARQ support will never ask you for this code. If you did not attempt to sign in${
    ipAddress ? ` from ${ipAddress}` : ''
  }, change your password immediately and notify your platform administrator.

Need help? Contact ${supportEmail}.
`;

  return { subject, html, text };
}

export type InstitutionEmailTemplateType =
  'VERIFICATION' | 'SUBMITTED' | 'INFO_REQUIRED' | 'APPROVED' | 'REJECTED';

export interface InstitutionEmailTemplateParams {
  type: InstitutionEmailTemplateType;
  recipientEmail: string;
  recipientName?: string | null | undefined;
  institutionName: string;
  reference: string;
  actionUrl?: string | undefined;
  message?: string | null | undefined;
  expiresAt?: Date | undefined;
  supportEmail?: string | undefined;
}

const INSTITUTION_EMAIL_COPY: Record<
  InstitutionEmailTemplateType,
  { subject: string; eyebrow: string; heading: string; intro: string; cta: string | null }
> = {
  VERIFICATION: {
    subject: 'Verify your institution email — EDVARQ application',
    eyebrow: 'APPLICATION EMAIL VERIFICATION',
    heading: 'Confirm your institution email',
    intro:
      'Your institution application has been prepared. Verify the administrator email address to submit it for platform review.',
    cta: 'Verify email & submit application',
  },
  SUBMITTED: {
    subject: 'Your EDVARQ institution application was submitted',
    eyebrow: 'APPLICATION SUBMITTED',
    heading: 'Your application is in the review queue',
    intro:
      'Thank you. Your institution application has been submitted successfully and is now awaiting review by the EDVARQ platform team.',
    cta: 'Track application status',
  },
  INFO_REQUIRED: {
    subject: 'Additional information required — EDVARQ application',
    eyebrow: 'ACTION REQUIRED',
    heading: 'We need a little more information',
    intro:
      'The platform review team has requested additional information before your institution application can proceed.',
    cta: 'Review the request',
  },
  APPROVED: {
    subject: 'Your institution has been approved — EDVARQ',
    eyebrow: 'APPLICATION APPROVED',
    heading: 'Welcome to EDVARQ',
    intro:
      'Your institution application has been approved and your isolated tenant workspace has been provisioned.',
    cta: 'Open your workspace',
  },
  REJECTED: {
    subject: 'Update on your EDVARQ institution application',
    eyebrow: 'APPLICATION DECISION',
    heading: 'An update on your application',
    intro:
      'After careful review, the platform team is unable to approve your institution application at this time.',
    cta: 'View application status',
  },
};

export function renderInstitutionEmail(params: InstitutionEmailTemplateParams): RenderedEmail {
  const copy = INSTITUTION_EMAIL_COPY[params.type];
  const supportEmail = params.supportEmail ?? 'support@edvarq.vercel.app';
  const recipientName = params.recipientName?.trim() || 'Institution Administrator';
  const actionUrl = params.actionUrl;
  const message = params.message?.trim();
  const formattedExpiry = params.expiresAt
    ? params.expiresAt.toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : null;

  const ctaBlock =
    actionUrl !== undefined
      ? `<table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin: 8px 0 24px 0;">
                <tr>
                  <td align="left">
                    <a href="${escapeHtml(actionUrl)}" style="display: inline-block; background-color: #2457E6; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 700; padding: 14px 22px; border-radius: 10px;">
                      ${escapeHtml(copy.cta ?? 'Open EDVARQ')}
                    </a>
                  </td>
                </tr>
              </table>`
      : '';

  const messageBlock = message
    ? `<table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #EFF6FF; border-left: 3px solid #2F6BFF; border-radius: 0 8px 8px 0; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 14px 18px;">
                    <p style="margin: 0 0 4px 0; color: #1E40AF; font-size: 11px; font-weight: 700; letter-spacing: 0.6px; text-transform: uppercase;">Message from the review team</p>
                    <p style="margin: 0; color: #1E293B; font-size: 13px; line-height: 1.6; white-space: pre-wrap;">${escapeHtml(message)}</p>
                  </td>
                </tr>
              </table>`
    : '';

  const expiryBlock = formattedExpiry
    ? `<p style="margin: 0 0 16px 0; color: #64748B; font-size: 12px;">This secure link expires on <strong>${escapeHtml(formattedExpiry)}</strong>.</p>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(copy.subject)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F5F8FF; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1E293B; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #F5F8FF; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #FFFFFF; border-radius: 14px; overflow: hidden; border: 1px solid #DDE5F4; box-shadow: 0 10px 30px -12px rgba(11, 21, 48, 0.18);">
          <tr>
            <td style="background-color: #070D1F; padding: 28px 32px;">
              <span style="display: inline-block; background-color: #2F6BFF; color: #FFFFFF; font-weight: 700; font-size: 10px; letter-spacing: 1px; padding: 4px 10px; border-radius: 6px; text-transform: uppercase;">
                ${escapeHtml(copy.eyebrow)}
              </span>
              <h1 style="margin: 14px 0 0 0; color: #FFFFFF; font-size: 22px; font-weight: 800; line-height: 1.3;">
                ${escapeHtml(copy.heading)}
              </h1>
              <p style="margin: 6px 0 0 0; color: #B4C0DC; font-size: 13px;">
                One institution. One connected intelligence platform.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 32px;">
              <p style="margin: 0 0 14px 0; color: #1E293B; font-size: 14px; line-height: 1.6;">
                Hello <strong>${escapeHtml(recipientName)}</strong>,
              </p>
              <p style="margin: 0 0 20px 0; color: #334155; font-size: 14px; line-height: 1.6;">
                ${escapeHtml(copy.intro)}
              </p>

              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 16px 18px;">
                    <p style="margin: 0 0 6px 0; color: #64748B; font-size: 11px; font-weight: 700; letter-spacing: 0.6px; text-transform: uppercase;">Institution</p>
                    <p style="margin: 0 0 12px 0; color: #0F172A; font-size: 15px; font-weight: 700;">${escapeHtml(params.institutionName)}</p>
                    <p style="margin: 0 0 6px 0; color: #64748B; font-size: 11px; font-weight: 700; letter-spacing: 0.6px; text-transform: uppercase;">Application reference</p>
                    <p style="margin: 0; color: #0F172A; font-size: 14px; font-family: 'SFMono-Regular', Menlo, Monaco, Consolas, monospace; font-weight: 700; letter-spacing: 0.5px;">${escapeHtml(params.reference)}</p>
                  </td>
                </tr>
              </table>

              ${messageBlock}
              ${expiryBlock}
              ${ctaBlock}

              <p style="margin: 0; color: #64748B; font-size: 12px; line-height: 1.6;">
                If you did not request this application, you can safely ignore this email or contact
                <a href="mailto:${escapeHtml(supportEmail)}" style="color: #2457E6; text-decoration: none;">${escapeHtml(supportEmail)}</a>.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color: #F8FAFC; padding: 20px 32px; border-top: 1px solid #E2E8F0; text-align: center;">
              <p style="margin: 0 0 4px 0; color: #64748B; font-size: 12px; font-weight: 600;">EDVARQ &bull; Institutional Onboarding</p>
              <p style="margin: 0; color: #94A3B8; font-size: 10px;">The Edvarq name is a working brand pending trademark and domain clearance.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `EDVARQ — ${copy.eyebrow}

${copy.heading}

Hello ${recipientName},

${copy.intro}

Institution: ${params.institutionName}
Application reference: ${params.reference}
${message ? `\nMessage from the review team:\n${message}\n` : ''}
${actionUrl ? `\n${copy.cta ?? 'Open EDVARQ'}: ${actionUrl}\n` : ''}
${formattedExpiry ? `\nThis secure link expires on ${formattedExpiry}.\n` : ''}
If you did not request this application, contact ${supportEmail}.
`;

  return { subject: copy.subject, html, text };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
