import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SetupNotice } from '../components/SetupNotice';
import { applySeo } from '../lib/seo';
import { isSheetsConfigured } from '../lib/sheetsApi.js';

export function AdminLoginPage() {
  const { authenticated, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/admin';
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    applySeo({
      title: 'Admin Sign In | A.I.D AUTO KEY STORE',
      description: 'Protected administrator sign in.',
      robots: 'noindex, nofollow',
    });
  }, []);

  useEffect(() => {
    if (authenticated) navigate(from, { replace: true });
  }, [authenticated, from, navigate]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const result = await signIn(passcode);
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    navigate(from, { replace: true });
  };

  if (!isSheetsConfigured) return <SetupNotice mode="unconfigured" />;

  return (
    <div className="admin-auth-page">
      <div className="admin-auth-card">
        <div style={{ marginBottom: 24 }}>
          <span className="eyebrow">A.I.D Admin Console</span>
          <h1 style={{ fontSize: '1.7rem', marginTop: 8 }}>Admin access</h1>
          <p style={{ color: 'var(--ink-muted)', fontSize: '0.88rem', marginTop: 6 }}>
            Enter your administrator passcode to manage the store.
          </p>
        </div>

        {error && <div className="error-note" style={{ marginBottom: 16 }} role="alert">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="fg">
            <label htmlFor="admin-passcode">Admin passcode</label>
            <input
              id="admin-passcode"
              type="password"
              autoComplete="current-password"
              className="field"
              required
              value={passcode}
              onChange={(event) => setPasscode(event.target.value)}
              disabled={busy}
            />
          </div>
          <button type="submit" className="btn btn-full" disabled={busy} style={{ marginTop: 8 }}>
            <Lock size={15} /> {busy ? 'Checking…' : 'Open Admin Dashboard'}
          </button>
        </form>

        <div style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--line)', textAlign: 'center' }}>
          <Link to="/" className="text-link">&larr; Back to Storefront</Link>
        </div>
      </div>
    </div>
  );
}
