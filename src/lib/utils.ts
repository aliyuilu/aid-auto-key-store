import type { BusinessSettings, Product, ProductImage } from '../types/db';

export function formatMoney(amount: number, currencySymbol = '₦'): string {
  return `${currencySymbol}${Number(amount || 0).toLocaleString('en-NG', {
    maximumFractionDigits: 2,
  })}`;
}

export function getDiscountPercent(price: number, previousPrice: number | null): number | null {
  if (previousPrice === null || previousPrice <= 0 || previousPrice <= price) {
    return null;
  }
  const pct = Math.round(((previousPrice - price) / previousPrice) * 100);
  return pct > 0 ? pct : null;
}

export function getPrimaryImage(images: ProductImage[] | null | undefined, fallbackAlt = ''): ProductImage {
  if (Array.isArray(images) && images.length > 0) {
    const primary = images.find((img) => img.is_primary && img.url);
    if (primary) return primary;
    const first = images.find((img) => img.url);
    if (first) return first;
  }
  return { url: '', alt: fallbackAlt, is_primary: true };
}

export function isProductAvailable(product: Pick<Product, 'in_stock' | 'stock_quantity'>): boolean {
  if (!product.in_stock) return false;
  if (product.stock_quantity !== null && product.stock_quantity <= 0) return false;
  return true;
}

export function getStockLabel(product: Pick<Product, 'in_stock' | 'stock_quantity'>): {
  text: string;
  tone: 'in' | 'low' | 'out';
} {
  if (!isProductAvailable(product)) {
    return { text: 'Out of stock', tone: 'out' };
  }
  if (product.stock_quantity !== null) {
    if (product.stock_quantity <= 3) {
      return { text: `Only ${product.stock_quantity} left`, tone: 'low' };
    }
    return { text: `${product.stock_quantity} in stock`, tone: 'in' };
  }
  return { text: 'In stock', tone: 'in' };
}

export function cleanPhoneDigits(raw: string): string {
  return (raw || '').replace(/\D/g, '');
}

export function buildWhatsAppUrl(whatsappNumber: string, text: string): string | null {
  const digits = cleanPhoneDigits(whatsappNumber);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function slugifyId(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function formatDateShort(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function makeFallbackSvg(label: string): string {
  const safe = String(label || 'PRODUCT IMAGE')
    .replace(/[<>&"']/g, '')
    .slice(0, 22)
    .toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><rect width="600" height="600" fill="#12151B"/><rect x="24" y="24" width="552" height="552" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1"/><path d="M300 220v160M220 300h160" stroke="rgba(0,87,255,0.45)" stroke-width="1.5"/><circle cx="300" cy="300" r="56" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="1.5"/><text x="300" y="420" text-anchor="middle" fill="#F5F7FA" font-family="sans-serif" font-size="14" font-weight="600" letter-spacing="3">${safe}</text><text x="300" y="446" text-anchor="middle" fill="rgba(245,247,250,0.45)" font-family="sans-serif" font-size="10" letter-spacing="2">IMAGE PENDING</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function getDisplayWhatsApp(settings: BusinessSettings | null): string {
  if (!settings) return '';
  if (settings.whatsapp_display.trim()) return settings.whatsapp_display.trim();
  const digits = cleanPhoneDigits(settings.whatsapp_number);
  return digits ? `+${digits}` : '';
}

export function resolveSiteOrigin(settings: BusinessSettings | null): string {
  const envUrl = (import.meta.env.VITE_SITE_URL || '').trim().replace(/\/$/, '');
  if (envUrl) return envUrl;
  const domain = settings?.website_url?.trim();
  if (domain) {
    return /^https?:\/\//i.test(domain) ? domain.replace(/\/$/, '') : `https://${domain.replace(/\/$/, '')}`;
  }
  return typeof window !== 'undefined' ? window.location.origin : 'https://aidautokeystore.com';
}

export function normalizeExternalUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '#';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function safeErrorMessage(err: unknown, fallback = 'An unexpected error occurred.'): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'object' && err !== null && 'message' in err) {
    const msg = String((err as { message: unknown }).message || '');
    if (msg) return msg;
  }
  return fallback;
}
