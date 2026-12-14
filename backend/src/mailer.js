import nodemailer from 'nodemailer';

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function parseEmailAddress(raw) {
  const trimmed = String(raw || '').trim().replace(/^["']|["']$/g, '');
  const match = trimmed.match(/^(?:"?([^"<]+)"?\s*)?<([^>\s]+@[^>\s]+)>$/);
  if (match) {
    const name = match[1]?.trim();
    const email = match[2].trim();
    return name ? { name, email } : { email };
  }
  return { email: trimmed };
}

function parseEmailList(raw) {
  return String(raw || '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map(parseEmailAddress);
}

function getSmtpConfig() {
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
    throw new Error('Missing BREVO_API_KEY (or SMTP_USER/SMTP_PASS) environment variables.');
  }

  if (!to) {
    throw new Error('Missing LEAD_TO_EMAIL environment variable.');
  }

  return { host, port, secure, user, pass, from, to, cc };
}

export function createTransporter() {
  const cfg = getSmtpConfig();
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

export async function sendViaBrevo(lead, { fetchImpl = fetch } = {}) {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const senderRaw =
    process.env.BREVO_SENDER_EMAIL || process.env.EMAIL_FROM || process.env.SMTP_USER;
  const toList = parseEmailList(process.env.LEAD_TO_EMAIL);
  const ccList = parseEmailList(process.env.LEAD_CC_EMAIL);

  if (!apiKey) {
    throw new Error('Missing BREVO_API_KEY environment variable.');
  }
  if (!senderRaw) {
    throw new Error('Missing BREVO_SENDER_EMAIL or EMAIL_FROM environment variable.');
  }
  if (toList.length === 0) {
    throw new Error('Missing LEAD_TO_EMAIL environment variable.');
  }

  const sender = parseEmailAddress(senderRaw);
  const { subject, text, html } = formatLeadEmail(lead);

  const payload = {
    sender,
    to: toList,
    ...(ccList.length > 0 ? { cc: ccList } : {}),
    replyTo: { email: lead.email, name: lead.name },
    subject,
    htmlContent: html,
    textContent: text,
  };

  const response = await fetchImpl('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`Brevo API error (${response.status}): ${errorText || response.statusText}`);
  }

  return response.json().catch(() => ({ ok: true }));
}

export async function sendLeadEmail(lead) {
  if (process.env.BREVO_API_KEY?.trim()) {
    return sendViaBrevo(lead);
  }

  const cfg = getSmtpConfig();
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
