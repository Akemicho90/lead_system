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

export function formatReviewSubmissionEmail(submission, triage) {
  const submittedAt = new Date().toISOString();
  const a = submission.answers || {};
  const priorityHint =
    triage.category === 'REBUILD' && (a.timeline === 'Immediately' || a.timeline === 'Within 30 days')
      ? 'HIGH PRIORITY'
      : triage.category;

  const rows = [
    ['Triage Category', `${triage.category} (${triage.score} pts)`],
    ['First Name', submission.firstName],
    ['Email', submission.email],
    ['Website URL', submission.websiteUrl],
    ['Work / Organisation', a.businessType || 'Not specified'],
    ['Main Purpose', a.mainPurpose || 'Not specified'],
    ['Biggest Problem', a.biggestProblem || 'Not specified'],
    ['Current Website', a.currentState || 'Not specified'],
    ['Desired Achievement', a.desiredOutcome || 'Not specified'],
    ['Timeline', a.timeline || 'Not specified'],
  ];

  const subject = `[${priorityHint}] Website Reality Check: ${submission.websiteUrl}`;

  const text = [
    `Website Reality Check — Silent Triage: ${triage.category} (${triage.score} pts)`,
    '============================================================',
    ...rows.map(([label, val]) => `${label}: ${val}`),
    `Submitted At: ${submittedAt}`,
  ].join('\n');

  const tableRowsHtml = rows
    .map(([label, val], idx) => {
      const border = idx < rows.length - 1 ? 'border-bottom: 1px solid #f3f4f6;' : '';
      return `<tr>
        <td style="padding: 9px 0; color: #6b7280; width: 165px; vertical-align: top; ${border}">${escapeHtml(label)}</td>
        <td style="padding: 9px 0; font-weight: 500; ${border}">${escapeHtml(val)}</td>
      </tr>`;
    })
    .join('');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #111827; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
      <div style="background: #0b0c0c; padding: 20px 24px; border-bottom: 3px solid #d4f800;">
        <h2 style="margin: 0; font-size: 18px; color: #ffffff; font-weight: 600;">New Website Review Request — ${escapeHtml(triage.category)} (${escapeHtml(triage.score)} pts)</h2>
      </div>
      <div style="padding: 24px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          ${tableRowsHtml}
        </table>
        <p style="margin: 20px 0 0; font-size: 12px; color: #9ca3af;">Submitted at ${escapeHtml(submittedAt)} via Abdul Tech Guy — Website Reality Check.</p>
      </div>
    </div>
  `.trim();

  return { subject, text, html };
}

export function formatAssessmentEmail(assessment, result) {
  const submittedAt = new Date().toISOString();
  const problemsText =
    Array.isArray(assessment.biggestProblem) && assessment.biggestProblem.length > 0
      ? assessment.biggestProblem.join(', ')
      : assessment.biggestProblem || 'Not specified';

  const rows = [
    ['First Name', assessment.firstName],
    ['Email', assessment.email],
    ['Website URL', assessment.websiteUrl],
    ['Business Type', assessment.businessType || 'Not specified'],
    ['Main Job', assessment.mainJob || 'Not specified'],
    ['Biggest Problem(s)', problemsText],
    ['Current Status', assessment.currentWebsiteStatus || 'Not specified'],
    ['Desired Outcome', assessment.desiredOutcome || 'Not specified'],
    ['Timeline', assessment.timeline || 'Not specified'],
    ['Diagnostic Score', `${result.score} pts (${result.category})`],
  ];

  const subject = `Website Reality Check (${result.category}): ${assessment.websiteUrl}`;

  const text = [
    `Website Reality Check — ${result.category} (${result.score} pts)`,
    '================================================',
    ...rows.map(([label, val]) => `${label}: ${val}`),
    '',
    `Headline: ${result.headline}`,
    `Summary:  ${result.conclusion}`,
    `Submitted At: ${submittedAt}`,
  ].join('\n');

  const tableRowsHtml = rows
    .map(([label, val], idx) => {
      const border = idx < rows.length - 1 ? 'border-bottom: 1px solid #f3f4f6;' : '';
      return `<tr>
        <td style="padding: 9px 0; color: #6b7280; width: 150px; vertical-align: top; ${border}">${escapeHtml(label)}</td>
        <td style="padding: 9px 0; font-weight: 500; ${border}">${escapeHtml(val)}</td>
      </tr>`;
    })
    .join('');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #111827; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
      <div style="background: #0b0c0c; padding: 20px 24px; border-bottom: 3px solid #d4f800;">
        <h2 style="margin: 0; font-size: 18px; color: #ffffff; font-weight: 600;">Website Reality Check: ${escapeHtml(result.category)} (${escapeHtml(result.score)} pts)</h2>
      </div>
      <div style="padding: 24px;">
        <p style="margin: 0 0 16px; font-size: 14px; color: #374151;"><strong>${escapeHtml(result.headline)}</strong></p>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          ${tableRowsHtml}
        </table>
        <p style="margin: 20px 0 0; font-size: 12px; color: #9ca3af;">Submitted at ${escapeHtml(submittedAt)} via Website Reality Check.</p>
      </div>
    </div>
  `.trim();

  return { subject, text, html };
}

async function sendViaBrevoPayload({ subject, text, html, replyTo }, { fetchImpl = fetch } = {}) {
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

  const payload = {
    sender,
    to: toList,
    ...(ccList.length > 0 ? { cc: ccList } : {}),
    replyTo,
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

async function dispatchEmailPayload({ subject, text, html, replyTo }, options = {}) {
  if (process.env.BREVO_API_KEY?.trim()) {
    return sendViaBrevoPayload({ subject, text, html, replyTo }, options);
  }

  const cfg = getSmtpConfig();
  const transporter = createTransporter();

  return transporter.sendMail({
    from: cfg.from,
    to: cfg.to,
    ...(cfg.cc ? { cc: cfg.cc } : {}),
    replyTo: replyTo.email,
    subject,
    text,
    html,
  });
}

export async function sendViaBrevo(lead, options = {}) {
  const { subject, text, html } = formatLeadEmail(lead);
  return sendViaBrevoPayload(
    {
      subject,
      text,
      html,
      replyTo: { email: lead.email, name: lead.name },
    },
    options
  );
}

export async function sendLeadEmail(lead) {
  const { subject, text, html } = formatLeadEmail(lead);
  return dispatchEmailPayload({
    subject,
    text,
    html,
    replyTo: { email: lead.email, name: lead.name },
  });
}

export async function sendAssessmentEmail(assessment, result) {
  const { subject, text, html } = formatAssessmentEmail(assessment, result);
  return dispatchEmailPayload({
    subject,
    text,
    html,
    replyTo: { email: assessment.email, name: assessment.firstName },
  });
}

export async function sendReviewSubmissionEmail(submission, triage) {
  const { subject, text, html } = formatReviewSubmissionEmail(submission, triage);
  return dispatchEmailPayload({
    subject,
    text,
    html,
    replyTo: { email: submission.email, name: submission.firstName },
  });
}
