import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, ShoppingCart, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function Header() {
  const { settings, cartCount, openCart } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const businessName = settings?.business_name || 'A.I.D AUTO KEY STORE';
  const [shortBrand, ...rest] = businessName.split(' ');
  const subBrand = rest.length ? rest.join(' ') : 'AUTO KEY STORE';

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand" aria-label={`${businessName} Home`}>
            <b>{shortBrand}</b>
            <small>{subBrand}</small>
          </Link>

          <nav className="main-nav" aria-label="Primary navigation">
            <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Home
            </NavLink>
            <NavLink to="/shop" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Shop
            </NavLink>
            <a href="/#section-categories" className="nav-link">
              Categories
            </a>
            <a href="/#section-compatibility" className="nav-link">
              Compatibility
            </a>
            <NavLink to="/delivery" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Delivery &amp; FAQ
            </NavLink>
            <NavLink to="/contact" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Contact
            </NavLink>
          </nav>

          <div className="header-actions">
            <button type="button" className="cart-trigger" onClick={openCart} aria-label="Open shopping cart">
              <ShoppingCart size={17} aria-hidden="true" />
              <span className="cart-badge">{cartCount}</span>
            </button>
            <button
              type="button"
              className="menu-btn"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      <nav id="mobile-menu" className={`mobile-menu ${menuOpen ? 'open' : ''}`} aria-label="Mobile navigation">
        <Link to="/">Home</Link>
        <Link to="/shop">Shop</Link>
        <a href="/#section-categories" onClick={() => setMenuOpen(false)}>Categories</a>
        <a href="/#section-compatibility" onClick={() => setMenuOpen(false)}>Compatibility</a>
        <Link to="/delivery">Delivery &amp; FAQ</Link>
        <Link to="/contact">Contact</Link>
      </nav>
    </>
  );
}
