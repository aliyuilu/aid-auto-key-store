import { useEffect, useState, type FormEvent } from 'react';
import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { submitEnquiry } from '../lib/api';
import { applySeo } from '../lib/seo';
import { buildWhatsAppUrl, getDisplayWhatsApp } from '../lib/utils';

export function ContactPage() {
  const { settings } = useStore();
  const { notify } = useToast();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('Product enquiry');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const brand = settings?.business_name || 'A.I.D AUTO KEY STORE';
  const waDisplay = getDisplayWhatsApp(settings) || 'Not configured yet';
  const generalWa = buildWhatsAppUrl(settings?.whatsapp_number || '', `Hello ${brand}, I'd like to make an enquiry.`);

  useEffect(() => {
    applySeo({
      title: `Contact | ${brand}`,
      description: 'Reach A.I.D AUTO KEY STORE on WhatsApp for orders, compatibility checks, and bulk enquiries.',
      canonicalPath: '/contact',
    });
  }, [brand]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    let refText = '';
    try {
      const saved = await submitEnquiry({
        enquiry_type: 'contact',
        customer_name: name.trim(),
        customer_phone: phone.trim(),
        notes: `[${topic}] ${message.trim()}`,
      });
      refText = `Ref: ${saved.ref_code}\n`;
    } catch {
      // Allow WhatsApp send even if logging fails
    } finally {
      setSubmitting(false);
    }

    const text = [
      `Hello ${brand},`,
      refText.trim(),
      name.trim() ? `Name: ${name.trim()}` : '',
      phone.trim() ? `Phone: ${phone.trim()}` : '',
      `Topic: ${topic}`,
      message.trim(),
    ]
      .filter(Boolean)
      .join('\n');

    const url = buildWhatsAppUrl(settings?.whatsapp_number || '', text);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
      notify('Opening WhatsApp with your enquiry.', 'success');
    } else {
      try {
        await navigator.clipboard.writeText(text);
        notify('WhatsApp number not configured yet. Enquiry copied to clipboard.', 'info');
      } catch {
        notify('WhatsApp number has not been configured in Admin Settings.', 'error');
      }
    }
  };

  return (
    <div className="view">
      <div className="page-head">
        <div className="container">
          <span className="eyebrow">Contact</span>
          <h1 className="section-title" style={{ marginTop: 8 }}>Contact {brand}</h1>
          <p>{settings?.contact_intro || 'WhatsApp is the fastest way to reach us for orders and compatibility checks.'}</p>
        </div>
      </div>

      <section className="band band-surface">
        <div className="container co-layout">
          <form className="box" onSubmit={handleSubmit}>
            <h3>Send an Enquiry</h3>
            <div className="g2">
              <div className="fg">
                <label htmlFor="cnt-name">Your name</label>
                <input id="cnt-name" className="field" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="fg">
                <label htmlFor="cnt-phone">Phone / WhatsApp (optional)</label>
                <input id="cnt-phone" type="tel" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+234 …" />
              </div>
            </div>
            <div className="fg">
              <label htmlFor="cnt-topic">Topic</label>
              <select id="cnt-topic" className="field" value={topic} onChange={(e) => setTopic(e.target.value)}>
                <option>Product enquiry</option>
                <option>Check key compatibility</option>
                <option>Bulk / wholesale order</option>
                <option>Delivery question</option>
              </select>
            </div>
            <div className="fg">
              <label htmlFor="cnt-msg">Message *</label>
              <textarea
                id="cnt-msg"
                className="field"
                rows={4}
                required
                placeholder="Include your vehicle make, model, and year for key enquiries."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-wa" disabled={submitting}>
              <MessageCircle size={16} /> {submitting ? 'Preparing…' : 'Send on WhatsApp'}
            </button>
          </form>

          <div className="box">
            <h3>Direct Contact</h3>
            {generalWa && (
              <a
                className="btn btn-wa btn-full"
                href={generalWa}
                target="_blank"
                rel="noopener noreferrer"
                style={{ marginBottom: 18 }}
              >
                <MessageCircle size={16} /> Chat on WhatsApp
              </a>
            )}
            <div style={{ fontSize: '0.92rem', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div><strong>WhatsApp:</strong> {waDisplay}</div>
              {settings?.email && <div><strong>Email:</strong> {settings.email}</div>}
              <div><strong>Location:</strong> {settings?.location || 'Nigeria'}</div>
              <div><strong>Website:</strong> {settings?.website_url || 'aidautokeystore.com'}</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
