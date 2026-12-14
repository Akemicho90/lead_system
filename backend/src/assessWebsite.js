const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const RESULT_TEMPLATES = {
  KEEP: {
    category: 'KEEP',
    headline: 'Your website probably doesn’t need a complete rebuild.',
    whatItMeans:
      'The foundation may be worth keeping. The opportunity is likely in refining messaging, trust, calls to action, or conversion paths.',
    conclusion:
      'Your website doesn’t appear to need a complete rebuild based on your answers. The opportunity is likely in refining what you already have.',
  },
  IMPROVE: {
    category: 'IMPROVE',
    headline: 'Your website has a foundation, but something is getting in the way.',
    whatItMeans:
      'The biggest opportunities may involve messaging, user experience, mobile usability, calls to action, trust, or the visitor journey.',
    conclusion:
      'You don’t necessarily need a new website. You need to fix what is getting in the way of the current one.',
  },
  REBUILD: {
    category: 'REBUILD',
    headline: 'Your website may be working against the business instead of helping it.',
    whatItMeans:
      'The friction may be broad enough that isolated fixes will not be sufficient. A strategic rebuild may be worth considering.',
    conclusion:
      'Based on your answers, the problems appear broad enough that fixing individual sections may not be enough. A strategic rebuild may be worth considering.',
  },
};

export const PROBLEM_WEIGHTS = {
  'Mobile issues': 3,
  'Unclear message': 3,
  'Lack of trust': 3,
  'Not enough enquiries': 2,
  "Visitors don't take action": 2,
  'Slow website': 2,
  'Outdated design': 1,
  'Nothing major': 0,
  'Not sure': 0,
};

export const STATUS_WEIGHTS = {
  'I think it needs a complete rebuild': 4,
  'Serious usability/performance problems': 3,
  Outdated: 2,
  'Looks okay but gets poor results': 2,
  'Works well but could perform better': 1,
  'Not sure': 1,
};

export const TIMELINE_WEIGHTS = {
  Immediately: 2,
  'Within 30 days': 2,
  'Within 1–3 months': 1,
  'Just researching for now': 0,
};

function normalizeText(value, maxLen = 200) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function normalizeProblems(value) {
  if (Array.isArray(value)) {
    return [...new Set(value.map((item) => normalizeText(item, 120)).filter(Boolean))];
  }
  const single = normalizeText(value, 120);
  return single ? [single] : [];
}

export function validateAssessmentPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, message: 'Request body must be a JSON object.' };
  }

  const firstName = normalizeText(body.firstName, 120);
  const email = normalizeText(body.email, 254);
  const rawUrl = normalizeText(body.websiteUrl, 500);

  if (!firstName || !email || !rawUrl) {
    return { valid: false, message: 'Missing required fields.' };
  }

  if (!EMAIL_REGEX.test(email)) {
    return { valid: false, message: 'Please provide a valid email address.' };
  }

  let websiteUrl = rawUrl;
  try {
    const candidate = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, message: 'Website URL must use http:// or https://.' };
    }
    websiteUrl = parsed.toString();
  } catch {
    return { valid: false, message: 'Please provide a valid website URL.' };
  }

  return {
    valid: true,
    data: {
      websiteUrl,
      businessType: normalizeText(body.businessType),
      mainJob: normalizeText(body.mainJob),
      biggestProblem: normalizeProblems(body.biggestProblem),
      currentWebsiteStatus: normalizeText(body.currentWebsiteStatus),
      desiredOutcome: normalizeText(body.desiredOutcome),
      timeline: normalizeText(body.timeline),
      firstName,
      email,
    },
  };
}

export function calculateAssessmentScore(answers) {
  let score = 0;

  const problems = Array.isArray(answers.biggestProblem)
    ? answers.biggestProblem
    : answers.biggestProblem
      ? [answers.biggestProblem]
      : [];

  for (const problem of problems) {
    score += PROBLEM_WEIGHTS[problem] || 0;
  }

  score += STATUS_WEIGHTS[answers.currentWebsiteStatus] || 0;
  score += TIMELINE_WEIGHTS[answers.timeline] || 0;

  if (score <= 5) return { score, ...RESULT_TEMPLATES.KEEP };
  if (score <= 11) return { score, ...RESULT_TEMPLATES.IMPROVE };
  return { score, ...RESULT_TEMPLATES.REBUILD };
}
