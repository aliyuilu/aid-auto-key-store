import { useEffect, useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import { adminFetchSettings, adminSaveSettings } from '../lib/api';
import { safeErrorMessage } from '../lib/utils';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { FallbackImage } from '../components/FallbackImage';

export function AdminSettingsPage() {
  const { refresh: refreshStore } = useStore();
  const { notify } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [businessName, setBusinessName] = useState('A.I.D AUTO KEY STORE');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [whatsappDisplay, setWhatsappDisplay] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('Nigeria');
  const [websiteUrl, setWebsiteUrl] = useState('aidautokeystore.com');
  const [currencySymbol, setCurrencySymbol] = useState('₦');
  const [currencyCode, setCurrencyCode] = useState('NGN');
  const [heroEyebrow, setHeroEyebrow] = useState('');
  const [heroHeadline, setHeroHeadline] = useState('');
  const [heroDescription, setHeroDescription] = useState('');
  const [heroImageUrl, setHeroImageUrl] = useState('/images/hero-key.jpg');
  const [heroStoragePath, setHeroStoragePath] = useState<string | null>(null);
  const [deliveryInfo, setDeliveryInfo] = useState('');
  const [paymentInfo, setPaymentInfo] = useState('');
  const [contactIntro, setContactIntro] = useState('');
  const [countriesInput, setCountriesInput] = useState("Nigeria, Ghana, Benin Republic, Togo, Côte d'Ivoire, Niger");

  useEffect(() => {
    let active = true;
    adminFetchSettings()
      .then((s) => {
        if (!active || !s) return;
        setBusinessName(s.business_name);
        setWhatsappNumber(s.whatsapp_number);
        setWhatsappDisplay(s.whatsapp_display);
        setEmail(s.email);
        setLocation(s.location);
        setWebsiteUrl(s.website_url);
        setCurrencySymbol(s.currency_symbol);
        setCurrencyCode(s.currency_code);
        setHeroEyebrow(s.hero_eyebrow);
        setHeroHeadline(s.hero_headline);
        setHeroDescription(s.hero_description);
        setHeroImageUrl(s.hero_image_url);
        setHeroStoragePath(s.hero_image_storage_path);
        setDeliveryInfo(s.delivery_info);
        setPaymentInfo(s.payment_info);
        setContactIntro(s.contact_intro);
        setCountriesInput((s.delivery_countries || []).join(', '));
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await adminSaveSettings({
        business_name: businessName.trim() || 'A.I.D AUTO KEY STORE',
        whatsapp_number: whatsappNumber.replace(/\D/g, ''),
        whatsapp_display: whatsappDisplay.trim(),
        email: email.trim(),
        location: location.trim(),
        website_url: websiteUrl.trim(),
        currency_symbol: currencySymbol.trim() || '₦',
        currency_code: currencyCode.trim().toUpperCase() || 'NGN',
        hero_eyebrow: heroEyebrow.trim(),
        hero_headline: heroHeadline.trim(),
        hero_description: heroDescription.trim(),
        hero_image_url: heroImageUrl.trim(),
        hero_image_storage_path: heroStoragePath,
        delivery_info: deliveryInfo.trim(),
        payment_info: paymentInfo.trim(),
        contact_intro: contactIntro.trim(),
        delivery_countries: countriesInput
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
      });
      await refreshStore();
      notify('Business settings saved and updated on storefront.', 'success');
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to save settings.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="loading-block"><div className="spinner" />Loading settings…</div>;
  }

  return (
    <div className="view">
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Configuration</span>
          <h1 style={{ marginTop: 4 }}>Business Settings</h1>
          <p>Update contact details, WhatsApp ordering number, homepage copy, and delivery info without editing code.</p>
        </div>
      </div>

      {error && <div className="error-note" style={{ marginBottom: 16 }}>{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="admin-panel">
          <div className="admin-panel-head"><h2 style={{ fontSize: '1.02rem' }}>Business Identity &amp; WhatsApp</h2></div>
          <div className="admin-panel-body">
            <div className="g2">
              <div className="fg">
                <label htmlFor="st-name">Business Name *</label>
                <input id="st-name" className="field" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
              </div>
              <div className="fg">
                <label htmlFor="st-site">Website Domain / URL</label>
                <input id="st-site" className="field" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} />
              </div>
            </div>
            <div className="g2">
              <div className="fg">
                <label htmlFor="st-wa">WhatsApp Number (digits only, intl format)</label>
                <input id="st-wa" className="field" placeholder="e.g. 2348012345678" value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} />
                <span className="hint">Used for wa.me order, compatibility, and enquiry links.</span>
              </div>
              <div className="fg">
                <label htmlFor="st-wa-disp">Display WhatsApp Number</label>
                <input id="st-wa-disp" className="field" placeholder="e.g. +234 801 234 5678" value={whatsappDisplay} onChange={(e) => setWhatsappDisplay(e.target.value)} />
              </div>
            </div>
            <div className="g2">
              <div className="fg">
                <label htmlFor="st-email">Business Email</label>
                <input id="st-email" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="fg">
                <label htmlFor="st-loc">Business Location</label>
                <input id="st-loc" className="field" value={location} onChange={(e) => setLocation(e.target.value)} />
              </div>
            </div>
            <div className="g2">
              <div className="fg" style={{ marginBottom: 0 }}>
                <label htmlFor="st-cur-sym">Currency Symbol</label>
                <input id="st-cur-sym" className="field" value={currencySymbol} onChange={(e) => setCurrencySymbol(e.target.value)} />
              </div>
              <div className="fg" style={{ marginBottom: 0 }}>
                <label htmlFor="st-cur-code">Currency Code (ISO)</label>
                <input id="st-cur-code" className="field" value={currencyCode} onChange={(e) => setCurrencyCode(e.target.value)} />
              </div>
            </div>
          </div>
        </div>

        <div className="admin-panel">
          <div className="admin-panel-head"><h2 style={{ fontSize: '1.02rem' }}>Homepage Hero</h2></div>
          <div className="admin-panel-body">
            <div className="fg">
              <label htmlFor="st-eyebrow">Hero Eyebrow Label</label>
              <input id="st-eyebrow" className="field" value={heroEyebrow} onChange={(e) => setHeroEyebrow(e.target.value)} />
            </div>
            <div className="fg">
              <label htmlFor="st-headline">Homepage Headline</label>
              <input id="st-headline" className="field" value={heroHeadline} onChange={(e) => setHeroHeadline(e.target.value)} />
            </div>
            <div className="fg">
              <label htmlFor="st-hero-desc">Homepage Description</label>
              <textarea id="st-hero-desc" className="field" rows={3} value={heroDescription} onChange={(e) => setHeroDescription(e.target.value)} />
            </div>
            <div className="fg" style={{ marginBottom: 0 }}>
              <label htmlFor="st-hero-img">Hero Image URL / Path</label>
              <input id="st-hero-img" className="field" value={heroImageUrl} onChange={(e) => setHeroImageUrl(e.target.value)} />
              {heroImageUrl && (
                <div style={{ marginTop: 12, maxWidth: 320, aspectRatio: '16 / 9', border: '1px solid var(--line)', overflow: 'hidden' }}>
                  <FallbackImage src={heroImageUrl} alt="Hero preview" fallbackLabel="HERO PREVIEW" />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="admin-panel">
          <div className="admin-panel-head"><h2 style={{ fontSize: '1.02rem' }}>Delivery, Payment &amp; Contact Copy</h2></div>
          <div className="admin-panel-body">
            <div className="fg">
              <label htmlFor="st-countries">Delivery Countries (comma-separated)</label>
              <input id="st-countries" className="field" value={countriesInput} onChange={(e) => setCountriesInput(e.target.value)} />
            </div>
            <div className="fg">
              <label htmlFor="st-del">Delivery Information</label>
              <textarea id="st-del" className="field" rows={3} value={deliveryInfo} onChange={(e) => setDeliveryInfo(e.target.value)} />
            </div>
            <div className="fg">
              <label htmlFor="st-pay">Payment Arrangements</label>
              <textarea id="st-pay" className="field" rows={3} value={paymentInfo} onChange={(e) => setPaymentInfo(e.target.value)} />
            </div>
            <div className="fg" style={{ marginBottom: 0 }}>
              <label htmlFor="st-cnt">Contact Page Intro</label>
              <textarea id="st-cnt" className="field" rows={2} value={contactIntro} onChange={(e) => setContactIntro(e.target.value)} />
            </div>
          </div>
        </div>

        <button type="submit" className="btn" disabled={saving}>
          <Save size={16} /> {saving ? 'Saving Settings…' : 'Save Business Settings'}
        </button>
      </form>
    </div>
  );
}
