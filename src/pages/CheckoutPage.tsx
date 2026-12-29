import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Copy, MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { submitEnquiry } from '../lib/api';
import { applySeo } from '../lib/seo';
import { buildWhatsAppUrl, formatMoney, isProductAvailable } from '../lib/utils';
import { SetupNotice } from '../components/SetupNotice';

interface PreparedOrder {
  refCode: string;
  message: string;
  waUrl: string | null;
  loggedToDb: boolean;
}

export function CheckoutPage() {
  const {
    configured,
    loading,
    error,
    refresh,
    settings,
    cart,
    cartSubtotal,
    getProductById,
    clearCart,
  } = useStore();
  const { notify } = useToast();

  const countries = settings?.delivery_countries?.length
    ? settings.delivery_countries
    : ['Nigeria', 'Ghana', 'Benin Republic', 'Togo', "Côte d'Ivoire", 'Niger'];

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState(countries[0]);
  const [stateRegion, setStateRegion] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [vehicleInfo, setVehicleInfo] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [prepared, setPrepared] = useState<PreparedOrder | null>(null);

  const brand = settings?.business_name || 'A.I.D AUTO KEY STORE';
  const currency = settings?.currency_symbol || '₦';

  useEffect(() => {
    applySeo({
      title: `Checkout | ${brand}`,
      description: 'Submit your delivery details and prepare an itemized WhatsApp order message.',
      canonicalPath: '/checkout',
      robots: 'noindex, nofollow',
    });
  }, [brand]);

  if (!configured) return <SetupNotice mode="unconfigured" />;
  if (error && !loading) return <SetupNotice mode="error" message={error} onRetry={refresh} />;

  const lineItems = cart
    .map((ci) => {
      const p = getProductById(ci.id);
      if (!p) return null;
      return { product: p, qty: ci.qty };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const hasOutOfStock = lineItems.some((l) => !isProductAvailable(l.product));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!lineItems.length) {
      notify('Your cart is empty.', 'error');
      return;
    }
    if (hasOutOfStock) {
      notify('Remove out-of-stock items from your cart before continuing.', 'error');
      return;
    }

    setSubmitting(true);
    let refCode = 'AID-' + Date.now().toString().slice(-6);
    let loggedToDb = false;

    try {
      const res = await submitEnquiry({
        enquiry_type: 'order',
        customer_name: fullName.trim(),
        customer_phone: phone.trim(),
        country,
        state_region: stateRegion.trim(),
        city: city.trim(),
        address: address.trim(),
        vehicle_info: vehicleInfo.trim(),
        notes: notes.trim(),
        items: lineItems.map((l) => ({ product_id: l.product.id, qty: l.qty })),
      });
      refCode = res.ref_code;
      loggedToDb = true;
    } catch {
      // Fall back to WhatsApp-only message so a transient DB error never loses an order enquiry
      notify('Order message prepared. (Could not log enquiry online — please send via WhatsApp.)', 'info');
    } finally {
      setSubmitting(false);
    }

    const formattedItems = lineItems.map(
      (l, idx) =>
        `${idx + 1}. ${l.product.name} (SKU: ${l.product.sku})\n   Qty: ${l.qty} × ${formatMoney(l.product.price, currency)} = ${formatMoney(l.product.price * l.qty, currency)}`
    );

    const message = [
      `Hello ${brand},`,
      `I would like to place an order enquiry (Ref: ${refCode}).`,
      '',
      'ITEMS:',
      ...formattedItems,
      '',
      `Items Subtotal: ${formatMoney(cartSubtotal, currency)}`,
      'Delivery Fee: To be confirmed on WhatsApp',
      'Status: Pending confirmation (no online payment made)',
      '',
      'CUSTOMER DETAILS:',
      `Name: ${fullName.trim()}`,
      `Phone: ${phone.trim()}`,
      `Delivery Address: ${address.trim()}, ${city.trim()}, ${stateRegion.trim()}, ${country}`,
      vehicleInfo.trim() ? `Vehicle: ${vehicleInfo.trim()}` : '',
      notes.trim() ? `Notes: ${notes.trim()}` : '',
    ]
      .filter((line) => line !== undefined && line !== null)
      .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
      .join('\n');

    const waUrl = buildWhatsAppUrl(settings?.whatsapp_number || '', message);
    setPrepared({ refCode, message, waUrl, loggedToDb });
  };

  const copyMessage = async () => {
    if (!prepared) return;
    try {
      await navigator.clipboard.writeText(prepared.message);
      notify('Order message copied to clipboard.', 'success');
    } catch {
      notify('Select and copy the message text manually.', 'info');
    }
  };

  return (
    <div className="view">
      <div className="page-head">
        <div className="container">
          <span className="eyebrow">Checkout</span>
          <h1 className="section-title" style={{ marginTop: 8 }}>Prepare your order for WhatsApp</h1>
          <p>
            No online payment is charged on this website. Submitting creates an itemized order message so availability, vehicle compatibility, delivery fee, and payment can be confirmed on WhatsApp.
          </p>
        </div>
      </div>

      <section className="band band-surface">
        <div className="container">
          {prepared ? (
            <div className="box" style={{ maxWidth: 680, margin: '0 auto' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--wa)', marginBottom: 10 }}>
                <CheckCircle2 size={22} />
                <span className="eyebrow" style={{ color: 'var(--wa)' }}>
                  Order Message Ready · Ref {prepared.refCode}
                </span>
              </div>
              <h2 className="section-title" style={{ fontSize: '1.65rem', marginBottom: 10 }}>
                Send on WhatsApp to confirm
              </h2>
              <p style={{ color: 'var(--ink-muted)', fontSize: '0.92rem', marginBottom: 14 }}>
                Your order is <strong>not paid or confirmed yet</strong>. Open WhatsApp below to send your enquiry to our team for confirmation.
                {prepared.loggedToDb ? ' A copy of this enquiry has been saved for reference.' : ''}
              </p>

              <textarea className="field" rows={11} readOnly value={prepared.message} style={{ marginBottom: 16 }} />

              {!prepared.waUrl && (
                <div className="warn-note" style={{ marginBottom: 14 }}>
                  A WhatsApp number has not been configured yet in Admin Settings. Copy the message below or check our Contact page.
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {prepared.waUrl && (
                  <a
                    className="btn btn-wa"
                    href={prepared.waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ flex: '1 1 220px' }}
                  >
                    <MessageCircle size={16} /> Open WhatsApp &amp; Send
                  </a>
                )}
                <button type="button" className="btn btn-outline" onClick={copyMessage}>
                  <Copy size={15} /> Copy Message
                </button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--line)' }}>
                <button type="button" className="text-link" onClick={() => setPrepared(null)}>
                  &larr; Edit details
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    clearCart();
                    setPrepared(null);
                    notify('Cart cleared.', 'info');
                  }}
                >
                  Clear Cart After Sending
                </button>
              </div>
            </div>
          ) : (
            <div className="co-layout">
              <form className="box" onSubmit={handleSubmit}>
                <h3>1. Delivery Details</h3>
                <div className="g2">
                  <div className="fg">
                    <label htmlFor="co-name">Full name *</label>
                    <input id="co-name" className="field" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
                  </div>
                  <div className="fg">
                    <label htmlFor="co-phone">Phone / WhatsApp *</label>
                    <input
                      id="co-phone"
                      type="tel"
                      className="field"
                      required
                      placeholder="+234 …"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>
                <div className="g2">
                  <div className="fg">
                    <label htmlFor="co-country">Country *</label>
                    <select id="co-country" className="field" value={country} onChange={(e) => setCountry(e.target.value)} required>
                      {countries.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="fg">
                    <label htmlFor="co-state">State / Region *</label>
                    <input
                      id="co-state"
                      className="field"
                      required
                      placeholder="e.g. Kano, Lagos, Kaduna, Accra"
                      value={stateRegion}
                      onChange={(e) => setStateRegion(e.target.value)}
                    />
                  </div>
                </div>
                <div className="g2">
                  <div className="fg">
                    <label htmlFor="co-city">City / Area *</label>
                    <input id="co-city" className="field" required value={city} onChange={(e) => setCity(e.target.value)} />
                  </div>
                  <div className="fg">
                    <label htmlFor="co-address">Delivery address *</label>
                    <input id="co-address" className="field" required value={address} onChange={(e) => setAddress(e.target.value)} />
                  </div>
                </div>
                <div className="fg">
                  <label htmlFor="co-car">Vehicle details (recommended for keys/chips)</label>
                  <input
                    id="co-car"
                    className="field"
                    placeholder="e.g. Toyota Camry 2018 LE — push-start"
                    value={vehicleInfo}
                    onChange={(e) => setVehicleInfo(e.target.value)}
                  />
                </div>
                <div className="fg">
                  <label htmlFor="co-notes">Additional notes (optional)</label>
                  <textarea id="co-notes" className="field" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>

                <h3 style={{ margin: '24px 0 12px' }}>2. Payment</h3>
                <div className="pay-note">
                  <strong>No online payment taken here</strong>
                  <p style={{ color: 'var(--ink-muted)', marginTop: 4 }}>
                    {settings?.payment_info ||
                      'Availability, compatibility, delivery fee, and payment arrangement (including payment on delivery where supported) are confirmed on WhatsApp before dispatch.'}
                  </p>
                </div>

                <button
                  type="submit"
                  className="btn btn-wa btn-full"
                  style={{ marginTop: 20 }}
                  disabled={submitting || lineItems.length === 0 || hasOutOfStock}
                >
                  {submitting ? 'Preparing order…' : 'Prepare WhatsApp Order'}
                </button>
              </form>

              <aside className="box">
                <h3>Order Summary</h3>
                {lineItems.length === 0 ? (
                  <div>
                    <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)', marginBottom: 14 }}>
                      Your cart is empty.
                    </p>
                    <Link to="/shop" className="btn btn-outline btn-sm">Browse Shop</Link>
                  </div>
                ) : (
                  <>
                    {lineItems.map(({ product, qty }) => (
                      <div key={product.id} className="sum-line">
                        <span>
                          {product.name} &times; {qty}
                          {!isProductAvailable(product) && (
                            <em style={{ color: 'var(--danger)', display: 'block', fontSize: '0.76rem' }}>
                              Out of stock — remove from cart
                            </em>
                          )}
                        </span>
                        <strong style={{ color: 'var(--obsidian)', whiteSpace: 'nowrap' }}>
                          {formatMoney(product.price * qty, currency)}
                        </strong>
                      </div>
                    ))}
                    <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
                      <div className="sum-line">
                        <span>Subtotal</span>
                        <span>{formatMoney(cartSubtotal, currency)}</span>
                      </div>
                      <div className="sum-line">
                        <span>Delivery fee</span>
                        <span>Confirmed on WhatsApp</span>
                      </div>
                      <div className="sum-line total">
                        <span>Items total</span>
                        <span>{formatMoney(cartSubtotal, currency)}</span>
                      </div>
                    </div>
                  </>
                )}
              </aside>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
