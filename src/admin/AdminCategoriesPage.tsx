import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import {
  adminDeleteCategory,
  adminFetchAllCategories,
  adminFetchAllProducts,
  adminUpsertCategory,
} from '../lib/api';
import { safeErrorMessage, slugifyId } from '../lib/utils';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { ConfirmModal } from '../components/ConfirmModal';
import { FallbackImage } from '../components/FallbackImage';
import type { Category } from '../types/db';

export function AdminCategoriesPage() {
  const { refresh: refreshStore } = useStore();
  const { notify } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [catId, setCatId] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageStoragePath, setImageStoragePath] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [sortOrder, setSortOrder] = useState('0');
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cats, prods] = await Promise.all([adminFetchAllCategories(), adminFetchAllProducts()]);
      setCategories(cats);
      const map: Record<string, number> = {};
      prods.forEach((p) => {
        map[p.category_id] = (map[p.category_id] || 0) + 1;
      });
      setCounts(map);
    } catch (err) {
      setError(safeErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const resetForm = () => {
    setEditingId(null);
    setCatId('');
    setName('');
    setDescription('');
    setImageUrl('');
    setImageStoragePath(null);
    setIsVisible(true);
    setSortOrder(String(categories.length + 1));
    setError(null);
  };

  const startEdit = (cat: Category) => {
    setEditingId(cat.id);
    setCatId(cat.id);
    setName(cat.name);
    setDescription(cat.description);
    setImageUrl(cat.image_url);
    setImageStoragePath(cat.image_storage_path);
    setIsVisible(cat.is_visible);
    setSortOrder(String(cat.sort_order));
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const resolvedId = editingId || slugifyId(catId || name);
    if (!resolvedId || !name.trim()) {
      setError('Category name and ID/slug are required.');
      return;
    }

    setBusy(true);
    try {
      await adminUpsertCategory(
        {
          id: resolvedId,
          name: name.trim(),
          description: description.trim(),
          image_url: imageUrl.trim(),
          image_storage_path: imageStoragePath,
          is_visible: isVisible,
          sort_order: Number(sortOrder) || 0,
        },
        !editingId
      );
      await loadData();
      await refreshStore();
      notify(editingId ? 'Category updated.' : 'Category created.', 'success');
      resetForm();
    } catch (err) {
      setError(safeErrorMessage(err, 'Could not save category.'));
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await adminDeleteCategory(deleteTarget.id);
      setDeleteTarget(null);
      await loadData();
      await refreshStore();
      notify(`Deleted category "${deleteTarget.name}".`, 'success');
      if (editingId === deleteTarget.id) resetForm();
    } catch (err) {
      notify(safeErrorMessage(err, 'Category cannot be deleted while products reference it.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="view">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Catalogue</span>
          <h1 style={{ marginTop: 4 }}>Categories</h1>
          <p>Create, edit, reorder, hide, or remove unused product categories.</p>
        </div>
        {editingId && (
          <button type="button" className="btn btn-outline btn-sm" onClick={resetForm}>
            <Plus size={14} /> New Category
          </button>
        )}
      </div>

      {error && <div className="error-note" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="editor-grid">
        <div className="admin-panel">
          <div className="admin-panel-head"><h2 style={{ fontSize: '1.02rem' }}>All Categories</h2></div>
          {loading ? (
            <div className="loading-block"><div className="spinner" />Loading categories…</div>
          ) : (
            <div className="table-scroll">
              <table className="data-table" style={{ minWidth: 560 }}>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Products</th>
                    <th>Order</th>
                    <th>Visibility</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => {
                    const count = counts[cat.id] || 0;
                    return (
                      <tr key={cat.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div className="tbl-thumb">
                              <FallbackImage src={cat.image_url} alt={cat.name} fallbackLabel={cat.name} />
                            </div>
                            <div>
                              <strong>{cat.name}</strong>
                              <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>{cat.description}</div>
                            </div>
                          </div>
                        </td>
                        <td>{count}</td>
                        <td>{cat.sort_order}</td>
                        <td>
                          <span className={`pill ${cat.is_visible ? 'pill-green' : 'pill-gray'}`}>
                            {cat.is_visible ? 'Visible' : 'Hidden'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                            <button type="button" className="icon-btn" onClick={() => startEdit(cat)} aria-label={`Edit ${cat.name}`}>
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn danger"
                              disabled={count > 0}
                              title={count > 0 ? 'Reassign or delete products in this category first' : 'Delete category'}
                              onClick={() => setDeleteTarget(cat)}
                              aria-label={`Delete ${cat.name}`}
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

        <form className="admin-panel" onSubmit={handleSubmit}>
          <div className="admin-panel-head">
            <h2 style={{ fontSize: '1.02rem' }}>{editingId ? `Edit: ${editingId}` : 'Add Category'}</h2>
          </div>
          <div className="admin-panel-body">
            <div className="fg">
              <label htmlFor="cat-name">Name *</label>
              <input
                id="cat-name"
                className="field"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!editingId && !catId) setCatId(slugifyId(e.target.value));
                }}
              />
            </div>
            <div className="fg">
              <label htmlFor="cat-id">Category ID / Slug *</label>
              <input
                id="cat-id"
                className="field"
                required
                disabled={Boolean(editingId)}
                value={catId}
                onChange={(e) => setCatId(slugifyId(e.target.value))}
                placeholder="e.g. programmers"
              />
            </div>
            <div className="fg">
              <label htmlFor="cat-desc">Short Description</label>
              <input id="cat-desc" className="field" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="fg">
              <label htmlFor="cat-sort">Sort Order</label>
              <input id="cat-sort" type="number" className="field" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
            </div>
            <div className="fg">
              <label htmlFor="cat-img">Category Image URL / Path</label>
              <input id="cat-img" className="field" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="/images/cat-smart.jpg" />
              {imageUrl && (
                <div style={{ marginTop: 10, width: 88, height: 88, border: '1px solid var(--line)', overflow: 'hidden' }}>
                  <FallbackImage src={imageUrl} alt={name || 'Category preview'} fallbackLabel="PREVIEW" />
                </div>
              )}
            </div>
            <div className="toggle-row">
              <strong style={{ fontSize: '0.88rem' }}>Visible on storefront</strong>
              <input type="checkbox" checked={isVisible} onChange={(e) => setIsVisible(e.target.checked)} />
            </div>
            <button type="submit" className="btn btn-full" disabled={busy} style={{ marginTop: 14 }}>
              {busy ? 'Saving…' : editingId ? 'Save Category' : 'Create Category'}
            </button>
          </div>
        </form>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete category?"
        description={`"${deleteTarget?.name || ''}" will be permanently removed.`}
        confirmLabel="Delete Category"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
