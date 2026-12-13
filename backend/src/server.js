import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { sendLeadEmail } from './mailer.js';
import { validateLeadPayload } from './validateLead.js';

export function createApp({ dispatchEmail = sendLeadEmail } = {}) {
  const app = express();

  const allowedOrigins = (process.env.ALLOWED_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        // Reject unknown browser origins; allow exact matches from ALLOWED_ORIGIN.
        // Non-browser health checks (no Origin header) are allowed on /health;
        // /api/leads strictly checks browser Origin when present.
        if (!origin) {
          return callback(null, true);
        }
        const normalized = origin.replace(/\/+$/, '');
        if (allowedOrigins.includes(normalized)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} is not allowed by CORS`));
      },
      methods: ['POST', 'GET', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
    })
  );

  app.use(express.json({ limit: '16kb' }));

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.post('/api/leads', async (req, res) => {
    const result = validateLeadPayload(req.body);
    if (!result.valid) {
      return res.status(400).json({
        success: false,
        message: 'Please check the submitted fields.',
        errors: result.errors,
      });
    }

    try {
      await dispatchEmail(result.data);
      return res.status(201).json({
        success: true,
        message: 'Your audit request has been sent.',
      });
    } catch (error) {
      console.error('Failed to dispatch lead email:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Unable to send your request right now. Please try again shortly.',
      });
    }
  });

  app.use((err, _req, res, _next) => {
    if (err?.message?.includes('CORS')) {
      return res.status(403).json({
        success: false,
        message: 'Origin not permitted.',
      });
    }
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({
        success: false,
        message: 'Invalid JSON payload.',
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  });

  return app;
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));
if (isMain || process.env.RENDER) {
  const port = Number(process.env.PORT || 3001);
  const app = createApp();
  app.listen(port, () => {
    console.log(`Lead pass-through API listening on port ${port}`);
  });
}
