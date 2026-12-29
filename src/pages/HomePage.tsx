import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ShieldCheck, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { applySeo } from '../lib/seo';
import { buildWhatsAppUrl } from '../lib/utils';
import { CompatibilityChecker } from '../components/CompatibilityChecker';
import { FallbackImage } from '../components/FallbackImage';
import { ProductCard } from '../components/ProductCard';
import { ScrollReveal } from '../components/ScrollReveal';
import { SetupNotice } from '../components/SetupNotice';

export function HomePage() {
  const { configured, loading, error, refresh, settings, categories, products, bestSellers } = useStore();
  const brand = settings?.business_name || 'A.I.D AUTO KEY STORE';

  useEffect(() => {
    applySeo({
      title: `${brand} — ${settings?.hero_headline || 'The Right Key. The Right Fit.'}`,
      description:
        settings?.hero_description ||
        'Quality automotive keys, smart keys, Xhorse VVDI tools, super chips, and accessories serving Nigeria and West Africa.',
      canonicalPath: '/',
      image: settings?.hero_image_url || '/images/hero-key.jpg',
    });
  }, [brand, settings?.hero_headline, settings?.hero_description, settings?.hero_image_url]);

  const featuredProducts = useMemo(
    () => products.filter((p) => p.is_featured).slice(0, 8),
    [products]
  );

  const recentProducts = useMemo(
    () =>
      [...products]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 4),
    [products]
  );

  // Best-selling section renders ONLY when real completed orders exist in the database
  const bestSellingProducts = useMemo(() => {
    if (!bestSellers.length) return [];
    return bestSellers
      .map((row) => products.find((p) => p.id === row.product_id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [bestSellers, products]);

  const generalWa = settings?.whatsapp_number
    ? buildWhatsAppUrl(settings.whatsapp_number, `Hello ${brand}, I'd like to make an enquiry.`)
    : null;

  if (!configured) return <SetupNotice mode="unconfigured" />;
  if (error && !loading) return <SetupNotice mode="error" message={error} onRetry={refresh} />;

  return (
    <div className="view">
      {/* HERO */}
      <section className="hero">
        <div className="hero-bg-media" aria-hidden="true">
          <FallbackImage
            src={settings?.hero_image_url || '/images/hero-key.jpg'}
            alt="Smart car keys and automotive key programming hardware"
            fallbackLabel="AUTOMOTIVE KEY HARDWARE"
            loading="eager"
          />
        </div>
        <div className="container">
          <div className="hero-content">
            <span className="eyebrow" style={{ color: 'var(--ink-light-muted)' }}>
              {settings?.hero_eyebrow || 'Automotive Keys & Programming Hardware'}
            </span>
            <h1>{settings?.hero_headline || 'The Right Key. The Right Fit.'}</h1>
            <p className="lead">
              {settings?.hero_description ||
                'Quality automotive keys and accessories, with compatibility assistance to help you find the right solution for your vehicle.'}
            </p>
            <div className="hero-cta">
              <Link to="/shop" className="btn">Shop Products</Link>
              <a href="#section-compatibility" className="btn btn-outline-light">
                Find the Right Key
              </a>
            </div>
            <div className="hero-meta">
              <span><ShieldCheck size={15} /> Compatibility check before payment</span>
              <span><Truck size={15} /> Nigeria &amp; West Africa delivery</span>
              <span><CheckCircle2 size={15} /> WhatsApp direct ordering</span>
            </div>
          </div>
        </div>
      </section>

      {/* POPULAR CATEGORIES */}
      <section className="band band-white" id="section-categories">
        <div className="container">
          <ScrollReveal>
            <div className="section-head">
              <div>
                <span className="eyebrow">Categories</span>
                <h2 className="section-title" style={{ marginTop: 8 }}>Browse by product type</h2>
                <p>Select a category to view smart keys, programmers, chips, remotes, and accessories.</p>
              </div>
              <Link to="/shop" className="text-link">View all products &rarr;</Link>
            </div>
            {loading ? (
              <div className="loading-block"><div className="spinner" />Loading categories…</div>
            ) : (
              <div className="cat-grid">
                {categories.map((cat) => (
                  <Link key={cat.id} className="cat-card" to={`/shop?cat=${encodeURIComponent(cat.id)}`}>
                    <div className="cat-media">
                      <FallbackImage src={cat.image_url} alt={cat.name} fallbackLabel={cat.name} />
                    </div>
                    <div className="cat-info">
                      <h3>{cat.name}</h3>
                      <p>{cat.description}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </ScrollReveal>
        </div>
      </section>

      {/* BEST-SELLING (ONLY WHEN BACKED BY COMPLETED DB ORDERS) */}
      {bestSellingProducts.length > 0 && (
        <section className="band band-surface">
          <div className="container">
            <ScrollReveal>
              <div className="section-head">
                <div>
                  <span className="eyebrow">Customer Orders</span>
                  <h2 className="section-title" style={{ marginTop: 8 }}>Best-Selling Products</h2>
                  <p>Products with the highest completed order volume recorded in our store.</p>
                </div>
                <Link to="/shop" className="text-link">Open full catalogue &rarr;</Link>
              </div>
              <div className="product-grid">
                {bestSellingProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </ScrollReveal>
          </div>
        </section>
      )}

      {/* FEATURED PRODUCTS */}
      <section className="band band-surface">
        <div className="container">
          <ScrollReveal>
            <div className="section-head">
              <div>
                <span className="eyebrow">Catalogue</span>
                <h2 className="section-title" style={{ marginTop: 8 }}>Featured Products</h2>
                <p>Selected keys, programming hardware, and accessories available to order via WhatsApp.</p>
              </div>
              <Link to="/shop" className="text-link">Open full catalogue &rarr;</Link>
            </div>
            {loading ? (
              <div className="loading-block"><div className="spinner" />Loading products…</div>
            ) : featuredProducts.length > 0 ? (
              <div className="product-grid">
                {featuredProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            ) : (
              <div className="box" style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>
                No featured products are currently selected. Browse <Link to="/shop" className="text-link">all products</Link>.
              </div>
            )}
          </ScrollReveal>
        </div>
      </section>

      {/* RECENTLY ADDED PRODUCTS */}
      {recentProducts.length > 0 && (
        <section className="band band-white">
          <div className="container">
            <ScrollReveal>
              <div className="section-head">
                <div>
                  <span className="eyebrow">New Arrivals</span>
                  <h2 className="section-title" style={{ marginTop: 8 }}>Recently Added</h2>
                  <p>Latest additions to our automotive key and hardware catalogue.</p>
                </div>
                <Link to="/shop?sort=newest" className="text-link">See latest &rarr;</Link>
              </div>
              <div className="product-grid">
                {recentProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </ScrollReveal>
          </div>
        </section>
      )}

      {/* COMPATIBILITY CHECKER */}
      <section className="band band-dark" id="section-compatibility">
        <div className="container">
          <ScrollReveal>
            <CompatibilityChecker />
          </ScrollReveal>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="band band-white">
        <div className="container">
          <ScrollReveal>
            <div className="section-head">
              <div>
                <span className="eyebrow">How It Works</span>
                <h2 className="section-title" style={{ marginTop: 8 }}>
                  Straightforward ordering, no account needed
                </h2>
              </div>
            </div>
            <div className="trust-grid">
              <div className="trust-card">
                <span className="trust-num">01 / ORDER</span>
                <h3>Add items to cart</h3>
                <p>Browse the catalogue, compare prices in Nigerian naira, and fill your cart without creating an account.</p>
              </div>
              <div className="trust-card">
                <span className="trust-num">02 / CONFIRM</span>
                <h3>Check compatibility</h3>
                <p>Share your vehicle make, model, and year so compatibility can be verified on WhatsApp before payment.</p>
              </div>
              <div className="trust-card">
                <span className="trust-num">03 / DELIVERY</span>
                <h3>Delivery arrangements</h3>
                <p>{settings?.delivery_info || 'Delivery covers Nigeria and selected West African countries. Fees are confirmed before dispatch.'}</p>
              </div>
              <div className="trust-card">
                <span className="trust-num">04 / PAYMENT</span>
                <h3>Payment arrangements</h3>
                <p>{settings?.payment_info || 'No online card payment on this site. Payment on delivery is offered where supported; otherwise arranged on WhatsApp.'}</p>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* FAQ & CONTACT PREVIEW */}
      <section className="band band-surface">
        <div className="container">
          <ScrollReveal className="split">
            <div>
              <span className="eyebrow">FAQ</span>
              <h2 className="section-title" style={{ margin: '8px 0 20px' }}>Common questions</h2>
              <details open>
                <summary>How do I place an order?</summary>
                <p>Add items to your cart, go to checkout, fill in your delivery details, and prepare your itemized WhatsApp order message.</p>
              </details>
              <details>
                <summary>How do I know a key fits my car?</summary>
                <p>Use the compatibility checker above or enter your car make, model, and year during checkout so fit can be checked before you pay.</p>
              </details>
              <details>
                <summary>Do I pay online?</summary>
                <p>No. Payment is arranged directly on WhatsApp — payment on delivery is available where supported. Generating a WhatsApp message does not charge your card or confirm payment.</p>
              </details>
              <details>
                <summary>Do you deliver outside Nigeria?</summary>
                <p>Delivery is available across Nigeria and selected West African countries. Message us on WhatsApp to confirm your location and fee.</p>
              </details>
            </div>

            <div className="box">
              <span className="eyebrow">Contact</span>
              <h2 style={{ fontSize: '1.5rem', margin: '8px 0 12px' }}>Need help finding a key?</h2>
              <p style={{ color: 'var(--ink-muted)', fontSize: '0.92rem', marginBottom: 20 }}>
                {settings?.contact_intro || 'Reach out directly on WhatsApp for compatibility questions, bulk enquiries, or delivery details.'}
              </p>
              {generalWa && (
                <a
                  href={generalWa}
                  className="btn btn-wa btn-full"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ marginBottom: 12 }}
                >
                  Chat on WhatsApp
                </a>
              )}
              <Link to="/contact" className="btn btn-outline btn-full">Go to Contact Page</Link>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
}
