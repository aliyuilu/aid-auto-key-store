import { useEffect } from 'react';
import { BrowserRouter, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { StoreProvider } from './context/StoreContext';
import { ToastProvider } from './context/ToastContext';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { DeliveryPage } from './pages/DeliveryPage';
import { ContactPage } from './pages/ContactPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { AdminGuard } from './admin/AdminGuard';
import { AdminLayout } from './admin/AdminLayout';
import { AdminLoginPage } from './admin/AdminLoginPage';
import { AdminOverviewPage } from './admin/AdminOverviewPage';
import { AdminProductsPage } from './admin/AdminProductsPage';
import { AdminProductEditorPage } from './admin/AdminProductEditorPage';
import { AdminCategoriesPage } from './admin/AdminCategoriesPage';
import { AdminEnquiriesPage } from './admin/AdminEnquiriesPage';
import { AdminSettingsPage } from './admin/AdminSettingsPage';

function LegacyHashRedirect() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const h = location.hash;
    if (!h) return;
    if (h === '#shop') navigate('/shop', { replace: true });
    else if (h === '#checkout') navigate('/checkout', { replace: true });
    else if (h === '#delivery') navigate('/delivery', { replace: true });
    else if (h === '#contact') navigate('/contact', { replace: true });
    else if (h === '#categories') {
      document.getElementById('section-categories')?.scrollIntoView({ behavior: 'smooth' });
    } else if (h === '#compatibility') {
      document.getElementById('section-compatibility')?.scrollIntoView({ behavior: 'smooth' });
    } else if (h.startsWith('#product-')) {
      navigate(`/product/${encodeURIComponent(h.slice(9))}`, { replace: true });
    }
  }, [location.hash, navigate]);

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo({ top: 0 });
    }
  }, [location.pathname, location.hash]);

  return null;
}

function StorefrontShell() {
  return (
    <>
      <LegacyHashRedirect />
      <Header />
      <main style={{ flex: 1 }}>
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
    </>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <StoreProvider>
            <Routes>
              {/* Public Storefront */}
              <Route element={<StorefrontShell />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/shop" element={<ShopPage />} />
                <Route path="/product/:id" element={<ProductDetailPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/delivery" element={<DeliveryPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>

              {/* Admin Auth */}
              <Route path="/admin/login" element={<AdminLoginPage />} />

              {/* Protected Admin Console */}
              <Route
                path="/admin"
                element={
                  <AdminGuard>
                    <AdminLayout />
                  </AdminGuard>
                }
              >
                <Route index element={<AdminOverviewPage />} />
                <Route path="products" element={<AdminProductsPage />} />
                <Route path="products/new" element={<AdminProductEditorPage />} />
                <Route path="products/:id" element={<AdminProductEditorPage />} />
                <Route path="categories" element={<AdminCategoriesPage />} />
                <Route path="enquiries" element={<AdminEnquiriesPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
              </Route>
            </Routes>
          </StoreProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
