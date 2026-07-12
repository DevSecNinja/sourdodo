export default function Settings() {
  function download(format: 'json' | 'csv') {
    // A plain anchor navigation triggers the file download with the right
    // Content-Disposition from the export endpoint.
    window.location.href = `/api/export?format=${format}`;
  }

  return (
    <>
      <header className="app-header">
        <h1>Backup &amp; export</h1>
      </header>

      <div className="card">
        <h3>Export your data</h3>
        <p className="muted">
          Your data is shared between both partners and stored in Cloudflare D1. Export a full copy
          any time — no lock-in.
        </p>
        <div className="stack" style={{ marginTop: 'var(--space-3)' }}>
          <button className="btn-block" onClick={() => download('json')}>
            Download JSON
          </button>
          <button className="btn-secondary btn-block" onClick={() => download('csv')}>
            Download CSV (zip)
          </button>
        </div>
      </div>

      <div className="card">
        <h3>SQLite backstop</h3>
        <p className="muted">
          For a full database snapshot, run{' '}
          <code>wrangler d1 export sourdodo --remote --output backup.sql</code> from the project.
        </p>
      </div>

      <div className="card">
        <h3>Privacy</h3>
        <p className="muted">
          Access is gated by Cloudflare Access (Zero Trust): only the two partners&apos; sign-ins are
          allowed. There are no accounts or passwords stored in the app.
        </p>
      </div>
    </>
  );
}
