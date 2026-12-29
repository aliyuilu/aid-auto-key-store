import { useCallback, useEffect, useState } from 'react';
import { adminFetchEnquiries, adminUpdateEnquiryStatus } from '../lib/api';
import { formatDateShort, formatMoney, safeErrorMessage } from '../lib/utils';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import type { Enquiry, EnquiryStatus } from '../types/db';

const ALL_STATUSES: EnquiryStatus[] = [
  'pending_whatsapp',
  'confirmed',
  'dispatched',
  'completed',
  'cancelled',
];

export function AdminEnquiriesPage() {
  const { refresh: refreshStore } = useStore();
  const { notify } = useToast();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<'all' | 'order' | 'compatibility' | 'contact'>('all');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const list = await adminFetchEnquiries();
      setEnquiries(list);
    } catch (err) {
      setError(safeErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = enquiries.filter((e) => typeFilter === 'all' || e.enquiry_type === typeFilter);

  const updateStatus = async (id: string, status: EnquiryStatus) => {
    try {
      await adminUpdateEnquiryStatus(id, status);
      setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
      // Refresh storefront so completed orders can power real Best-Selling section
      if (status === 'completed' || status === 'cancelled') {
        await refreshStore();
      }
      notify(`Updated status to ${status.replace('_', ' ')}.`, 'success');
    } catch (err) {
      notify(safeErrorMessage(err, 'Could not update status.'), 'error');
    }
  };

  return (
    <div className="view">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Orders &amp; Leads</span>
          <h1 style={{ marginTop: 4 }}>Enquiries &amp; WhatsApp Orders</h1>
          <p>Mark orders as <strong>completed</strong> after delivery &amp; payment to populate genuine best-selling data on the homepage.</p>
        </div>
      </div>

      {error && <div className="error-note" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="admin-panel">
        <div className="admin-toolbar">
          <select
            className="field"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | 'order' | 'compatibility' | 'contact')}
          >
            <option value="all">All Types ({enquiries.length})</option>
            <option value="order">Orders</option>
            <option value="compatibility">Compatibility Checks</option>
            <option value="contact">Contact Enquiries</option>
          </select>
        </div>

        {loading ? (
          <div className="loading-block"><div className="spinner" />Loading enquiries…</div>
        ) : filtered.length === 0 ? (
          <div className="admin-panel-body" style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: '48px 20px' }}>
            No recorded enquiries match this filter.
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ref / Date</th>
                  <th>Type</th>
                  <th>Customer / Location</th>
                  <th>Details / Items</th>
                  <th>Subtotal</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <strong>{e.ref_code}</strong>
                      <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>{formatDateShort(e.created_at)}</div>
                    </td>
                    <td style={{ textTransform: 'capitalize' }}>{e.enquiry_type}</td>
                    <td>
                      <strong>{e.customer_name || '—'}</strong>
                      {e.customer_phone && <div style={{ fontSize: '0.76rem' }}>{e.customer_phone}</div>}
                      {(e.city || e.state_region || e.country) && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                          {[e.address, e.city, e.state_region, e.country].filter(Boolean).join(', ')}
                        </div>
                      )}
                    </td>
                    <td style={{ maxWidth: 320 }}>
                      {e.vehicle_info && (
                        <div style={{ fontSize: '0.8rem', marginBottom: 4 }}>
                          <strong>Vehicle:</strong> {e.vehicle_info}
                        </div>
                      )}
                      {e.items.length > 0 && (
                        <ul style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                          {e.items.map((item, idx) => (
                            <li key={idx}>
                              {item.qty}× {item.name} ({formatMoney(item.unit_price)})
                            </li>
                          ))}
                        </ul>
                      )}
                      {e.notes && <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{e.notes}</div>}
                    </td>
                    <td>{e.enquiry_type === 'order' ? <strong>{formatMoney(e.subtotal)}</strong> : '—'}</td>
                    <td>
                      <select
                        className="field"
                        style={{ minHeight: 34, padding: '4px 8px', fontSize: '0.78rem', minWidth: 140 }}
                        value={e.status}
                        onChange={(ev) => void updateStatus(e.id, ev.target.value as EnquiryStatus)}
                        aria-label={`Update status for ${e.ref_code}`}
                      >
                        {ALL_STATUSES.map((s) => (
                          <option key={s} value={s}>{s.replace('_', ' ')}</option>
                        ))}
                      </select>
                    </td>
                    <td>{formatDateShort(e.updated_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
