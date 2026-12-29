import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MessageCircle, ShieldAlert } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { applySeo } from '../lib/seo';
import {
  buildWhatsAppUrl,
  formatMoney,
  getDiscountPercent,
  getPrimaryImage,
  getStockLabel,
  isProductAvailable,
  resolveSiteOrigin,
} from '../lib/utils';
import { ImageGallery } from '../components/ImageGallery';
import { ProductCard } from '../components/ProductCard';
import { SetupNotice } from '../components/SetupNotice';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { configured, loading, error, refresh, settings, products, getProductById, getCategoryName, addToCart, openCart } = useStore();
  const [qty, setQty] = useState(1);

  const product = id ? getProductById(id) : undefined;
  const brand = settings?.business_name || 'A.I.D AUTO KEY STORE';
  const currency = settings?.currency_symbol || '₦';

  useEffect(() => {
    setQty(1);
  }, [id]);

  useEffect(() => {
    if (!product) return;
    const primary = getPrimaryImage(product.images, product.name);
    const origin = resolveSiteOrigin(settings);
    const available = isProductAvailable(product);
    const absImage = primary.url
      ? /^https?:\/\//i.test(primary.url)
        ? primary.url
        : `${origin}${primary.url.startsWith('/') ? '' : '/'}${primary.url}`
      : undefined;

    applySeo({
      title: product.seo_title || `${product.name} | ${brand}`,
      description: product.seo_description || product.description || `Order ${product.name} from ${brand}.`,
      canonicalPath: `/product/${encodeURIComponent(product.id)}`,
      image: primary.url || undefined,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        sku: product.sku,
        description: product.description,
        ...(absImage ? { image: [absImage] } : {}),
        ...(product.brand ? { brand: { '@type': 'Brand', name: product.brand } } : {}),
        offers: {
          '@type': 'Offer',
          url: `${origin}/product/${encodeURIComponent(product.id)}`,
          priceCurrency: settings?.currency_code || 'NGN',
          price: String(product.price),
          availability: available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        },
      },
    });
  }, [product, brand, settings]);

  const related = useMemo(() => {
    if (!product) return [];
    const sameCat = products.filter((p) => p.id !== product.id && p.category_id === product.category_id);
    const others = products.filter((p) => p.id !== product.id && p.category_id !== product.category_id);
    return [...sameCat, ...others].slice(0, 4);
  }, [product, products]);

  if (!configured) return <SetupNotice mode="unconfigured" />;
  if (error && !loading) return <SetupNotice mode="error" message={error} onRetry={refresh} />;

  if (loading) {
    return (
      <section className="band band-white">
        <div className="container loading-block"><div className="spinner" />Loading product…</div>
      </section>
    );
  }

  if (!product) {
    return (
      <section className="band band-white">
        <div className="container">
          <div className="box" style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center' }}>
            <h1 style={{ fontSize: '1.5rem', marginBottom: 10 }}>Product not found</h1>
            <p style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>
              This item may have been removed or unpublished.
            </p>
            <Link to="/shop" className="btn btn-sm">Back to Shop</Link>
          </div>
        </div>
      </section>
    );
  }

  const available = isProductAvailable(product);
  const stock = getStockLabel(product);
  const discountPct = getDiscountPercent(product.price, product.previous_price);
  const maxQty = product.stock_quantity !== null && product.stock_quantity > 0 ? product.stock_quantity : 999;

  const compatMsg = `Hello ${brand}, please confirm if "${product.name}" (SKU: ${product.sku}) fits my vehicle.\nMake / model / year: `;
  const orderMsg = `Hello ${brand}, I'd like to enquire / order:\n${qty} × ${product.name} (SKU: ${product.sku}) — ${formatMoney(product.price * qty, currency)}\nPlease confirm availability, compatibility, and delivery fee.`;

  const waCompat = buildWhatsAppUrl(settings?.whatsapp_number || '', compatMsg);
  const waOrder = buildWhatsAppUrl(settings?.whatsapp_number || '', orderMsg);

  return (
    <div className="view">
      <section className="band band-white">
        <div className="container">
          <Link to="/shop" className="text-link" style={{ marginBottom: 26 }}>
            &larr; Back to Shop
          </Link>

          <div className="pdp">
            <ImageGallery images={product.images} productName={product.name} />

            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                <span className="eyebrow">{getCategoryName(product.category_id)}</span>
                <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>SKU: {product.sku}</span>
                {product.brand && (
                  <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>Brand: {product.brand}</span>
                )}
              </div>

              <h1 className="section-title" style={{ margin: '10px 0 14px', fontSize: 'clamp(1.65rem, 2.8vw, 2.35rem)' }}>
                {product.name}
              </h1>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14, marginBottom: 16 }}>
                <span className="price" style={{ fontSize: '1.6rem' }}>
                  {formatMoney(product.price, currency)}
                </span>
                {discountPct !== null && product.previous_price !== null && (
                  <>
                    <span className="price-was" style={{ fontSize: '1rem' }}>
                      {formatMoney(product.previous_price, currency)}
                    </span>
                    <span className="badge badge-discount">Save {discountPct}%</span>
                  </>
                )}
                <span className={`stock-tag ${stock.tone}`} style={{ fontSize: '0.82rem' }}>
                  {stock.text}
                </span>
              </div>

              <p style={{ color: 'var(--ink-muted)', fontSize: '0.96rem', lineHeight: 1.6 }}>
                {product.description}
              </p>

              {product.features.length > 0 && (
                <ul className="pdp-features">
                  {product.features.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              )}

              <div className="pdp-actions">
                <div className="qty">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    disabled={!available}
                  >
                    &minus;
                  </button>
                  <span>{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                    aria-label="Increase quantity"
                    disabled={!available || qty >= maxQty}
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  className="btn"
                  disabled={!available}
                  onClick={() => {
                    addToCart(product.id, qty);
                    openCart();
                  }}
                >
                  {available ? 'Add to Cart' : 'Out of Stock'}
                </button>

                {waOrder ? (
                  <a className="btn btn-wa" href={waOrder} target="_blank" rel="noopener noreferrer">
                    <MessageCircle size={16} /> Buy / Enquire on WhatsApp
                  </a>
                ) : (
                  <Link className="btn btn-wa" to="/contact">
                    Enquire to Order
                  </Link>
                )}
              </div>

              <div className="compat-note">
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <ShieldAlert size={18} style={{ color: 'var(--cobalt)', flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <strong style={{ display: 'block', marginBottom: 4 }}>
                      Verify vehicle compatibility before purchase
                    </strong>
                    <p style={{ color: 'var(--ink-muted)', marginBottom: 6 }}>
                      {product.compatibility_info ||
                        'Automotive keys and hardware depend on exact vehicle make, model, year, frequency, and immobilizer specifications.'}
                    </p>
                    {waCompat && (
                      <a className="text-link" href={waCompat} target="_blank" rel="noopener noreferrer">
                        Check compatibility on WhatsApp &rarr;
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {product.specifications.length > 0 && (
                <div style={{ marginTop: 28 }}>
                  <h2 style={{ fontSize: '1.05rem', marginBottom: 6 }}>Specifications</h2>
                  <table className="specs-table">
                    <tbody>
                      {product.specifications.map((spec, idx) => (
                        <tr key={idx}>
                          <th>{spec.label}</th>
                          <td>{spec.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {related.length > 0 && (
            <div style={{ marginTop: 68, paddingTop: 38, borderTop: '1px solid var(--line)' }}>
              <h2 className="section-title" style={{ fontSize: '1.65rem', marginBottom: 22 }}>
                Related products
              </h2>
              <div className="product-grid">
                {related.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
