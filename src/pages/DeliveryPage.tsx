import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { applySeo } from '../lib/seo';

export function DeliveryPage() {
  const { settings } = useStore();
  const brand = settings?.business_name || 'A.I.D AUTO KEY STORE';
  const countries = settings?.delivery_countries?.length
    ? settings.delivery_countries
    : ['Nigeria', 'Ghana', 'Benin Republic', 'Togo', "Côte d'Ivoire", 'Niger'];

  useEffect(() => {
    applySeo({
      title: `Delivery & FAQ | ${brand}`,
      description: 'Delivery coverage across Nigeria and West Africa, payment arrangements, and frequently asked questions.',
      canonicalPath: '/delivery',
    });
  }, [brand]);

  return (
    <div className="view">
      <div className="page-head">
        <div className="container">
          <span className="eyebrow">Delivery &amp; FAQ</span>
          <h1 className="section-title" style={{ marginTop: 8 }}>Ordering, delivery &amp; payment</h1>
          <p>Transparent information on how orders are confirmed, delivered, and paid for.</p>
        </div>
      </div>

      <section className="band band-white">
        <div className="container split">
          <div>
            <h2 style={{ fontSize: '1.4rem', marginBottom: 10 }}>Delivery Coverage</h2>
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.94rem' }}>
              {settings?.delivery_info ||
                'Delivery covers Nigeria and selected West African countries. Fees depend on location and are confirmed before dispatch.'}
            </p>
            <div className="chips" style={{ marginBottom: 32 }}>
              {countries.map((c) => (
                <span key={c} className="chip">{c}</span>
              ))}
            </div>

            <h2 style={{ fontSize: '1.4rem', marginBottom: 10 }}>Payment Arrangements</h2>
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.94rem', marginBottom: 24 }}>
              {settings?.payment_info ||
                'There is no online card checkout on this website. Payment on delivery is available where supported. For other locations, arrangements are confirmed on WhatsApp prior to dispatch.'}
            </p>
            <Link to="/contact" className="btn btn-outline btn-sm">Ask About Delivery to Your City</Link>
          </div>

          <div>
            <h2 style={{ fontSize: '1.4rem', marginBottom: 8 }}>Frequently Asked Questions</h2>
            <details open>
              <summary>How do I place an order?</summary>
              <p>Add items to your cart, complete checkout with your delivery details, and send the prepared message on WhatsApp to confirm availability and delivery fees.</p>
            </details>
            <details>
              <summary>How do I confirm key compatibility?</summary>
              <p>Provide your vehicle make, model, year, and trim using the Compatibility Checker or at checkout before paying. Keys depend on frequency and immobilizer system.</p>
            </details>
            <details>
              <summary>Does submitting checkout charge me or confirm my order?</summary>
              <p>No. Submitting prepares a WhatsApp order enquiry. Orders are only confirmed once our team replies to confirm stock, compatibility, delivery fee, and payment method.</p>
            </details>
            <details>
              <summary>Can I order in bulk for my locksmith shop?</summary>
              <p>Yes. Contact us directly on WhatsApp with the SKUs or products and quantities you need.</p>
            </details>
          </div>
        </div>
      </section>
    </div>
  );
}
