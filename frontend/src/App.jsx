import { useEffect, useState } from 'react';
import LeadForm from './components/LeadForm.jsx';
import WebsiteAssessment from './components/WebsiteAssessment.jsx';

const BACK_URL = (import.meta.env.VITE_BACK_URL || '').trim();

function getRoutePath() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  return path === '/check' ? '/check' : '/';
}

export default function App() {
  const [route, setRoute] = useState(getRoutePath);

  useEffect(() => {
    function onPopState() {
      setRoute(getRoutePath());
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.title =
      route === '/check'
        ? 'Website Reality Check — Free Diagnostic'
        : 'Send a Request — Free Website Audit';
  }, [route]);

  function navigate(nextRoute) {
    const target = nextRoute === '/check' ? '/check' : '/';
    if (target !== route) {
      window.history.pushState({}, '', target);
      setRoute(target);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  function handleBack() {
    if (route === '/check') {
      navigate('/');
      return;
    }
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
            {route === '/check' ? (
              <WebsiteAssessment onNavigateHome={() => navigate('/')} />
            ) : (
              <>
                <h1 id="request-heading" className="form-title">
                  Send a request
                </h1>
                <p className="form-subtitle">
                  Let us audit and build your business website
                </p>
                <LeadForm />
                <button
                  type="button"
                  className="text-link-button"
                  onClick={() => navigate('/check')}
                >
                  Not sure where to start? Take the Website Reality Check &rarr;
                </button>
              </>
            )}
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
