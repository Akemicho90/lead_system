import LeadForm from './components/LeadForm.jsx';

const BACK_URL = (import.meta.env.VITE_BACK_URL || '').trim();

export default function App() {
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
            <h1 id="request-heading" className="form-title">
              Send a request
            </h1>
            <p className="form-subtitle">
              Let us audit and build your business website
            </p>
            <LeadForm />
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <p className="footer-text">
          Free Website Audit &middot;
        </p>
      </footer>
    </div>
  );
}
