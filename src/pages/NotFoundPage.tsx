import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="band band-white">
      <div className="container">
        <div className="box" style={{ maxWidth: 520, margin: '0 auto', textAlign: 'center' }}>
          <span className="eyebrow">404</span>
          <h1 style={{ fontSize: '1.8rem', margin: '8px 0 10px' }}>Page not found</h1>
          <p style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>
            The page you requested does not exist or may have moved.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
            <Link to="/" className="btn btn-sm">Go Home</Link>
            <Link to="/shop" className="btn btn-outline btn-sm">Browse Shop</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
