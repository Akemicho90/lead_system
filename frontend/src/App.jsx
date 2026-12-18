import WebsiteAssessment from './components/WebsiteAssessment.jsx';

export default function App() {
  return (
    <div className="stage">
      <div className="stage-backdrop" aria-hidden="true">
        <div className="ambient-orb" />
      </div>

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
      </footer>
    </div>
  );
}
