import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { fetchPublicStorefront } from '../lib/api';
import { isSheetsConfigured } from '../lib/sheetsApi.js';
import { isProductAvailable, safeErrorMessage } from '../lib/utils';
import type { BestSellerRow, BusinessSettings, CartItem, Category, Product } from '../types/db';
import { useToast } from './ToastContext';

// Preserves original site's localStorage cart key so existing customers keep items
const CART_KEY = 'aid_mk3_cart_v1';

interface StoreContextValue {
  configured: boolean;
  loading: boolean;
  error: string | null;
  settings: BusinessSettings | null;
  categories: Category[];
  products: Product[];
  bestSellers: BestSellerRow[];
  refresh: () => Promise<void>;
  getCategoryName: (id: string) => string;
  getProductById: (id: string) => Product | undefined;

  // Cart state
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (productId: string, qty?: number) => void;
  setCartQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function readStoredCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((i): i is CartItem => Boolean(i && typeof i.id === 'string' && typeof i.qty === 'number' && i.qty > 0))
      .map((i) => ({ id: i.id, qty: Math.floor(i.qty) }));
  } catch {
    return [];
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { notify } = useToast();
  const [loading, setLoading] = useState<boolean>(isSheetsConfigured);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<BestSellerRow[]>([]);
  const [cart, setCart] = useState<CartItem[]>(() => readStoredCart());
  const [cartOpen, setCartOpen] = useState(false);

  const persistCart = useCallback((next: CartItem[]) => {
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!isSheetsConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPublicStorefront();
      setSettings(data.settings);
      setCategories(data.categories);
      setProducts(data.products);
      setBestSellers(data.bestSellers);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to load store data from Google Sheets.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Keep cart synced with valid published product IDs once products load
  useEffect(() => {
    if (loading || products.length === 0) return;
    setCart((prev) => {
      const valid = prev
        .map((item) => {
          const p = products.find((x) => x.id === item.id);
          if (!p) return null;
          if (p.stock_quantity !== null && p.stock_quantity > 0 && item.qty > p.stock_quantity) {
            return { ...item, qty: p.stock_quantity };
          }
          return item;
        })
        .filter((x): x is CartItem => x !== null);
      if (valid.length !== prev.length || valid.some((v, idx) => v.qty !== prev[idx]?.qty)) {
        persistCart(valid);
        return valid;
      }
      return prev;
    });
  }, [loading, products, persistCart]);

  const getCategoryName = useCallback(
    (id: string) => categories.find((c) => c.id === id)?.name || '',
    [categories]
  );

  const getProductById = useCallback(
    (id: string) => products.find((p) => p.id === id),
    [products]
  );

  const addToCart = useCallback(
    (productId: string, qty = 1) => {
      const product = products.find((p) => p.id === productId);
      if (!product || !isProductAvailable(product)) {
        notify('This item is currently out of stock.', 'error');
        return;
      }
      setCart((prev) => {
        const existing = prev.find((i) => i.id === productId);
        const maxQty = product.stock_quantity !== null ? product.stock_quantity : 999;
        const nextQty = Math.min(maxQty, (existing?.qty || 0) + Math.max(1, Math.floor(qty)));
        const next = existing
          ? prev.map((i) => (i.id === productId ? { ...i, qty: nextQty } : i))
          : [...prev, { id: productId, qty: nextQty }];
        persistCart(next);
        return next;
      });
      notify(`Added "${product.name}" to cart.`, 'success');
    },
    [products, persistCart, notify]
  );

  const setCartQty = useCallback(
    (productId: string, qty: number) => {
      const product = products.find((p) => p.id === productId);
      setCart((prev) => {
        const next = qty <= 0
          ? prev.filter((i) => i.id !== productId)
          : prev.map((i) => {
              if (i.id !== productId) return i;
              const maxQty = product?.stock_quantity !== null && product?.stock_quantity !== undefined ? product.stock_quantity : 999;
              return { ...i, qty: Math.min(Math.max(1, maxQty), Math.floor(qty)) };
            });
        persistCart(next);
        return next;
      });
    },
    [products, persistCart]
  );

  const removeFromCart = useCallback(
    (productId: string) => {
      setCart((prev) => {
        const next = prev.filter((i) => i.id !== productId);
        persistCart(next);
        return next;
      });
    },
    [persistCart]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    persistCart([]);
  }, [persistCart]);

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.qty, 0), [cart]);
  const cartSubtotal = useMemo(
    () =>
      cart.reduce((sum, i) => {
        const p = products.find((x) => x.id === i.id);
        return sum + (p ? p.price * i.qty : 0);
      }, 0),
    [cart, products]
  );

  return (
    <StoreContext.Provider
      value={{
        configured: isSheetsConfigured,
        loading,
        error,
        settings,
        categories,
        products,
        bestSellers,
        refresh,
        getCategoryName,
        getProductById,
        cart,
        cartCount,
        cartSubtotal,
        cartOpen,
        openCart: () => setCartOpen(true),
        closeCart: () => setCartOpen(false),
        addToCart,
        setCartQty,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
