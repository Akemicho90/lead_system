import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { calculateAssessmentScore, validateAssessmentPayload } from './assessWebsite.js';
import { sendAssessmentEmail, sendLeadEmail, sendReviewSubmissionEmail } from './mailer.js';
import { calculateTriage, validateReviewSubmission } from './utils/scoring.js';
import { validateLeadPayload } from './validateLead.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_FRONTEND_DIST = path.resolve(__dirname, '../../frontend/dist');

export function createApp({
  dispatchEmail = sendLeadEmail,
  dispatchAssessment = sendAssessmentEmail,
  dispatchReview = sendReviewSubmissionEmail,
  frontendDistDir = DEFAULT_FRONTEND_DIST,
} = {}) {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = (
    process.env.ALLOWED_ORIGIN ||
    'http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173'
  )
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (process.env.RENDER_EXTERNAL_URL) {
    allowedOrigins.push(process.env.RENDER_EXTERNAL_URL.trim().replace(/\/+$/, ''));
  }

  app.use(
    cors((req, callback) => {
      const origin = req.header('Origin');
      if (!origin) {
        return callback(null, { origin: false });
      }

      const normalized = origin.replace(/\/+$/, '');
      const host = req.get('host');
      const sameOrigin = host ? `${req.protocol}://${host}` : '';

      if (
        allowedOrigins.includes('*') ||
        normalized === sameOrigin ||
        allowedOrigins.includes(normalized)
      ) {
        return callback(null, {
          origin: true,
          methods: ['POST', 'GET', 'OPTIONS'],
          allowedHeaders: ['Content-Type'],
        });
      }

      return callback(new Error(`Origin ${origin} is not allowed by CORS`));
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

  app.post('/api/assess', async (req, res) => {
    const validation = validateAssessmentPayload(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const result = calculateAssessmentScore(validation.data);

    try {
      await dispatchAssessment(validation.data, result);
      return res.status(200).json({
        success: true,
        result,
      });
    } catch (error) {
      console.error('Failed to dispatch assessment email:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Unable to complete your assessment right now. Please try again shortly.',
      });
    }
  });

  app.post('/api/submit-review', async (req, res) => {
    const validation = validateReviewSubmission(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: validation.message,
        message: validation.message,
      });
    }

    const triage = calculateTriage(validation.data.answers);

    try {
      await dispatchReview(validation.data, triage);
      return res.status(200).json({
        success: true,
        message: 'Your website is on my review list.',
      });
    } catch (error) {
      console.error('Failed to dispatch review submission:', error.message);
      return res.status(500).json({
        success: false,
        error: 'Failed to process submission.',
        message: 'Unable to submit your review right now. Please try again shortly.',
      });
    }
  });

  const indexHtmlPath = path.join(frontendDistDir, 'index.html');
  if (fs.existsSync(indexHtmlPath)) {
    app.use(express.static(frontendDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        return next();
      }
      return res.sendFile(indexHtmlPath);
    });
  } else {
    app.get('/', (_req, res) => {
      res.status(200).json({
        status: 'ok',
        message: 'Lead System API is live and running.',
      });
    });
  }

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

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const port = Number(process.env.PORT || 3001);
  const app = createApp();
  app.listen(port, () => {
    console.log(`Lead pass-through server listening on port ${port}`);
  });
}
