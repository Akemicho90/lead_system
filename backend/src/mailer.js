import nodemailer from 'nodemailer';

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getMailerConfig() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 465);
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE === 'true'
      : port === 465;

  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const to = process.env.LEAD_TO_EMAIL;
  const cc = process.env.LEAD_CC_EMAIL;
  const from = process.env.EMAIL_FROM || user;

  if (!user || !pass) {
    throw new Error('Missing SMTP_USER or SMTP_PASS environment variables.');
  }

  if (!to) {
    throw new Error('Missing LEAD_TO_EMAIL environment variable.');
  }

  return { host, port, secure, user, pass, from, to, cc };
}

export function createTransporter() {
  const cfg = getMailerConfig();
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
  });
}

export function formatLeadEmail(lead) {
  const submittedAt = new Date().toISOString();
  const safeName = escapeHtml(lead.name);
  const safeEmail = escapeHtml(lead.email);
  const safeBusiness = escapeHtml(lead.businessName);
  const safeUrl = escapeHtml(lead.websiteUrl);

  const subject = `New Lead Audit Request: ${lead.businessName}`;

  const text = [
    'New Lead Audit Request',
    '=========================',
    `Name:          ${lead.name}`,
    `Email:         ${lead.email}`,
    `Business Name: ${lead.businessName}`,
    `Website URL:   ${lead.websiteUrl}`,
    `Submitted At:  ${submittedAt}`,
  ].join('\n');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #111827; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
      <div style="background: #0b0c0c; padding: 20px 24px; border-bottom: 3px solid #d4f800;">
        <h2 style="margin: 0; font-size: 18px; color: #ffffff; font-weight: 600;">New Lead Audit Request</h2>
      </div>
      <div style="padding: 24px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr>
            <td style="padding: 10px 0; color: #6b7280; width: 130px; border-bottom: 1px solid #f3f4f6;">Name</td>
            <td style="padding: 10px 0; font-weight: 600; border-bottom: 1px solid #f3f4f6;">${safeName}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; color: #6b7280; border-bottom: 1px solid #f3f4f6;">Email</td>
            <td style="padding: 10px 0; border-bottom: 1px solid #f3f4f6;"><a href="mailto:${safeEmail}" style="color: #111827;">${safeEmail}</a></td>
          </tr>
          <tr>
            <td style="padding: 10px 0; color: #6b7280; border-bottom: 1px solid #f3f4f6;">Business Name</td>
            <td style="padding: 10px 0; font-weight: 600; border-bottom: 1px solid #f3f4f6;">${safeBusiness}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; color: #6b7280;">Website URL</td>
            <td style="padding: 10px 0;"><a href="${safeUrl}" style="color: #111827;">${safeUrl}</a></td>
          </tr>
        </table>
        <p style="margin: 20px 0 0; font-size: 12px; color: #9ca3af;">Submitted at ${escapeHtml(submittedAt)} via stateless pass-through API.</p>
      </div>
    </div>
  `.trim();

  return { subject, text, html };
}

export async function sendLeadEmail(lead) {
  const cfg = getMailerConfig();
  const transporter = createTransporter();
  const { subject, text, html } = formatLeadEmail(lead);

  return transporter.sendMail({
    from: cfg.from,
    to: cfg.to,
    ...(cfg.cc ? { cc: cfg.cc } : {}),
    replyTo: lead.email,
    subject,
    text,
    html,
  });
}
