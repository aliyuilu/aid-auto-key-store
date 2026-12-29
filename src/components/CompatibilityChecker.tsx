import { useState, type FormEvent } from 'react';
import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { submitEnquiry } from '../lib/api';
import { buildWhatsAppUrl } from '../lib/utils';

export function CompatibilityChecker() {
  const { settings } = useStore();
  const { notify } = useToast();
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [trim, setTrim] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const brand = settings?.business_name || 'A.I.D AUTO KEY STORE';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!make.trim() || !model.trim() || !year.trim()) {
      notify('Please enter your vehicle make, model, and year.', 'error');
      return;
    }

    const vehicleDetails = [
      `Make: ${make.trim()}`,
      `Model: ${model.trim()}`,
      `Year: ${year.trim()}`,
      trim.trim() ? `Trim / Notes: ${trim.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    setSubmitting(true);
    let refLine = '';
    try {
      const saved = await submitEnquiry({
        enquiry_type: 'compatibility',
        vehicle_info: `${make.trim()} ${model.trim()} ${year.trim()}${trim.trim() ? ` (${trim.trim()})` : ''}`,
      });
      refLine = `Ref: ${saved.ref_code}\n`;
    } catch {
      // Do not block customer from sending WhatsApp message if logging is temporarily unavailable
    } finally {
      setSubmitting(false);
    }

    const message = `Hello ${brand}, please check key compatibility for my vehicle:\n${refLine}${vehicleDetails}`;
    const url = buildWhatsAppUrl(settings?.whatsapp_number || '', message);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
      notify('WhatsApp compatibility check prepared.', 'success');
    } else {
      try {
        await navigator.clipboard.writeText(message);
        notify('WhatsApp number not configured yet. Message copied to clipboard.', 'info');
      } catch {
        notify('WhatsApp number has not been set in Admin Settings yet.', 'error');
      }
    }
  };

  return (
    <div className="compat-box">
      <div>
        <span className="eyebrow" style={{ color: 'var(--cobalt)' }}>Compatibility Checker</span>
        <h2 className="section-title" style={{ margin: '10px 0 14px', color: 'var(--white)' }}>
          Verify fit before you pay.
        </h2>
        <p style={{ color: 'var(--ink-light-muted)', fontSize: '0.95rem', maxWidth: 480 }}>
          Automotive keys and transponder chips depend on exact vehicle specifications, regional frequency, and immobilizer systems. Send your vehicle details to request a manual check on WhatsApp before confirming your order.
        </p>
      </div>

      <form className="compat-form-grid" onSubmit={handleSubmit}>
        <input
          type="text"
          className="field-dark"
          placeholder="Make * (e.g. Toyota)"
          aria-label="Vehicle make"
          value={make}
          onChange={(e) => setMake(e.target.value)}
          required
        />
        <input
          type="text"
          className="field-dark"
          placeholder="Model * (e.g. Camry)"
          aria-label="Vehicle model"
          value={model}
          onChange={(e) => setModel(e.target.value)}
          required
        />
        <input
          type="text"
          className="field-dark"
          placeholder="Year * (e.g. 2018)"
          aria-label="Vehicle year"
          value={year}
          onChange={(e) => setYear(e.target.value)}
          required
        />
        <input
          type="text"
          className="field-dark"
          placeholder="Trim / Push-start / Keyless (optional)"
          aria-label="Vehicle trim or details"
          value={trim}
          onChange={(e) => setTrim(e.target.value)}
        />
        <button type="submit" className="btn btn-wa full" disabled={submitting}>
          <MessageCircle size={16} />
          {submitting ? 'Preparing check…' : 'Check Compatibility on WhatsApp'}
        </button>
        <p className="compat-disclaimer">
          Submitting this form requests a compatibility check on WhatsApp; it does not automatically confirm or guarantee a match.
        </p>
      </form>
    </div>
  );
}
