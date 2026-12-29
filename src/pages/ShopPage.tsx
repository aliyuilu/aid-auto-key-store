import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { applySeo } from '../lib/seo';
import { isProductAvailable } from '../lib/utils';
import { ProductCard } from '../components/ProductCard';
import { SetupNotice } from '../components/SetupNotice';

export function ShopPage() {
  const { configured, loading, error, refresh, settings, categories, products, getCategoryName } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCat = searchParams.get('cat') || 'all';
  const initialSort = searchParams.get('sort') || 'featured';

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [sort, setSort] = useState(initialSort);
  const [availability, setAvailability] = useState<'all' | 'in_stock'>('all');

  const brand = settings?.business_name || 'A.I.D AUTO KEY STORE';

  useEffect(() => {
    const activeCatLabel = activeCat === 'all' ? 'All Products' : getCategoryName(activeCat) || 'Products';
    applySeo({
      title: `${activeCatLabel} — Shop | ${brand}`,
      description: `Browse ${activeCatLabel.toLowerCase()} including smart keys, Xhorse VVDI tools, super chips, remotes, and accessories.`,
      canonicalPath: '/shop',
    });
  }, [activeCat, brand, getCategoryName]);

  const setCatParam = (catId: string) => {
    const next = new URLSearchParams(searchParams);
    if (catId === 'all') next.delete('cat');
    else next.set('cat', catId);
    setSearchParams(next, { replace: true });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (activeCat !== 'all' && p.category_id !== activeCat) return false;
      if (availability === 'in_stock' && !isProductAvailable(p)) return false;
      if (!q) return true;
      const haystack = [
        p.name,
        p.sku,
        p.brand,
        p.product_type,
        p.description,
        getCategoryName(p.category_id),
        ...(p.tags || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    const sorted = [...list];
    if (sort === 'asc') sorted.sort((a, b) => a.price - b.price);
    else if (sort === 'desc') sorted.sort((a, b) => b.price - a.price);
    else if (sort === 'newest') sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    else sorted.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
    return sorted;
  }, [products, activeCat, query, sort, availability, getCategoryName]);

  if (!configured) return <SetupNotice mode="unconfigured" />;
  if (error && !loading) return <SetupNotice mode="error" message={error} onRetry={refresh} />;

  return (
    <div className="view">
      <div className="page-head">
        <div className="container">
          <span className="eyebrow">Catalogue</span>
          <h1 className="section-title" style={{ marginTop: 8 }}>Shop All Products</h1>
          <p>Search by product name, brand, type, category, or SKU.</p>
        </div>
      </div>

      <section className="band band-white">
        <div className="container">
          <div className="tabs" role="tablist" aria-label="Product categories">
            <button
              type="button"
              role="tab"
              aria-selected={activeCat === 'all'}
              className={`tab ${activeCat === 'all' ? 'active' : ''}`}
              onClick={() => setCatParam('all')}
            >
              All ({products.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={activeCat === cat.id}
                className={`tab ${activeCat === cat.id ? 'active' : ''}`}
                onClick={() => setCatParam(cat.id)}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="filters">
            <input
              type="search"
              className="field"
              placeholder="Search name, SKU, brand (e.g. Xhorse), chip, remote…"
              aria-label="Search products"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              className="field"
              aria-label="Filter by availability"
              value={availability}
              onChange={(e) => setAvailability(e.target.value as 'all' | 'in_stock')}
            >
              <option value="all">Availability: All</option>
              <option value="in_stock">In stock only</option>
            </select>
            <select
              className="field"
              aria-label="Sort products"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="asc">Price: Low to High</option>
              <option value="desc">Price: High to Low</option>
            </select>
          </div>

          <div className="eyebrow" style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>
            {loading ? 'Loading…' : `${filtered.length} product${filtered.length === 1 ? '' : 's'}`}
          </div>

          {loading ? (
            <div className="loading-block"><div className="spinner" />Loading catalogue…</div>
          ) : filtered.length > 0 ? (
            <div className="product-grid">
              {filtered.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="box" style={{ textAlign: 'center' }}>
              <p style={{ color: 'var(--ink-muted)', marginBottom: 14 }}>
                No products match your current search or filters.
              </p>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setQuery('');
                  setAvailability('all');
                  setCatParam('all');
                }}
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
