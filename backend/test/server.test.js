import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/server.js';
import { formatLeadEmail, sendViaBrevo } from '../src/mailer.js';
import { validateLeadPayload } from '../src/validateLead.js';

async function startTestServer(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('validateLeadPayload accepts valid lead data', () => {
  const result = validateLeadPayload({
    name: '  Jane Doe  ',
    email: 'jane@example.com',
    businessName: 'Acme Labs',
    websiteUrl: 'https://acme.example.com',
  });
  assert.equal(result.valid, true);
  assert.deepEqual(result.data, {
    name: 'Jane Doe',
    email: 'jane@example.com',
    businessName: 'Acme Labs',
    websiteUrl: 'https://acme.example.com/',
  });
});

test('validateLeadPayload rejects invalid email and non-http URL', () => {
  const result = validateLeadPayload({
    name: 'J',
    email: 'not-an-email',
    businessName: '',
    websiteUrl: 'javascript:alert(1)',
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.name);
  assert.ok(result.errors.email);
  assert.ok(result.errors.businessName);
  assert.ok(result.errors.websiteUrl);
});

test('formatLeadEmail escapes HTML characters', () => {
  const { html, text, subject } = formatLeadEmail({
    name: '<script>alert(1)</script>',
    email: 'test@example.com',
    businessName: 'A & B Co',
    websiteUrl: 'https://ab.example.com/',
  });
  assert.match(subject, /A & B Co/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(text, /Business Name:\s+A & B Co/);
});

test('POST /api/leads returns 201 when email dispatches', async () => {
  const dispatched = [];
  const app = createApp({
    dispatchEmail: async (lead) => {
      dispatched.push(lead);
    },
  });
  const { server, baseUrl } = await startTestServer(app);
  try {
    const res = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'http://localhost:5173',
      },
      body: JSON.stringify({
        name: 'John Smith',
        email: 'john@company.com',
        businessName: 'Company Inc',
        websiteUrl: 'https://company.com',
      }),
    });
    assert.equal(res.status, 201);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.equal(dispatched.length, 1);
    assert.equal(dispatched[0].businessName, 'Company Inc');
  } finally {
    server.close();
  }
});

test('POST /api/leads returns 400 on invalid payload', async () => {
  const app = createApp({ dispatchEmail: async () => {} });
  const { server, baseUrl } = await startTestServer(app);
  try {
    const res = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '', email: 'bad' }),
    });
    assert.equal(res.status, 400);
    const json = await res.json();
    assert.equal(json.success, false);
    assert.ok(json.errors);
  } finally {
    server.close();
  }
});

test('POST /api/leads returns 500 when email dispatch fails', async () => {
  const app = createApp({
    dispatchEmail: async () => {
      throw new Error('SMTP connection refused');
    },
  });
  const { server, baseUrl } = await startTestServer(app);
  try {
    const res = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'John Smith',
        email: 'john@company.com',
        businessName: 'Company Inc',
        websiteUrl: 'https://company.com',
      }),
    });
    assert.equal(res.status, 500);
    const json = await res.json();
    assert.equal(json.success, false);
  } finally {
    server.close();
  }
});

test('CORS rejects disallowed browser origins', async () => {
  const app = createApp({ dispatchEmail: async () => {} });
  const { server, baseUrl } = await startTestServer(app);
  try {
    const res = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil.example.com',
      },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 403);
  } finally {
    server.close();
  }
});

test('POST /api/leads allows same-origin requests', async () => {
  const app = createApp({ dispatchEmail: async () => {} });
  const { server, baseUrl } = await startTestServer(app);
  try {
    const res = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: baseUrl,
      },
      body: JSON.stringify({
        name: 'John Smith',
        email: 'john@company.com',
        businessName: 'Company Inc',
        websiteUrl: 'https://company.com',
      }),
    });
    assert.equal(res.status, 201);
  } finally {
    server.close();
  }
});

test('GET / serves built frontend index.html when present', async () => {
  const app = createApp({ dispatchEmail: async () => {} });
  const { server, baseUrl } = await startTestServer(app);
  try {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const body = await res.text();
    assert.match(body, /<!doctype html>/i);
  } finally {
    server.close();
  }
});

test('sendViaBrevo posts expected HTTPS payload with sender, to, cc, and replyTo', async () => {
  const prevEnv = {
    BREVO_API_KEY: process.env.BREVO_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    LEAD_TO_EMAIL: process.env.LEAD_TO_EMAIL,
    LEAD_CC_EMAIL: process.env.LEAD_CC_EMAIL,
  };

  process.env.BREVO_API_KEY = 'xkeysib-test-key';
  process.env.EMAIL_FROM = 'Lead System <sender@example.com>';
  process.env.LEAD_TO_EMAIL = 'first@example.com';
  process.env.LEAD_CC_EMAIL = 'second@example.com';

  let capturedRequest = null;
  try {
    const result = await sendViaBrevo(
      {
        name: 'Jane Doe',
        email: 'jane@acme.com',
        businessName: 'Acme Co',
        websiteUrl: 'https://acme.com',
      },
      {
        fetchImpl: async (url, init) => {
          capturedRequest = { url, init };
          return new Response(JSON.stringify({ messageId: '<test-id@brevo>' }), {
            status: 201,
            headers: { 'content-type': 'application/json' },
          });
        },
      }
    );

    assert.equal(result.messageId, '<test-id@brevo>');
    assert.equal(capturedRequest.url, 'https://api.brevo.com/v3/smtp/email');
    assert.equal(capturedRequest.init.headers['api-key'], 'xkeysib-test-key');
    const body = JSON.parse(capturedRequest.init.body);
    assert.deepEqual(body.sender, { name: 'Lead System', email: 'sender@example.com' });
    assert.deepEqual(body.to, [{ email: 'first@example.com' }]);
    assert.deepEqual(body.cc, [{ email: 'second@example.com' }]);
    assert.deepEqual(body.replyTo, { email: 'jane@acme.com', name: 'Jane Doe' });
    assert.match(body.subject, /New Lead Audit Request: Acme Co/);
  } finally {
    for (const [k, v] of Object.entries(prevEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});
