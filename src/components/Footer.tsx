import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl, getDisplayWhatsApp } from '../lib/utils';

export function Footer() {
  const { settings, categories } = useStore();
  const brand = settings?.business_name || 'A.I.D AUTO KEY STORE';
  const waDisplay = getDisplayWhatsApp(settings);
  const waUrl = settings?.whatsapp_number
    ? buildWhatsAppUrl(settings.whatsapp_number, `Hello ${brand}, I'd like to make an enquiry.`)
    : null;

  return (
    <footer>
      <div className="container">
        <div className="f-grid">
          <div className="f-brand">
            <b>{brand}</b>
            <p style={{ fontSize: '0.86rem', maxWidth: 300 }}>
              Smart keys, Xhorse VVDI tools, super chips, remotes, and accessories ordered via WhatsApp.
            </p>
          </div>
          <div>
            <h3 className="f-title">Shop</h3>
            <ul>
              {categories.slice(0, 6).map((c) => (
                <li key={c.id}>
                  <Link to={`/shop?cat=${encodeURIComponent(c.id)}`}>{c.name}</Link>
                </li>
              ))}
              <li>
                <Link to="/shop">All Products</Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="f-title">Support</h3>
            <ul>
              <li><a href="/#section-compatibility">Compatibility Checker</a></li>
              <li><Link to="/delivery">Delivery &amp; FAQ</Link></li>
              <li><Link to="/contact">Contact</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="f-title">Order</h3>
            <ul>
              <li>
                {waUrl ? (
                  <a href={waUrl} target="_blank" rel="noopener noreferrer">
                    Chat on WhatsApp
                  </a>
                ) : (
                  <Link to="/contact">Contact Us</Link>
                )}
              </li>
              {waDisplay && <li>{waDisplay}</li>}
              {settings?.email && <li>{settings.email}</li>}
              {settings?.website_url && <li>{settings.website_url}</li>}
            </ul>
          </div>
        </div>
        <div className="f-bottom">
          <span>&copy; {new Date().getFullYear()} {brand}.</span>
          <span>{settings?.location || 'Nigeria'} &middot; West Africa</span>
        </div>
      </div>
    </footer>
  );
}
