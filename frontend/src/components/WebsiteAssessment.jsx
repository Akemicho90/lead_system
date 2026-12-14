import { useEffect, useRef, useState } from 'react';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const STORAGE_KEY = 'website_reality_check_progress';

const INITIAL_ANSWERS = {
  websiteUrl: '',
  businessType: '',
  mainJob: '',
  biggestProblem: [],
  currentWebsiteStatus: '',
  desiredOutcome: '',
  timeline: '',
  firstName: '',
  email: '',
};

const BUSINESS_TYPES = [
  'Service Business / Agency',
  'Local / Brick-and-Mortar',
  'E-commerce / Online Store',
  'SaaS / Tech Product',
  'Consultant / Solo Founder',
  'Other',
];

const MAIN_JOBS = [
  'Generate leads & enquiries',
  'Book consultations or calls',
  'Sell products online',
  'Build credibility & trust',
  'Educate & inform visitors',
];

const PROBLEM_OPTIONS = [
  'Mobile issues',
  'Unclear message',
  'Lack of trust',
  'Not enough enquiries',
  "Visitors don't take action",
  'Slow website',
  'Outdated design',
  'Nothing major',
  'Not sure',
];

const STATUS_OPTIONS = [
  'I think it needs a complete rebuild',
  'Serious usability/performance problems',
  'Outdated',
  'Looks okay but gets poor results',
  'Works well but could perform better',
  'Not sure',
];

const OUTCOME_OPTIONS = [
  'More qualified enquiries',
  'Higher visitor-to-lead conversion',
  'Stronger trust & clearer positioning',
  'Faster mobile experience',
  'A fresh, modern launch',
];

const TIMELINE_OPTIONS = [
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

export default function WebsiteAssessment({ onNavigateHome }) {
  const [currentStep, setCurrentStep] = useState(0); // 0 = Hero, 1-7 = Questions, 8 = Lead Capture, 9 = Result
  const [answers, setAnswers] = useState(INITIAL_ANSWERS);
  const [result, setResult] = useState(null);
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
            biggestProblem: Array.isArray(parsed.answers?.biggestProblem)
              ? parsed.answers.biggestProblem
              : [],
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

  function toggleProblem(option) {
    setError('');
    setAnswers((prev) => {
      const current = Array.isArray(prev.biggestProblem) ? prev.biggestProblem : [];
      const isNeutral = option === 'Nothing major' || option === 'Not sure';

      if (current.includes(option)) {
        return { ...prev, biggestProblem: current.filter((item) => item !== option) };
      }

      if (isNeutral) {
        return { ...prev, biggestProblem: [option] };
      }

      const filtered = current.filter((item) => item !== 'Nothing major' && item !== 'Not sure');
      return { ...prev, biggestProblem: [...filtered, option] };
    });
  }

  function handleNext() {
    setError('');

    if (currentStep === 1 && !validateUrl(answers.websiteUrl)) {
      setError('Please enter a valid website URL (e.g., https://example.com).');
      return;
    }
    if (currentStep === 2 && !answers.businessType) {
      setError('Please select your business type.');
      return;
    }
    if (currentStep === 3 && !answers.mainJob) {
      setError('Please select the main job for your website.');
      return;
    }
    if (currentStep === 4 && (!Array.isArray(answers.biggestProblem) || answers.biggestProblem.length === 0)) {
      setError('Please select at least one option.');
      return;
    }
    if (currentStep === 5 && !answers.currentWebsiteStatus) {
      setError('Please select how your current website performs.');
      return;
    }
    if (currentStep === 6 && !answers.desiredOutcome) {
      setError('Please select your desired 90-day outcome.');
      return;
    }
    if (currentStep === 7 && !answers.timeline) {
      setError('Please select your timeline.');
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
    setResult(null);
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

      const response = await fetch(`${API_BASE_URL}/api/assess`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...answers,
          websiteUrl: normalizedUrl,
          firstName: answers.firstName.trim(),
          email: answers.email.trim(),
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || 'Submission failed. Please try again.');
      }

      setResult(data.result);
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

  return (
    <div className="assessment-container">
      {currentStep >= 1 && currentStep <= 7 && (
        <div className="progress-wrap">
          <div className="progress-meta">
            <span>Step {currentStep} of 7</span>
            <span>{Math.round((currentStep / 7) * 100)}%</span>
          </div>
          <div className="progress-track" role="progressbar" aria-valuenow={currentStep} aria-valuemin={1} aria-valuemax={7}>
            <div className="progress-fill" style={{ width: `${(currentStep / 7) * 100}%` }} />
          </div>
        </div>
      )}

      {currentStep === 0 && (
        <div className="assess-step">
          <span className="assess-eyebrow">Diagnostic &middot; 7 Quick Questions</span>
          <h1 id="request-heading" className="form-title">
            Website Reality Check
          </h1>
          <p className="form-subtitle">
            Find out in 60 seconds whether your current website needs light refinements, targeted
            conversion fixes, or a strategic rebuild.
          </p>
          <button type="button" className="cta-button" onClick={() => setCurrentStep(1)}>
            Start Reality Check
          </button>
          <button type="button" className="text-link-button" onClick={onNavigateHome}>
            Already know you want a full audit? Send a direct request &rarr;
          </button>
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
          <h2 className="assess-question">What is your website URL?</h2>
          <p className="assess-hint">We&apos;ll tailor the diagnostic and audit summary to your site.</p>
          <div className="field-group">
            <label className="field-label" htmlFor="assess-url">
              Website URL
            </label>
            <input
              id="assess-url"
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
          <h2 className="assess-question">What type of business do you run?</h2>
          <div className="option-list" role="radiogroup" aria-label="Business type">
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
          <h2 className="assess-question">What is the main job your website needs to do?</h2>
          <div className="option-list" role="radiogroup" aria-label="Main job">
            {MAIN_JOBS.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={answers.mainJob === option}
                className={`option-card ${answers.mainJob === option ? 'option-card--selected' : ''}`}
                onClick={() => handleAnswer('mainJob', option)}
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
          <h2 className="assess-question">What is the biggest problem with your website?</h2>
          <p className="assess-hint">Select all that apply.</p>
          <div className="option-list option-list--grid" role="group" aria-label="Biggest problems">
            {PROBLEM_OPTIONS.map((option) => {
              const selected =
                Array.isArray(answers.biggestProblem) && answers.biggestProblem.includes(option);
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={selected}
                  className={`option-card ${selected ? 'option-card--selected' : ''}`}
                  onClick={() => toggleProblem(option)}
                >
                  {option}
                </button>
              );
            })}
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
          <div className="option-list" role="radiogroup" aria-label="Current website status">
            {STATUS_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={answers.currentWebsiteStatus === option}
                className={`option-card ${
                  answers.currentWebsiteStatus === option ? 'option-card--selected' : ''
                }`}
                onClick={() => handleAnswer('currentWebsiteStatus', option)}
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
          <h2 className="assess-question">What would a successful result look like in 90 days?</h2>
          <div className="option-list" role="radiogroup" aria-label="Desired outcome">
            {OUTCOME_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={answers.desiredOutcome === option}
                className={`option-card ${
                  answers.desiredOutcome === option ? 'option-card--selected' : ''
                }`}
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
          <h2 className="assess-question">What is your timeline for addressing this?</h2>
          <div className="option-list" role="radiogroup" aria-label="Timeline">
            {TIMELINE_OPTIONS.map((option) => (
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
          <span className="assess-eyebrow">Final Step</span>
          <h2 className="assess-question">See your Website Reality Check result</h2>
          <p className="assess-hint">
            Enter your name and email to unlock your score and personalized recommendation.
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
              Email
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
                  <span>Analyzing your website responses...</span>
                </>
              ) : (
                <span>Get My Result</span>
              )}
            </button>
          </div>

          {isLoading && isSlowRequest && (
            <p className="cold-start-note" role="status" aria-live="polite">
              Waking up the server—Render free-tier cold starts can take a few seconds…
            </p>
          )}
        </form>
      )}

      {currentStep === 9 && result && (
        <div className="result-state" role="status" aria-live="polite">
          <div className="result-header">
            <span className={`result-badge result-badge--${result.category.toLowerCase()}`}>
              {result.category}
            </span>
            <span className="result-score">Impact score: {result.score} pts</span>
          </div>
          <h2 className="result-headline">{result.headline}</h2>
          <div className="result-block">
            <span className="result-label">What this means</span>
            <p className="result-copy">{result.whatItMeans}</p>
          </div>
          <div className="result-block">
            <span className="result-label">Bottom line</span>
            <p className="result-copy">{result.conclusion}</p>
          </div>
          <button type="button" className="cta-button" onClick={onNavigateHome}>
            Request a Free Website Audit
          </button>
          <button type="button" className="secondary-button" onClick={handleReset}>
            Retake Reality Check
          </button>
        </div>
      )}
    </div>
  );
}
