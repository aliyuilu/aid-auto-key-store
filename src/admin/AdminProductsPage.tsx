import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import {
  adminBulkDeleteProducts,
  adminBulkUpdateProducts,
  adminDeleteProduct,
  adminFetchAllCategories,
  adminFetchAllProducts,
} from '../lib/api';
import {
  formatDateShort,
  formatMoney,
  getPrimaryImage,
  getStockLabel,
  isProductAvailable,
  safeErrorMessage,
} from '../lib/utils';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { ConfirmModal } from '../components/ConfirmModal';
import { FallbackImage } from '../components/FallbackImage';
import type { Category, Product } from '../types/db';

export function AdminProductsPage() {
  const { refresh: refreshStore } = useStore();
  const { notify } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'in' | 'out'>('all');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, c] = await Promise.all([adminFetchAllProducts(), adminFetchAllCategories()]);
      setProducts(p);
      setCategories(c);
    } catch (err) {
      setError(safeErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const catName = useCallback(
    (id: string) => categories.find((c) => c.id === id)?.name || id,
    [categories]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'all' && p.category_id !== catFilter) return false;
      if (statusFilter === 'published' && !p.is_published) return false;
      if (statusFilter === 'draft' && p.is_published) return false;
      if (stockFilter === 'in' && !isProductAvailable(p)) return false;
      if (stockFilter === 'out' && isProductAvailable(p)) return false;
      if (!q) return true;
      return `${p.name} ${p.sku} ${p.brand} ${p.product_type} ${catName(p.category_id)}`.toLowerCase().includes(q);
    });
  }, [products, search, catFilter, statusFilter, stockFilter, catName]);

  const allVisibleSelected = filtered.length > 0 && filtered.every((p) => selectedIds.includes(p.id));

  const toggleAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !filtered.some((p) => p.id === id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...filtered.map((p) => p.id)])));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleDeleteConfirmed = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await adminDeleteProduct(deleteTarget.id);
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      await refreshStore();
      notify(`Deleted "${deleteTarget.name}".`, 'success');
      setDeleteTarget(null);
    } catch (err) {
      notify(safeErrorMessage(err, 'Failed to delete product.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const runBulkPatch = async (patch: Parameters<typeof adminBulkUpdateProducts>[1], label: string) => {
    if (!selectedIds.length) return;
    setBusy(true);
    try {
      await adminBulkUpdateProducts(selectedIds, patch);
      await loadData();
      await refreshStore();
      setSelectedIds([]);
      notify(`Updated ${selectedIds.length} product(s): ${label}.`, 'success');
    } catch (err) {
      notify(safeErrorMessage(err, 'Bulk update failed.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleBulkDeleteConfirmed = async () => {
    if (!selectedIds.length) return;
    setBusy(true);
    try {
      const toRemove = products.filter((p) => selectedIds.includes(p.id));
      await adminBulkDeleteProducts(selectedIds);
      setSelectedIds([]);
      setBulkDeleteOpen(false);
      await loadData();
      await refreshStore();
      notify(`Deleted ${toRemove.length} product(s).`, 'success');
    } catch (err) {
      notify(safeErrorMessage(err, 'Bulk delete failed.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="view">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Catalogue</span>
          <h1 style={{ marginTop: 4 }}>Products</h1>
          <p>Add, edit, publish, unpublish, and manage inventory without touching code.</p>
        </div>
        <Link to="/admin/products/new" className="btn btn-sm">
          <Plus size={15} /> Add Product
        </Link>
      </div>

      {error && <div className="error-note" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="admin-panel">
        <div className="admin-toolbar">
          <input
            type="search"
            className="field search-field"
            placeholder="Search name, SKU, brand, category…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search admin products"
          />
          <select className="field" value={catFilter} onChange={(e) => setCatFilter(e.target.value)} aria-label="Filter by category">
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            className="field"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
            aria-label="Filter by publication status"
          >
            <option value="all">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Unpublished / Draft</option>
          </select>
          <select
            className="field"
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as 'all' | 'in' | 'out')}
            aria-label="Filter by stock status"
          >
            <option value="all">All Stock</option>
            <option value="in">In Stock</option>
            <option value="out">Out of Stock</option>
          </select>
        </div>

        {selectedIds.length > 0 && (
          <div className="bulk-bar">
            <span><strong>{selectedIds.length}</strong> selected</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <button type="button" className="btn btn-sm btn-outline-light" disabled={busy} onClick={() => void runBulkPatch({ is_published: true }, 'Published')}>Publish</button>
              <button type="button" className="btn btn-sm btn-outline-light" disabled={busy} onClick={() => void runBulkPatch({ is_published: false }, 'Unpublished')}>Unpublish</button>
              <button type="button" className="btn btn-sm btn-outline-light" disabled={busy} onClick={() => void runBulkPatch({ is_featured: true }, 'Featured')}>Feature</button>
              <button type="button" className="btn btn-sm btn-outline-light" disabled={busy} onClick={() => void runBulkPatch({ in_stock: false }, 'Out of stock')}>Mark Out</button>
              <button type="button" className="btn btn-sm btn-outline-light" disabled={busy} onClick={() => void runBulkPatch({ in_stock: true }, 'In stock')}>Mark In Stock</button>
              <button type="button" className="btn btn-sm btn-danger" disabled={busy} onClick={() => setBulkDeleteOpen(true)}>Delete Selected</button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="loading-block"><div className="spinner" />Loading products…</div>
        ) : filtered.length === 0 ? (
          <div className="admin-panel-body" style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: '48px 20px' }}>
            No products match your filters.
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleAllVisible}
                      aria-label="Select all visible products"
                    />
                  </th>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const img = getPrimaryImage(p.images, p.name);
                  const stock = getStockLabel(p);
                  return (
                    <tr key={p.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(p.id)}
                          onChange={() => toggleOne(p.id)}
                          aria-label={`Select ${p.name}`}
                        />
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div className="tbl-thumb">
                            <FallbackImage src={img.url} alt={img.alt || p.name} fallbackLabel={p.name} />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <strong style={{ display: 'block', lineHeight: 1.3 }}>{p.name}</strong>
                            {p.is_featured && <span className="pill pill-blue" style={{ marginTop: 4 }}>Featured</span>}
                          </div>
                        </div>
                      </td>
                      <td><code>{p.sku}</code></td>
                      <td>{catName(p.category_id)}</td>
                      <td>
                        <strong>{formatMoney(p.price)}</strong>
                        {p.previous_price !== null && p.previous_price > p.price && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', textDecoration: 'line-through' }}>
                            {formatMoney(p.previous_price)}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`pill ${stock.tone === 'in' ? 'pill-green' : stock.tone === 'low' ? 'pill-amber' : 'pill-red'}`}>
                          {stock.text}
                        </span>
                      </td>
                      <td>
                        <span className={`pill ${p.is_published ? 'pill-green' : 'pill-gray'}`}>
                          {p.is_published ? 'Published' : 'Hidden'}
                        </span>
                      </td>
                      <td>{formatDateShort(p.updated_at)}</td>
                      <td>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                          <Link
                            to={`/admin/products/${encodeURIComponent(p.id)}`}
                            className="icon-btn"
                            title="Edit product"
                            aria-label={`Edit ${p.name}`}
                          >
                            <Pencil size={14} />
                          </Link>
                          <button
                            type="button"
                            className="icon-btn danger"
                            title="Delete product"
                            aria-label={`Delete ${p.name}`}
                            onClick={() => setDeleteTarget(p)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete product permanently?"
        description={`"${deleteTarget?.name || ''}" will be permanently removed from your catalogue.`}
        confirmLabel="Delete Product"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDeleteConfirmed()}
      />

      <ConfirmModal
        open={bulkDeleteOpen}
        title={`Delete ${selectedIds.length} products?`}
        description="Selected products will be permanently removed. This cannot be undone."
        confirmLabel="Delete Selected"
        busy={busy}
        onCancel={() => setBulkDeleteOpen(false)}
        onConfirm={() => void handleBulkDeleteConfirmed()}
      />
    </div>
  );
}
