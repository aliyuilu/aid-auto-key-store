import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderPlus, PackagePlus, Settings } from 'lucide-react';
import { adminFetchAllCategories, adminFetchAllProducts, adminFetchEnquiries } from '../lib/api';
import { formatDateShort, formatMoney, isProductAvailable, safeErrorMessage } from '../lib/utils';
import type { Category, Enquiry, Product } from '../types/db';

const STATUS_BADGE: Record<Enquiry['status'], string> = {
  pending_whatsapp: 'pill-amber',
  confirmed: 'pill-blue',
  dispatched: 'pill-blue',
  completed: 'pill-green',
  cancelled: 'pill-red',
};

export function AdminOverviewPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([adminFetchAllProducts(), adminFetchAllCategories(), adminFetchEnquiries()])
      .then(([p, c, e]) => {
        if (!active) return;
        setProducts(p);
        setCategories(c);
        setEnquiries(e);
      })
      .catch((err) => {
        if (active) setError(safeErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeProducts = products.filter((p) => p.is_published).length;
  const outOfStockProducts = products.filter((p) => !isProductAvailable(p)).length;
  const recentEnquiries = enquiries.slice(0, 8);

  if (loading) {
    return <div className="loading-block"><div className="spinner" />Loading dashboard metrics…</div>;
  }

  return (
    <div className="view">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Overview</span>
          <h1 style={{ marginTop: 4 }}>Store Dashboard</h1>
          <p>Live inventory counts and recorded WhatsApp enquiries from the connected catalogue API.</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Link to="/admin/products/new" className="btn btn-sm">
            <PackagePlus size={15} /> Add Product
          </Link>
          <Link to="/admin/categories" className="btn btn-outline btn-sm">
            <FolderPlus size={15} /> Manage Categories
          </Link>
        </div>
      </div>

      {error && <div className="error-note" style={{ marginBottom: 20 }}>{error}</div>}

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Total Products</div>
          <div className="stat-value">{products.length}</div>
          <div className="stat-sub">Published + drafts</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Products</div>
          <div className="stat-value">{activeProducts}</div>
          <div className="stat-sub">Visible on storefront</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Out of Stock</div>
          <div className="stat-value" style={{ color: outOfStockProducts > 0 ? 'var(--danger)' : undefined }}>
            {outOfStockProducts}
          </div>
          <div className="stat-sub">Needs restock or update</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Categories</div>
          <div className="stat-value">{categories.length}</div>
          <div className="stat-sub">{categories.filter((c) => c.is_visible).length} visible publicly</div>
        </div>
      </div>

      <div className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <h2 style={{ fontSize: '1.08rem' }}>Recent Orders &amp; Enquiries</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', marginTop: 2 }}>
              WhatsApp checkout orders and compatibility checks logged through your website.
            </p>
          </div>
          <Link to="/admin/enquiries" className="text-link">View All &rarr;</Link>
        </div>

        {recentEnquiries.length === 0 ? (
          <div className="admin-panel-body" style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: '40px 20px' }}>
            No orders or enquiries recorded yet. Real submissions from checkout, contact, and compatibility forms will appear here automatically.
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ref</th>
                  <th>Type</th>
                  <th>Customer / Vehicle</th>
                  <th>Items Total</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recentEnquiries.map((e) => (
                  <tr key={e.id}>
                    <td><strong>{e.ref_code}</strong></td>
                    <td style={{ textTransform: 'capitalize' }}>{e.enquiry_type}</td>
                    <td>
                      {e.customer_name || e.vehicle_info || '—'}
                      {e.customer_phone && (
                        <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{e.customer_phone}</div>
                      )}
                    </td>
                    <td>{e.enquiry_type === 'order' ? formatMoney(e.subtotal) : '—'}</td>
                    <td>
                      <span className={`pill ${STATUS_BADGE[e.status]}`}>
                        {e.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td>{formatDateShort(e.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="admin-panel">
        <div className="admin-panel-head">
          <h2 style={{ fontSize: '1.08rem' }}>Quick Actions</h2>
        </div>
        <div className="admin-panel-body" style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Link to="/admin/products/new" className="btn btn-sm"><PackagePlus size={15} /> Add New Product</Link>
          <Link to="/admin/products" className="btn btn-outline btn-sm">Manage Inventory</Link>
          <Link to="/admin/categories" className="btn btn-outline btn-sm">Add / Edit Categories</Link>
          <Link to="/admin/settings" className="btn btn-outline btn-sm"><Settings size={14} /> WhatsApp &amp; Store Settings</Link>
        </div>
      </div>
    </div>
  );
}
