const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PROBLEM_WEIGHTS = {
  'Mobile issues': 3,
  'Slow website': 3,
  'Unclear messaging': 3,
  'Lack of trust': 3,
  'Not enough enquiries': 2,
  "Visitors don't take action": 2,
  'Outdated design': 1,
  'Not sure': 1,
  'Nothing major': 0,
};

export const STATE_WEIGHTS = {
  'I think it needs a complete rebuild': 4,
  'Serious usability or performance problems': 3,
  Outdated: 2,
  'Looks okay but gets poor results': 2,
  'Works well but could perform better': 1,
  'Not sure': 1,
};

function normalizeText(value, maxLen = 240) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function validateReviewSubmission(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, message: 'Request body must be a JSON object.' };
  }

  const rawAnswers = body.answers && typeof body.answers === 'object' ? body.answers : body;
  const firstName = normalizeText(body.firstName ?? rawAnswers.firstName, 120);
  const email = normalizeText(body.email ?? rawAnswers.email, 254);
  const rawUrl = normalizeText(body.websiteUrl ?? rawAnswers.websiteUrl, 500);

  if (!firstName || !email || !rawUrl) {
    return { valid: false, message: 'Name, email, and website URL are required.' };
  }

  if (!EMAIL_REGEX.test(email)) {
    return { valid: false, message: 'Please enter a valid email address.' };
  }

  let websiteUrl = rawUrl;
  try {
    const candidate = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, message: 'Website URL must start with http:// or https://.' };
    }
    websiteUrl = parsed.toString();
  } catch {
    return { valid: false, message: 'Please enter a valid website URL.' };
  }

  const answers = {
    websiteUrl,
    businessType: normalizeText(rawAnswers.businessType),
    mainPurpose: normalizeText(rawAnswers.mainPurpose ?? rawAnswers.mainJob),
    biggestProblem: normalizeText(rawAnswers.biggestProblem),
    currentState: normalizeText(rawAnswers.currentState ?? rawAnswers.currentWebsiteStatus),
    desiredOutcome: normalizeText(rawAnswers.desiredOutcome),
    timeline: normalizeText(rawAnswers.timeline),
  };

  return {
    valid: true,
    data: {
      firstName,
      email,
      websiteUrl,
      answers,
    },
  };
}

export function calculateTriage(answers = {}) {
  let score = 0;

  score += PROBLEM_WEIGHTS[answers.biggestProblem] || 0;
  score += STATE_WEIGHTS[answers.currentState] || 0;

  let category = 'KEEP';
  if (score >= 6) category = 'REBUILD';
  else if (score >= 3) category = 'IMPROVE';

  return { score, category };
}
