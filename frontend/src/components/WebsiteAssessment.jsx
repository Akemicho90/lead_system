import { useEffect, useRef, useState } from 'react';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const STRATEGY_CALL_URL = (import.meta.env.VITE_STRATEGY_CALL_URL || '').trim();
const CONTACT_EMAIL = (import.meta.env.VITE_CONTACT_EMAIL || 'ichoakem2@gmail.com').trim();
const STORAGE_KEY = 'website_reality_check_progress_v2';

const INITIAL_ANSWERS = {
  websiteUrl: '',
  businessType: '',
  mainPurpose: '',
  biggestProblem: '',
  currentState: '',
  desiredOutcome: '',
  timeline: '',
  firstName: '',
  email: '',
};

const HOW_IT_WORKS = [
  'Share your website.',
  "I'll review it personally.",
  'Get your findings by email.',
];

const PROBLEM_BULLETS = [
  "Visitors aren't taking action.",
  'Your website feels outdated.',
  "You're struggling to get enquiries.",
  'Your website no longer reflects your vision.',
  "You're unsure what needs fixing.",
];

const BUSINESS_TYPES = [
  'E-commerce',
  'Service business',
  'Agency',
  'SaaS / Technology',
  'Professional services',
  'Healthcare',
  'Hospitality',
  'Personal brand / Portfolio',
  'Non-profit / Organisation',
  'Other',
];

const MAIN_PURPOSES = [
  'Generate enquiries',
  'Generate leads',
  'Sell products',
  'Book appointments',
  'Build trust and credibility',
  'Explain services',
  'Showcase my work',
  'Other',
];

const BIGGEST_PROBLEMS = [
  'Not enough enquiries',
  "Visitors don't take action",
  'Outdated design',
  'Mobile issues',
  'Slow website',
  'Unclear messaging',
  'Lack of trust',
  'Not sure',
  'Nothing major',
];

const CURRENT_STATES = [
  'Works well but could perform better',
  'Looks okay but gets poor results',
  'Outdated',
  'Serious usability or performance problems',
  'I think it needs a complete rebuild',
  'Not sure',
];

const DESIRED_OUTCOMES = [
  'More enquiries',
  'More sales',
  'More bookings',
  'Better-qualified leads',
  'Better credibility',
  'Less friction for visitors',
  'Not sure',
];

const TIMELINES = [
  'Immediately',
  'Within 30 days',
  'Within 1–3 months',
  'Just researching for now',
];

function validateUrl(url) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return false;
  try {
    const formatted = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(formatted);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

export default function WebsiteAssessment() {
  const [currentStep, setCurrentStep] = useState(0); // 0 = Landing, 1-7 = Questions, 8 = Email Details, 9 = Confirmation
  const [answers, setAnswers] = useState(INITIAL_ANSWERS);
  const [isLoading, setIsLoading] = useState(false);
  const [isSlowRequest, setIsSlowRequest] = useState(false);
  const [error, setError] = useState('');
  const slowTimerRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          setAnswers((prev) => ({
            ...prev,
            ...(parsed.answers || {}),
          }));
          if (typeof parsed.currentStep === 'number' && parsed.currentStep >= 0 && parsed.currentStep <= 8) {
            setCurrentStep(parsed.currentStep);
          }
        }
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }

    return () => {
      if (slowTimerRef.current) {
        clearTimeout(slowTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (currentStep > 0 && currentStep < 9) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ currentStep, answers }));
    }
  }, [currentStep, answers]);

  function handleAnswer(field, value) {
    setError('');
    setAnswers((prev) => ({ ...prev, [field]: value }));
  }

  function handleNext() {
    setError('');

    if (currentStep === 1 && !validateUrl(answers.websiteUrl)) {
      setError('Please enter a valid website URL (e.g., https://example.com).');
      return;
    }
    if (currentStep === 2 && !answers.businessType) {
      setError('Please select what best describes your work or organisation.');
      return;
    }
    if (currentStep === 3 && !answers.mainPurpose) {
      setError('Please select the main purpose of your website.');
      return;
    }
    if (currentStep === 4 && !answers.biggestProblem) {
      setError('Please select your biggest problem right now.');
      return;
    }
    if (currentStep === 5 && !answers.currentState) {
      setError('Please select how you would describe your current website.');
      return;
    }
    if (currentStep === 6 && !answers.desiredOutcome) {
      setError('Please select what you would like a better website to achieve.');
      return;
    }
    if (currentStep === 7 && !answers.timeline) {
      setError('Please select when you would like to address this.');
      return;
    }

    setCurrentStep((prev) => prev + 1);
  }

  function handleBack() {
    setError('');
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  }

  function handleReset() {
    localStorage.removeItem(STORAGE_KEY);
    setAnswers(INITIAL_ANSWERS);
    setError('');
    setCurrentStep(0);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!answers.firstName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(answers.email.trim())) {
      setError('Please provide your first name and a valid email address.');
      return;
    }

    setIsLoading(true);
    setIsSlowRequest(false);
    setError('');

    slowTimerRef.current = setTimeout(() => {
      setIsSlowRequest(true);
    }, 3500);

    try {
      const normalizedUrl = /^https?:\/\//i.test(answers.websiteUrl.trim())
        ? answers.websiteUrl.trim()
        : `https://${answers.websiteUrl.trim()}`;

      const response = await fetch(`${API_BASE_URL}/api/submit-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: answers.firstName.trim(),
          email: answers.email.trim(),
          websiteUrl: normalizedUrl,
          answers: {
            websiteUrl: normalizedUrl,
            businessType: answers.businessType,
            mainPurpose: answers.mainPurpose,
            biggestProblem: answers.biggestProblem,
            currentState: answers.currentState,
            desiredOutcome: answers.desiredOutcome,
            timeline: answers.timeline,
          },
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Failed to process submission.');
      }

      localStorage.removeItem(STORAGE_KEY);
      setCurrentStep(9);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      if (slowTimerRef.current) {
        clearTimeout(slowTimerRef.current);
        slowTimerRef.current = null;
      }
      setIsLoading(false);
      setIsSlowRequest(false);
    }
  }

  const strategyCallHref =
    STRATEGY_CALL_URL ||
    `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Strategy Call — Website Reality Check')}`;

  return (
    <div className="assessment-container">
      {currentStep >= 1 && currentStep <= 7 && (
        <div className="progress-wrap">
          <div className="progress-meta">
            <span>Let&apos;s get to know your website.</span>
            <span>{currentStep} of 7</span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuenow={currentStep}
            aria-valuemin={1}
            aria-valuemax={7}
          >
            <div className="progress-fill" style={{ width: `${(currentStep / 7) * 100}%` }} />
          </div>
        </div>
      )}

      {currentStep === 0 && (
        <div className="landing-flow">
          <div className="assess-step">
            <span className="assess-eyebrow">WEBSITE REALITY CHECK</span>
            <h1 id="request-heading" className="form-title">
              Does your website need a fresh start?
            </h1>
            <p className="form-subtitle">
              Find out what&apos;s working, what&apos;s not, and what needs to change.
            </p>
            <button type="button" className="cta-button" onClick={() => setCurrentStep(1)}>
              Get My Website Reviewed
            </button>
            <p className="hero-microcopy">Free &middot; Takes 2 minutes</p>
          </div>

          <div className="landing-divider" aria-hidden="true" />

          <div className="landing-section">
            <h2 className="section-heading">Three simple steps.</h2>
            <ol className="steps-list">
              {HOW_IT_WORKS.map((step, index) => (
                <li key={step} className="steps-item">
                  <span className="step-num">{index + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="landing-divider" aria-hidden="true" />

          <div className="landing-section">
            <h2 className="section-heading">Is your website doing enough?</h2>
            <ul className="problem-list">
              {PROBLEM_BULLETS.map((bullet) => (
                <li key={bullet} className="problem-item">
                  <span className="problem-dot" aria-hidden="true" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {currentStep === 1 && (
        <form
          className="assess-step"
          onSubmit={(e) => {
            e.preventDefault();
            handleNext();
          }}
        >
          <h2 className="assess-question">What&apos;s your website URL?</h2>
          <div className="field-group">
            <label className="field-label" htmlFor="assess-url">
              Website URL
            </label>
            <input
              id="assess-url"
              name="websiteUrl"
              type="text"
              inputMode="url"
              className="field-input"
              placeholder="https://yourcompany.com"
              value={answers.websiteUrl}
              onChange={(e) => handleAnswer('websiteUrl', e.target.value)}
              autoFocus
            />
          </div>
          {error && (
            <div className="status-banner status-banner--error" role="alert">
              {error}
            </div>
          )}
          <div className="assess-actions">
            <button type="button" className="secondary-button assess-btn-back" onClick={handleBack}>
              Back
            </button>
            <button type="submit" className="cta-button assess-btn-next">
              Next
            </button>
          </div>
        </form>
      )}

      {currentStep === 2 && (
        <div className="assess-step">
          <h2 className="assess-question">What best describes your work or organisation?</h2>
          <div
            className="option-list option-list--grid"
            role="radiogroup"
            aria-label="Work or organisation"
          >
            {BUSINESS_TYPES.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={answers.businessType === option}
                className={`option-card ${answers.businessType === option ? 'option-card--selected' : ''}`}
                onClick={() => handleAnswer('businessType', option)}
              >
                {option}
              </button>
            ))}
          </div>
          {error && (
            <div className="status-banner status-banner--error" role="alert">
              {error}
            </div>
          )}
          <div className="assess-actions">
            <button type="button" className="secondary-button assess-btn-back" onClick={handleBack}>
              Back
            </button>
            <button type="button" className="cta-button assess-btn-next" onClick={handleNext}>
              Next
            </button>
          </div>
        </div>
      )}

      {currentStep === 3 && (
        <div className="assess-step">
          <h2 className="assess-question">What&apos;s the main purpose of your website?</h2>
          <div
            className="option-list option-list--grid"
            role="radiogroup"
            aria-label="Main purpose"
          >
            {MAIN_PURPOSES.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={answers.mainPurpose === option}
                className={`option-card ${answers.mainPurpose === option ? 'option-card--selected' : ''}`}
                onClick={() => handleAnswer('mainPurpose', option)}
              >
                {option}
              </button>
            ))}
          </div>
          {error && (
            <div className="status-banner status-banner--error" role="alert">
              {error}
            </div>
          )}
          <div className="assess-actions">
            <button type="button" className="secondary-button assess-btn-back" onClick={handleBack}>
              Back
            </button>
            <button type="button" className="cta-button assess-btn-next" onClick={handleNext}>
              Next
            </button>
          </div>
        </div>
      )}

      {currentStep === 4 && (
        <div className="assess-step">
          <h2 className="assess-question">What&apos;s your biggest problem right now?</h2>
          <div
            className="option-list option-list--grid"
            role="radiogroup"
            aria-label="Biggest problem"
          >
            {BIGGEST_PROBLEMS.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={answers.biggestProblem === option}
                className={`option-card ${answers.biggestProblem === option ? 'option-card--selected' : ''}`}
                onClick={() => handleAnswer('biggestProblem', option)}
              >
                {option}
              </button>
            ))}
          </div>
          {error && (
            <div className="status-banner status-banner--error" role="alert">
              {error}
            </div>
          )}
          <div className="assess-actions">
            <button type="button" className="secondary-button assess-btn-back" onClick={handleBack}>
              Back
            </button>
            <button type="button" className="cta-button assess-btn-next" onClick={handleNext}>
              Next
            </button>
          </div>
        </div>
      )}

      {currentStep === 5 && (
        <div className="assess-step">
          <h2 className="assess-question">How would you describe your current website?</h2>
          <div className="option-list" role="radiogroup" aria-label="Current website state">
            {CURRENT_STATES.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={answers.currentState === option}
                className={`option-card ${answers.currentState === option ? 'option-card--selected' : ''}`}
                onClick={() => handleAnswer('currentState', option)}
              >
                {option}
              </button>
            ))}
          </div>
          {error && (
            <div className="status-banner status-banner--error" role="alert">
              {error}
            </div>
          )}
          <div className="assess-actions">
            <button type="button" className="secondary-button assess-btn-back" onClick={handleBack}>
              Back
            </button>
            <button type="button" className="cta-button assess-btn-next" onClick={handleNext}>
              Next
            </button>
          </div>
        </div>
      )}

      {currentStep === 6 && (
        <div className="assess-step">
          <h2 className="assess-question">What would you like a better website to achieve?</h2>
          <div
            className="option-list option-list--grid"
            role="radiogroup"
            aria-label="Desired outcome"
          >
            {DESIRED_OUTCOMES.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={answers.desiredOutcome === option}
                className={`option-card ${answers.desiredOutcome === option ? 'option-card--selected' : ''}`}
                onClick={() => handleAnswer('desiredOutcome', option)}
              >
                {option}
              </button>
            ))}
          </div>
          {error && (
            <div className="status-banner status-banner--error" role="alert">
              {error}
            </div>
          )}
          <div className="assess-actions">
            <button type="button" className="secondary-button assess-btn-back" onClick={handleBack}>
              Back
            </button>
            <button type="button" className="cta-button assess-btn-next" onClick={handleNext}>
              Next
            </button>
          </div>
        </div>
      )}

      {currentStep === 7 && (
        <div className="assess-step">
          <h2 className="assess-question">When would you like to address this?</h2>
          <div className="option-list" role="radiogroup" aria-label="Timeline">
            {TIMELINES.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={answers.timeline === option}
                className={`option-card ${answers.timeline === option ? 'option-card--selected' : ''}`}
                onClick={() => handleAnswer('timeline', option)}
              >
                {option}
              </button>
            ))}
          </div>
          {error && (
            <div className="status-banner status-banner--error" role="alert">
              {error}
            </div>
          )}
          <div className="assess-actions">
            <button type="button" className="secondary-button assess-btn-back" onClick={handleBack}>
              Back
            </button>
            <button type="button" className="cta-button assess-btn-next" onClick={handleNext}>
              Next
            </button>
          </div>
        </div>
      )}

      {currentStep === 8 && (
        <form className="assess-step" onSubmit={handleSubmit}>
          <h2 className="assess-question">Where should I send your review?</h2>
          <p className="assess-hint">
            I&apos;ll personally assess your website and email you my findings and recommendations.
          </p>

          <div className="field-group">
            <label className="field-label" htmlFor="assess-first-name">
              First name
            </label>
            <input
              id="assess-first-name"
              name="firstName"
              type="text"
              className="field-input"
              placeholder="Jane"
              autoComplete="given-name"
              required
              value={answers.firstName}
              onChange={(e) => handleAnswer('firstName', e.target.value)}
              disabled={isLoading}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="assess-email">
              Email address
            </label>
            <input
              id="assess-email"
              name="email"
              type="email"
              className="field-input"
              placeholder="name@yourcompany.com"
              autoComplete="email"
              required
              value={answers.email}
              onChange={(e) => handleAnswer('email', e.target.value)}
              disabled={isLoading}
            />
          </div>

          {error && (
            <div className="status-banner status-banner--error" role="alert">
              {error}
            </div>
          )}

          <div className="assess-actions">
            <button
              type="button"
              className="secondary-button assess-btn-back"
              onClick={handleBack}
              disabled={isLoading}
            >
              Back
            </button>
            <button type="submit" className="cta-button assess-btn-next" disabled={isLoading}>
              {isLoading ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  <span>Submitting for review…</span>
                </>
              ) : (
                <span>Submit for Review</span>
              )}
            </button>
          </div>

          <p className="privacy-note">
            Your details will only be used for your website review and related follow-up.
          </p>

          {isLoading && isSlowRequest && (
            <p className="cold-start-note" role="status" aria-live="polite">
              Waking up the server—Render free-tier cold starts can take a few seconds…
            </p>
          )}
        </form>
      )}

      {currentStep === 9 && (
        <div className="success-state" role="status" aria-live="polite">
          <div className="success-badge" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path
                d="M5 13l4 4L19 7"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <h2 className="success-title">Your website is on my review list.</h2>
          <p className="success-copy">
            Your submission has been received. I&apos;ll review your website and send my findings to
            your email. Keep an eye on your inbox.
          </p>

          <div className="final-cta-card">
            <h3 className="final-cta-heading">Your website deserves a closer look.</h3>
            <p className="final-cta-copy">Let&apos;s find the right way forward.</p>
            <a
              className="cta-button cta-link"
              href={strategyCallHref}
              target={STRATEGY_CALL_URL ? '_blank' : undefined}
              rel={STRATEGY_CALL_URL ? 'noreferrer' : undefined}
            >
              Book a Strategy Call
            </a>
          </div>

          <button type="button" className="secondary-button" onClick={handleReset}>
            Submit another website
          </button>
        </div>
      )}
    </div>
  );
}
