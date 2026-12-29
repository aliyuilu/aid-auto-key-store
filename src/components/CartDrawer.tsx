import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatMoney, getPrimaryImage, isProductAvailable } from '../lib/utils';
import { FallbackImage } from './FallbackImage';

export function CartDrawer() {
  const {
    settings,
    cart,
    cartCount,
    cartSubtotal,
    cartOpen,
    closeCart,
    getProductById,
    setCartQty,
    removeFromCart,
  } = useStore();
  const navigate = useNavigate();
  const currency = settings?.currency_symbol || '₦';

  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [cartOpen, closeCart]);

  const hasUnavailable = cart.some((item) => {
    const p = getProductById(item.id);
    return !p || !isProductAvailable(p);
  });

  return (
    <div
      className={`backdrop ${cartOpen ? 'open' : ''}`}
      aria-hidden={!cartOpen}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeCart();
      }}
    >
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Shopping cart">
        <div className="d-head">
          <div>
            <h2 style={{ fontSize: '1.15rem' }}>Your Cart</h2>
            <span className="eyebrow" style={{ color: 'var(--ink-muted)' }}>
              {cartCount} item{cartCount === 1 ? '' : 's'}
            </span>
          </div>
          <button type="button" onClick={closeCart} aria-label="Close cart" style={{ padding: 6 }}>
            <X size={20} />
          </button>
        </div>

        <div className="d-body">
          {cart.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '56px 12px', color: 'var(--ink-muted)' }}>
              <ShoppingBag size={32} style={{ margin: '0 auto 12px', opacity: 0.45 }} />
              <p style={{ fontWeight: 600, color: 'var(--ink)', marginBottom: 6 }}>Your cart is empty</p>
              <p style={{ fontSize: '0.86rem', marginBottom: 18 }}>
                Browse smart keys, programmers, chips, and accessories to add items.
              </p>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  closeCart();
                  navigate('/shop');
                }}
              >
                Explore Products
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const p = getProductById(item.id);
              if (!p) return null;
              const img = getPrimaryImage(p.images, p.name);
              const available = isProductAvailable(p);
              return (
                <div key={item.id} className="crow">
                  <div className="cthumb">
                    <FallbackImage src={img.url} alt={img.alt || p.name} fallbackLabel={p.name} />
                  </div>
                  <div>
                    <strong style={{ fontSize: '0.88rem', display: 'block', lineHeight: 1.3 }}>
                      {p.name}
                    </strong>
                    {!available && (
                      <span style={{ fontSize: '0.72rem', color: 'var(--danger)', display: 'block', marginTop: 2 }}>
                        Currently out of stock
                      </span>
                    )}
                    <div className="mini">
                      <button
                        type="button"
                        onClick={() => setCartQty(item.id, item.qty - 1)}
                        aria-label="Decrease quantity"
                      >
                        &minus;
                      </button>
                      <span>{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => setCartQty(item.id, item.qty + 1)}
                        aria-label="Increase quantity"
                        disabled={!available || (p.stock_quantity !== null && item.qty >= p.stock_quantity)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <strong style={{ fontSize: '0.88rem' }}>{formatMoney(p.price * item.qty, currency)}</strong>
                    <br />
                    <button type="button" className="rm" onClick={() => removeFromCart(item.id)}>
                      Remove
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="d-foot">
          {hasUnavailable && (
            <div className="warn-note" style={{ marginBottom: 12, fontSize: '0.78rem' }}>
              Remove out-of-stock items before proceeding to checkout.
            </div>
          )}
          <div className="sum-line">
            <span>Subtotal</span>
            <strong style={{ color: 'var(--obsidian)' }}>{formatMoney(cartSubtotal, currency)}</strong>
          </div>
          <div className="sum-line">
            <span>Delivery fee</span>
            <span>Confirmed on WhatsApp</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
            <button
              type="button"
              className="btn btn-full"
              disabled={cart.length === 0 || hasUnavailable}
              onClick={() => {
                closeCart();
                navigate('/checkout');
              }}
            >
              Checkout on WhatsApp
            </button>
            <button type="button" className="btn btn-outline btn-full btn-sm" onClick={closeCart}>
              Continue Shopping
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
