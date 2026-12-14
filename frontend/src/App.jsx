import { useState } from 'react';
import WebsiteAssessment from './components/WebsiteAssessment.jsx';

const BACK_URL = (import.meta.env.VITE_BACK_URL || '').trim();
const CONTACT_EMAIL = (import.meta.env.VITE_CONTACT_EMAIL || 'ichoakem2@gmail.com').trim();

export default function App() {
  const [showPrivacy, setShowPrivacy] = useState(false);

  function handleBack() {
    if (BACK_URL) {
      window.location.assign(BACK_URL);
      return;
    }
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    if (document.referrer) {
      window.location.assign(document.referrer);
    }
  }

  return (
    <div className="stage">
      <div className="ambient-orb" aria-hidden="true" />

      <button
        type="button"
        className="back-button"
        aria-label="Go back"
        title="Back"
        onClick={handleBack}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M15 18l-6-6 6-6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <main className="stage-main">
        <section className="lead-shell" aria-labelledby="request-heading">
          <div className="glass-sweep" aria-hidden="true" />
          <div className="form-panel">
            <WebsiteAssessment />
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <p className="footer-brand">Abdul Tech Guy</p>
        <p className="footer-links">
          <button
            type="button"
            className="footer-link-btn"
            onClick={() => setShowPrivacy(true)}
          >
            Privacy Policy
          </button>
          <span aria-hidden="true"> &middot; </span>
          <a
            className="footer-link"
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Website Reality Check — Enquiry')}`}
          >
            Contact
          </a>
        </p>
      </footer>

      {showPrivacy && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacy-title"
          onClick={() => setShowPrivacy(false)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 id="privacy-title" className="modal-title">
              Privacy Policy
            </h2>
            <p className="modal-copy">
              Your details (website URL, assessment answers, first name, and email address) are
              used solely by Abdul Tech Guy to prepare your personal website review and follow up
              with your findings. No lead data is sold or stored in an on-server database.
            </p>
            <button
              type="button"
              className="cta-button"
              onClick={() => setShowPrivacy(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
