import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Plus, Save, Star, Trash2 } from 'lucide-react';
import {
  adminCreateProduct,
  adminDeleteProduct,
  adminFetchAllCategories,
  adminFetchProductById,
  adminUpdateProduct,
} from '../lib/api';
import { getDiscountPercent, safeErrorMessage, slugifyId } from '../lib/utils';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { ConfirmModal } from '../components/ConfirmModal';
import { FallbackImage } from '../components/FallbackImage';
import type { Category, ProductImage, ProductSpec } from '../types/db';

export function AdminProductEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id;
  const navigate = useNavigate();
  const { refresh: refreshStore } = useStore();
  const { notify } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Core fields
  const [productId, setProductId] = useState('');
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brand, setBrand] = useState('');
  const [productType, setProductType] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [previousPrice, setPreviousPrice] = useState('');
  const [tag, setTag] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [compatibilityInfo, setCompatibilityInfo] = useState(
    'Compatibility depends on exact vehicle make, model, year, frequency, and immobilizer system. Confirm on WhatsApp before ordering.'
  );
  const [stockQuantity, setStockQuantity] = useState('');
  const [inStock, setInStock] = useState(true);
  const [isPublished, setIsPublished] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');

  // Lists
  const [images, setImages] = useState<ProductImage[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [features, setFeatures] = useState<string[]>(['']);
  const [specs, setSpecs] = useState<ProductSpec[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const cats = await adminFetchAllCategories();
        if (!active) return;
        setCategories(cats);

        if (isNew) {
          if (cats.length > 0) setCategoryId(cats[0].id);
        } else if (id) {
          const existing = await adminFetchProductById(id);
          if (!active) return;
          if (!existing) {
            setError('Product not found.');
            return;
          }
          setProductId(existing.id);
          setSku(existing.sku);
          setName(existing.name);
          setCategoryId(existing.category_id);
          setBrand(existing.brand);
          setProductType(existing.product_type);
          setDescription(existing.description);
          setPrice(String(existing.price));
          setPreviousPrice(existing.previous_price !== null ? String(existing.previous_price) : '');
          setTag(existing.tag);
          setTagsInput((existing.tags || []).join(', '));
          setCompatibilityInfo(existing.compatibility_info);
          setStockQuantity(existing.stock_quantity !== null ? String(existing.stock_quantity) : '');
          setInStock(existing.in_stock);
          setIsPublished(existing.is_published);
          setIsFeatured(existing.is_featured);
          setSeoTitle(existing.seo_title);
          setSeoDescription(existing.seo_description);
          setImages(existing.images || []);
          setFeatures(existing.features.length ? existing.features : ['']);
          setSpecs(existing.specifications || []);
        }
      } catch (err) {
        if (active) setError(safeErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [id, isNew]);

  const numericPrice = Number(price || 0);
  const numericPrev = previousPrice.trim() ? Number(previousPrice) : null;
  const discountPreview = getDiscountPercent(numericPrice, numericPrev);

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (!/^(\/|https?:\/\/)/i.test(trimmed)) {
      notify('Image URL must start with https://, http://, or /', 'error');
      return;
    }
    setImages((prev) => [
      ...prev,
      { url: trimmed, alt: name.trim() || 'Product image', is_primary: prev.length === 0 },
    ]);
    setImageUrlInput('');
  };

  const setPrimaryImage = (idx: number) => {
    setImages((prev) => prev.map((img, i) => ({ ...img, is_primary: i === idx })));
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    setImages((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const removeImage = (idx: number) => {
    setImages((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (next.length > 0 && !next.some((img) => img.is_primary)) {
        next[0] = { ...next[0], is_primary: true };
      }
      return next;
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const resolvedId = isNew ? slugifyId(productId || trimmedName) : productId;
    const trimmedSku = sku.trim();

    if (!trimmedName || !resolvedId || !trimmedSku || !categoryId) {
      setError('Product name, ID/slug, SKU, and category are required.');
      return;
    }
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      setError('Enter a valid non-negative product price.');
      return;
    }
    if (numericPrev !== null && (Number.isNaN(numericPrev) || numericPrev < 0)) {
      setError('Previous price must be a valid non-negative number or blank.');
      return;
    }

    const parsedStockQty = stockQuantity.trim() === '' ? null : Math.max(0, Math.floor(Number(stockQuantity)));
    if (parsedStockQty !== null && Number.isNaN(parsedStockQty)) {
      setError('Stock quantity must be a whole number or blank.');
      return;
    }

    const cleanImages = images.length
      ? images.map((img, i) => ({
          ...img,
          alt: img.alt.trim() || trimmedName,
          is_primary: images.some((x) => x.is_primary) ? img.is_primary : i === 0,
        }))
      : [];

    const payload = {
      id: resolvedId,
      sku: trimmedSku,
      category_id: categoryId,
      name: trimmedName,
      brand: brand.trim(),
      product_type: productType.trim(),
      description: description.trim(),
      price: numericPrice,
      previous_price: numericPrev,
      images: cleanImages,
      features: features.map((f) => f.trim()).filter(Boolean),
      specifications: specs
        .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
        .filter((s) => s.label && s.value),
      compatibility_info: compatibilityInfo.trim(),
      stock_quantity: parsedStockQty,
      in_stock: parsedStockQty === 0 ? false : inStock,
      is_published: isPublished,
      is_featured: isFeatured,
      tag: tag.trim(),
      tags: tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      seo_title: seoTitle.trim(),
      seo_description: seoDescription.trim(),
    };

    setSaving(true);
    try {
      if (isNew) {
        await adminCreateProduct(payload);
      } else {
        await adminUpdateProduct(resolvedId, payload);
      }
      await refreshStore();
      notify(isNew ? 'Product created and live!' : 'Product updated successfully.', 'success');
      navigate('/admin/products');
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to save product. Check SKU/ID uniqueness and permissions.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await adminDeleteProduct(id);
      await refreshStore();
      notify('Product permanently deleted.', 'success');
      navigate('/admin/products');
    } catch (err) {
      notify(safeErrorMessage(err, 'Delete failed.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="loading-block"><div className="spinner" />Loading product editor…</div>;
  }

  return (
    <div className="view">
      <div className="admin-page-head">
        <div>
          <Link to="/admin/products" className="text-link" style={{ marginBottom: 6 }}>
            &larr; Back to Products
          </Link>
          <h1>{isNew ? 'Add New Product' : `Edit Product: ${name || productId}`}</h1>
        </div>
        {!isNew && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link to={`/product/${encodeURIComponent(productId)}`} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
              View Live Page
            </Link>
            <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => setDeleteOpen(true)}>
              <Trash2 size={14} /> Delete
            </button>
          </div>
        )}
      </div>

      {error && <div className="error-note" style={{ marginBottom: 18 }}>{error}</div>}

      <form onSubmit={handleSave} className="editor-grid">
        {/* LEFT COLUMN */}
        <div>
          <div className="admin-panel">
            <div className="admin-panel-head"><h2 style={{ fontSize: '1.02rem' }}>Basic Details</h2></div>
            <div className="admin-panel-body">
              <div className="fg">
                <label htmlFor="pe-name">Product Name *</label>
                <input
                  id="pe-name"
                  className="field"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (isNew && !productId) {
                      setProductId(slugifyId(e.target.value));
                    }
                  }}
                />
              </div>

              <div className="g2">
                <div className="fg">
                  <label htmlFor="pe-id">Product ID / URL Slug *</label>
                  <input
                    id="pe-id"
                    className="field"
                    required
                    disabled={!isNew}
                    value={productId}
                    onChange={(e) => setProductId(slugifyId(e.target.value))}
                    placeholder="e.g. vvdi-key-tool-plus"
                  />
                  <span className="hint">{isNew ? 'Lowercase letters, numbers & hyphens. Used in /product/ID.' : 'ID is locked after creation to preserve links & cart items.'}</span>
                </div>
                <div className="fg">
                  <label htmlFor="pe-sku">SKU *</label>
                  <input id="pe-sku" className="field" required value={sku} onChange={(e) => setSku(e.target.value)} placeholder="e.g. AID-VV-003" />
                </div>
              </div>

              <div className="g2">
                <div className="fg">
                  <label htmlFor="pe-brand">Brand</label>
                  <input id="pe-brand" className="field" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="e.g. Xhorse, Universal" />
                </div>
                <div className="fg">
                  <label htmlFor="pe-type">Product Type</label>
                  <input id="pe-type" className="field" value={productType} onChange={(e) => setProductType(e.target.value)} placeholder="e.g. Smart Key, Super Chip" />
                </div>
              </div>

              <div className="fg">
                <label htmlFor="pe-desc">Description</label>
                <textarea id="pe-desc" className="field" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>

              <div className="fg">
                <label htmlFor="pe-compat">Compatibility Information</label>
                <textarea id="pe-compat" className="field" rows={3} value={compatibilityInfo} onChange={(e) => setCompatibilityInfo(e.target.value)} />
                <span className="hint">Never claim universal fit unless verified. Remind customers to confirm make, model, and year.</span>
              </div>
            </div>
          </div>

          {/* IMAGES */}
          <div className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h2 style={{ fontSize: '1.02rem' }}>Product Images</h2>
                <p style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>Use a full image URL or a path relative to the site, such as /images/smart-key.jpg.</p>
              </div>
            </div>
            <div className="admin-panel-body">
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <input
                  type="text"
                  className="field"
                  placeholder="Or paste existing path / URL (e.g. /images/smart-key.jpg)"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                />
                <button type="button" className="btn btn-outline btn-sm" onClick={handleAddImageUrl}>Add URL</button>
              </div>

              {images.length > 0 && (
                <div className="editor-images">
                  {images.map((img, idx) => (
                    <div key={`${img.url}-${idx}`} className={`editor-img-card ${img.is_primary ? 'primary' : ''}`}>
                      <div className="editor-img-preview">
                        <FallbackImage src={img.url} alt={img.alt} fallbackLabel="PREVIEW" />
                        {img.is_primary && (
                          <span className="badge" style={{ position: 'absolute', top: 6, left: 6, background: 'var(--cobalt)' }}>
                            Primary
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        className="field"
                        style={{ minHeight: 32, padding: '4px 8px', fontSize: '0.75rem', borderLeft: 0, borderRight: 0 }}
                        placeholder="Alt text"
                        value={img.alt}
                        onChange={(e) =>
                          setImages((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, alt: e.target.value } : item))
                          )
                        }
                      />
                      <div className="editor-img-actions">
                        <button
                          type="button"
                          className={`icon-btn ${img.is_primary ? 'active' : ''}`}
                          title="Set as primary image"
                          onClick={() => setPrimaryImage(idx)}
                        >
                          <Star size={13} />
                        </button>
                        <button type="button" className="icon-btn" title="Move left" disabled={idx === 0} onClick={() => moveImage(idx, -1)}>
                          <ArrowLeft size={13} />
                        </button>
                        <button type="button" className="icon-btn" title="Move right" disabled={idx === images.length - 1} onClick={() => moveImage(idx, 1)}>
                          <ArrowRight size={13} />
                        </button>
                        <button type="button" className="icon-btn danger" title="Remove image" onClick={() => removeImage(idx)} style={{ marginLeft: 'auto' }}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* HIGHLIGHTS / FEATURES */}
          <div className="admin-panel">
            <div className="admin-panel-head">
              <h2 style={{ fontSize: '1.02rem' }}>Key Feature Bullets</h2>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setFeatures((f) => [...f, ''])}>
                <Plus size={14} /> Add Bullet
              </button>
            </div>
            <div className="admin-panel-body">
              {features.map((feat, idx) => (
                <div key={idx} className="bullet-row">
                  <input
                    type="text"
                    className="field"
                    placeholder="e.g. 4 buttons with proximity function"
                    value={feat}
                    onChange={(e) => setFeatures((prev) => prev.map((x, i) => (i === idx ? e.target.value : x)))}
                  />
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => setFeatures((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : ['']))}
                    aria-label="Remove feature bullet"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* SPECIFICATIONS */}
          <div className="admin-panel">
            <div className="admin-panel-head">
              <h2 style={{ fontSize: '1.02rem' }}>Specifications</h2>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setSpecs((s) => [...s, { label: '', value: '' }])}>
                <Plus size={14} /> Add Spec
              </button>
            </div>
            <div className="admin-panel-body">
              {specs.length === 0 ? (
                <p style={{ fontSize: '0.86rem', color: 'var(--ink-muted)' }}>No specification rows added yet.</p>
              ) : (
                specs.map((spec, idx) => (
                  <div key={idx} className="kv-row">
                    <input
                      type="text"
                      className="field"
                      placeholder="Label (e.g. Frequency)"
                      value={spec.label}
                      onChange={(e) => setSpecs((prev) => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))}
                    />
                    <input
                      type="text"
                      className="field"
                      placeholder="Value (e.g. 315 / 433 MHz)"
                      value={spec.value}
                      onChange={(e) => setSpecs((prev) => prev.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)))}
                    />
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove specification"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* SEO */}
          <div className="admin-panel">
            <div className="admin-panel-head"><h2 style={{ fontSize: '1.02rem' }}>SEO Metadata</h2></div>
            <div className="admin-panel-body">
              <div className="fg">
                <label htmlFor="pe-seo-title">SEO Title</label>
                <input id="pe-seo-title" className="field" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} placeholder="Leave blank to use Product Name" />
              </div>
              <div className="fg" style={{ marginBottom: 0 }}>
                <label htmlFor="pe-seo-desc">Meta Description</label>
                <textarea id="pe-seo-desc" className="field" rows={2} value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} placeholder="Leave blank to use Product Description" />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div>
          <div className="admin-panel">
            <div className="admin-panel-head"><h2 style={{ fontSize: '1.02rem' }}>Pricing &amp; Category</h2></div>
            <div className="admin-panel-body">
              <div className="fg">
                <label htmlFor="pe-cat">Category *</label>
                <select id="pe-cat" className="field" required value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  <option value="" disabled>Select category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="fg">
                <label htmlFor="pe-price">Price (NGN) *</label>
                <input id="pe-price" type="number" min="0" step="0.01" className="field" required value={price} onChange={(e) => setPrice(e.target.value)} />
              </div>
              <div className="fg">
                <label htmlFor="pe-was">Previous Price (optional)</label>
                <input id="pe-was" type="number" min="0" step="0.01" className="field" value={previousPrice} onChange={(e) => setPreviousPrice(e.target.value)} />
                <span className="hint">
                  {discountPreview !== null
                    ? `Displays -${discountPreview}% discount badge on storefront.`
                    : 'Only shown when higher than the current price.'}
                </span>
              </div>
              <div className="fg">
                <label htmlFor="pe-tag">Badge Label (optional)</label>
                <input id="pe-tag" className="field" value={tag} onChange={(e) => setTag(e.target.value)} placeholder="e.g. Popular, Bulk, Pro Tool" />
              </div>
              <div className="fg" style={{ marginBottom: 0 }}>
                <label htmlFor="pe-tags">Search Tags (comma-separated)</label>
                <input id="pe-tags" className="field" value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} placeholder="xhorse, smart key, proximity" />
              </div>
            </div>
          </div>

          <div className="admin-panel">
            <div className="admin-panel-head"><h2 style={{ fontSize: '1.02rem' }}>Inventory &amp; Visibility</h2></div>
            <div className="admin-panel-body">
              <div className="fg">
                <label htmlFor="pe-stock-qty">Stock Quantity (optional)</label>
                <input
                  id="pe-stock-qty"
                  type="number"
                  min="0"
                  step="1"
                  className="field"
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(e.target.value)}
                  placeholder="Leave blank if untracked"
                />
                <span className="hint">Setting 0 automatically marks the item out of stock.</span>
              </div>

              <div className="toggle-row">
                <div>
                  <strong style={{ fontSize: '0.88rem', display: 'block' }}>Available (In Stock)</strong>
                  <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>Allows customers to add to cart</span>
                </div>
                <input type="checkbox" checked={stockQuantity.trim() === '0' ? false : inStock} onChange={(e) => setInStock(e.target.checked)} disabled={stockQuantity.trim() === '0'} />
              </div>

              <div className="toggle-row">
                <div>
                  <strong style={{ fontSize: '0.88rem', display: 'block' }}>Published</strong>
                  <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>Visible on the public storefront</span>
                </div>
                <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
              </div>

              <div className="toggle-row">
                <div>
                  <strong style={{ fontSize: '0.88rem', display: 'block' }}>Featured Product</strong>
                  <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>Shown in the homepage Featured section</span>
                </div>
                <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
              </div>
            </div>
          </div>

          <button type="submit" className="btn btn-full" disabled={saving}>
            <Save size={16} /> {saving ? 'Saving…' : isNew ? 'Create Product' : 'Save Changes'}
          </button>
        </div>
      </form>

      <ConfirmModal
        open={deleteOpen}
        title="Delete product permanently?"
        description={`"${name}" will be removed from the store and database.`}
        confirmLabel="Delete Product"
        busy={saving}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
