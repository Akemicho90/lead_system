import { useEffect, useRef, useState } from 'react';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

const INITIAL_FORM = {
  name: '',
  email: '',
  businessName: '',
  websiteUrl: '',
};

export default function LeadForm() {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error
  const [serverError, setServerError] = useState('');
  const [isSlowRequest, setIsSlowRequest] = useState(false);
  const [submittedLead, setSubmittedLead] = useState(null);
  const slowTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (slowTimerRef.current) {
        clearTimeout(slowTimerRef.current);
      }
    };
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (status === 'error') {
      setStatus('idle');
      setServerError('');
    }
  }

  function validateClient(data) {
    const errors = {};
    const name = data.name.trim();
    const email = data.email.trim();
    const businessName = data.businessName.trim();
    const websiteUrl = data.websiteUrl.trim();

    if (name.length < 2) {
      errors.name = 'Please enter your full name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (businessName.length < 2) {
      errors.businessName = 'Please enter your business name.';
    }
    try {
      const parsed = new URL(websiteUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.websiteUrl = 'Website URL must start with http:// or https://.';
      }
    } catch {
      errors.websiteUrl = 'Please enter a valid URL (e.g. https://yourcompany.com).';
    }
    return errors;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    // Trigger native browser validation UI first
    if (!event.currentTarget.checkValidity()) {
      event.currentTarget.reportValidity();
      return;
    }

    const clientErrors = validateClient(formData);
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setStatus('submitting');
    setServerError('');
    setIsSlowRequest(false);

    // Smoothly inform the user if Render's free tier is waking up from a cold start
    slowTimerRef.current = setTimeout(() => {
      setIsSlowRequest(true);
    }, 3500);

    try {
      const endpoint = `${API_BASE_URL}/api/leads`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim(),
          businessName: formData.businessName.trim(),
          websiteUrl: formData.websiteUrl.trim(),
        }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (payload.errors && typeof payload.errors === 'object') {
          setFieldErrors(payload.errors);
        }
        throw new Error(
          payload.message || 'Unable to send your request right now. Please try again.'
        );
      }

      setSubmittedLead({
        name: formData.name.trim(),
        email: formData.email.trim(),
        businessName: formData.businessName.trim(),
        websiteUrl: formData.websiteUrl.trim(),
      });
      setFormData(INITIAL_FORM);
      setFieldErrors({});
      setStatus('success');
    } catch (error) {
      setStatus('error');
      setServerError(
        error instanceof Error
          ? error.message
          : 'Network error while sending your request. Please try again.'
      );
    } finally {
      if (slowTimerRef.current) {
        clearTimeout(slowTimerRef.current);
        slowTimerRef.current = null;
      }
      setIsSlowRequest(false);
    }
  }

  if (status === 'success' && submittedLead) {
    return (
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
        <h2 className="success-title">Request received</h2>
        <p className="success-copy">
          Thanks, {submittedLead.name}. Your website audit request has been sent straight to our
          team—we&apos;ll follow up at <strong>{submittedLead.email}</strong>.
        </p>
        <div className="success-meta">
          <span>
            <strong>Business:</strong> {submittedLead.businessName}
          </span>
          <span>
            <strong>Website:</strong> {submittedLead.websiteUrl}
          </span>
        </div>
        <button
          type="button"
          className="secondary-button"
          onClick={() => {
            setStatus('idle');
            setSubmittedLead(null);
          }}
        >
          Send another request
        </button>
      </div>
    );
  }

  const isSubmitting = status === 'submitting';

  return (
    <form className="lead-form" onSubmit={handleSubmit} noValidate={false}>
      <div className="field-group">
        <label className="field-label" htmlFor="lead-name">
          Your full name
        </label>
        <input
          id="lead-name"
          name="name"
          type="text"
          className="field-input"
          placeholder="John Smith"
          autoComplete="name"
          required
          minLength={2}
          maxLength={120}
          value={formData.name}
          onChange={handleChange}
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.name)}
        />
        {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="lead-email">
          Email
        </label>
        <input
          id="lead-email"
          name="email"
          type="email"
          className="field-input"
          placeholder="name@yourcompany.com"
          autoComplete="email"
          required
          maxLength={254}
          value={formData.email}
          onChange={handleChange}
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.email)}
        />
        {fieldErrors.email && <p className="field-error">{fieldErrors.email}</p>}
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="lead-business">
          Business name
        </label>
        <input
          id="lead-business"
          name="businessName"
          type="text"
          className="field-input"
          placeholder="Acme Studio"
          autoComplete="organization"
          required
          minLength={2}
          maxLength={160}
          value={formData.businessName}
          onChange={handleChange}
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.businessName)}
        />
        {fieldErrors.businessName && <p className="field-error">{fieldErrors.businessName}</p>}
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="lead-website">
          Website URL
        </label>
        <input
          id="lead-website"
          name="websiteUrl"
          type="url"
          className="field-input"
          placeholder="https://yourcompany.com"
          autoComplete="url"
          required
          value={formData.websiteUrl}
          onChange={handleChange}
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.websiteUrl)}
        />
        {fieldErrors.websiteUrl && <p className="field-error">{fieldErrors.websiteUrl}</p>}
      </div>

      {status === 'error' && serverError && (
        <div className="status-banner status-banner--error" role="alert">
          {serverError}
        </div>
      )}

      <button type="submit" className="cta-button" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <span className="spinner" aria-hidden="true" />
            <span>Sending request…</span>
          </>
        ) : (
          <span>Get Free Audit</span>
        )}
      </button>

      {isSubmitting && isSlowRequest && (
        <p className="cold-start-note" role="status" aria-live="polite">
          Waking up the server—Render free-tier cold starts can take a few seconds…
        </p>
      )}
    </form>
  );
}
