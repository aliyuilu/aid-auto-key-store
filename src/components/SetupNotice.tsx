import { AlertTriangle, RefreshCw } from 'lucide-react';

export function SetupNotice({
  mode,
  message,
  onRetry,
}: {
  mode: 'unconfigured' | 'error';
  message?: string | null;
  onRetry?: () => void;
}) {
  const unconfigured = mode === 'unconfigured';
  return (
    <section className="band band-white">
      <div className="container">
        <div className="box" style={{ maxWidth: 680, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: unconfigured ? 'var(--cobalt)' : 'var(--danger)', marginBottom: 12 }}>
            <AlertTriangle size={20} />
            <span className="eyebrow" style={{ color: 'inherit' }}>
              {unconfigured ? 'Store Setup Required' : 'Connection Error'}
            </span>
          </div>
          <h1 style={{ fontSize: '1.6rem', marginBottom: 10 }}>
            {unconfigured ? 'Configure the Sheets API' : 'Unable to load store data'}
          </h1>
          <p style={{ color: 'var(--ink-muted)', fontSize: '0.94rem', marginBottom: 16 }}>
            {unconfigured
              ? 'Set VITE_SHEETS_API_URL in your .env file, then restart Vite.'
              : message || 'Please verify the Sheets API URL and try again.'}
          </p>
          {onRetry && (
            <button type="button" className="btn btn-sm" onClick={onRetry}>
              <RefreshCw size={14} /> Retry Connection
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
