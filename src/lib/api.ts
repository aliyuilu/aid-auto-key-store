import { sheetsApi } from './sheetsApi.js';
import type {
  BestSellerRow,
  BusinessSettings,
  Category,
  Enquiry,
  EnquiryStatus,
  Product,
} from '../types/db';

export interface SubmitEnquiryPayload {
  enquiry_type: 'order' | 'compatibility' | 'contact';
  customer_name?: string;
  customer_phone?: string;
  country?: string;
  state_region?: string;
  city?: string;
  address?: string;
  vehicle_info?: string;
  notes?: string;
  items?: Array<{ product_id: string; qty: number }>;
}

export type ProductInput = Omit<Product, 'created_at' | 'updated_at'>;
export type CategoryInput = Omit<Category, 'created_at' | 'updated_at'>;
export type SettingsPatch = Omit<BusinessSettings, 'id' | 'updated_at'>;

type JsonRecord = Record<string, unknown>;

function record(value: unknown): JsonRecord {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as JsonRecord : {};
}

function unwrap(value: unknown): unknown {
  const outer = record(value);
  return outer.data !== undefined ? outer.data : value;
}

function parseArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || !value.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    return value.split(/\r?\n/).map((part) => part.trim()).filter(Boolean);
  }
  return [];
}

function text(value: unknown, fallback = ''): string {
  return value === undefined || value === null ? fallback : String(value);
}

function number(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function nullableNumber(value: unknown): number | null {
  return value === undefined || value === null || value === '' ? null : number(value);
}

function boolean(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    if (/^(true|1|yes)$/i.test(value.trim())) return true;
    if (/^(false|0|no|)$/i.test(value.trim())) return false;
  }
  return fallback;
}

function normalizeCategory(value: unknown): Category {
  const raw = record(value);
  return {
    id: text(raw.id),
    name: text(raw.name),
    description: text(raw.description),
    image_url: text(raw.image_url),
    image_storage_path: raw.image_storage_path ? text(raw.image_storage_path) : null,
    is_visible: boolean(raw.is_visible, true),
    sort_order: number(raw.sort_order),
    created_at: text(raw.created_at),
    updated_at: text(raw.updated_at),
  };
}

function normalizeProduct(value: unknown): Product {
  const raw = record(value);
  const images = parseArray(raw.images).map((entry, index) => {
    if (typeof entry === 'string') {
      return { url: entry, alt: text(raw.name), is_primary: index === 0 };
    }
    const image = record(entry);
    return {
      url: text(image.url),
      alt: text(image.alt, text(raw.name)),
      is_primary: boolean(image.is_primary, index === 0),
      ...(image.storage_path ? { storage_path: text(image.storage_path) } : {}),
    };
  });
  const specifications = parseArray(raw.specifications).map((entry) => {
    const specification = record(entry);
    return { label: text(specification.label), value: text(specification.value) };
  });

  return {
    id: text(raw.id),
    sku: text(raw.sku),
    category_id: text(raw.category_id),
    name: text(raw.name),
    brand: text(raw.brand),
    product_type: text(raw.product_type),
    description: text(raw.description),
    price: number(raw.price),
    previous_price: nullableNumber(raw.previous_price),
    images,
    features: parseArray(raw.features).map((feature) => text(feature)),
    specifications,
    compatibility_info: text(raw.compatibility_info),
    stock_quantity: nullableNumber(raw.stock_quantity),
    in_stock: boolean(raw.in_stock, true),
    is_published: boolean(raw.is_published, true),
    is_featured: boolean(raw.is_featured),
    tag: text(raw.tag),
    tags: parseArray(raw.tags).flatMap((tag) => text(tag).split(',')).map((tag) => tag.trim()).filter(Boolean),
    seo_title: text(raw.seo_title),
    seo_description: text(raw.seo_description),
    created_at: text(raw.created_at),
    updated_at: text(raw.updated_at),
  };
}

function normalizeSettings(value: unknown): BusinessSettings | null {
  const unwrapped = unwrap(value);
  const outer = record(unwrapped);
  const settings = outer.settings ?? outer.business_settings;
  const raw = Array.isArray(unwrapped)
    ? record(unwrapped[0])
    : settings !== undefined
      ? record(Array.isArray(settings) ? settings[0] : settings)
      : outer;
  if (!Object.keys(raw).length) return null;
  return {
    id: number(raw.id, 1),
    business_name: text(raw.business_name),
    whatsapp_number: text(raw.whatsapp_number),
    whatsapp_display: text(raw.whatsapp_display),
    email: text(raw.email),
    location: text(raw.location),
    website_url: text(raw.website_url),
    currency_symbol: text(raw.currency_symbol, '₦'),
    currency_code: text(raw.currency_code, 'NGN'),
    hero_eyebrow: text(raw.hero_eyebrow),
    hero_headline: text(raw.hero_headline),
    hero_description: text(raw.hero_description),
    hero_image_url: text(raw.hero_image_url),
    hero_image_storage_path: raw.hero_image_storage_path ? text(raw.hero_image_storage_path) : null,
    delivery_info: text(raw.delivery_info),
    payment_info: text(raw.payment_info),
    contact_intro: text(raw.contact_intro),
    delivery_countries: parseArray(raw.delivery_countries).map((country) => text(country)),
    updated_at: text(raw.updated_at),
  };
}

function normalizeEnquiry(value: unknown): Enquiry {
  const raw = record(value);
  const items = parseArray(raw.items).map((entry) => {
    const item = record(entry);
    return {
      product_id: text(item.product_id),
      name: text(item.name),
      sku: text(item.sku),
      qty: number(item.qty),
      unit_price: number(item.unit_price),
    };
  });
  return {
    id: text(raw.id),
    ref_code: text(raw.ref_code),
    enquiry_type: text(raw.enquiry_type, 'contact') as Enquiry['enquiry_type'],
    status: text(raw.status, 'pending_whatsapp') as EnquiryStatus,
    customer_name: text(raw.customer_name),
    customer_phone: text(raw.customer_phone),
    country: text(raw.country),
    state_region: text(raw.state_region),
    city: text(raw.city),
    address: text(raw.address),
    vehicle_info: text(raw.vehicle_info),
    notes: text(raw.notes),
    items,
    subtotal: number(raw.subtotal),
    created_at: text(raw.created_at),
    updated_at: text(raw.updated_at),
  };
}

function adminKey(): string {
  const key = window.sessionStorage.getItem('aid_admin_key');
  if (!key) throw new Error('Enter the admin passcode to use the admin panel.');
  return key;
}

function arrayData(value: unknown): unknown[] {
  const data = unwrap(value);
  if (Array.isArray(data)) return data;
  const nested = record(data);
  for (const key of ['categories', 'products', 'enquiries', 'bestSelling', 'best_selling']) {
    if (Array.isArray(nested[key])) return nested[key] as unknown[];
  }
  return [];
}

export async function fetchPublicStorefront(): Promise<{
  settings: BusinessSettings | null;
  categories: Category[];
  products: Product[];
  bestSellers: BestSellerRow[];
}> {
  const [settingsResponse, categoriesResponse, productsResponse, bestResponse] = await Promise.all([
    sheetsApi.getBusinessSettings(),
    sheetsApi.getCategories(),
    sheetsApi.getProducts(),
    sheetsApi.getBestSellingIds(4),
  ]);
  return {
    settings: normalizeSettings(settingsResponse),
    categories: arrayData(categoriesResponse).map(normalizeCategory).filter((category) => category.is_visible),
    products: arrayData(productsResponse).map(normalizeProduct).filter((product) => product.is_published),
    bestSellers: arrayData(bestResponse).map((entry) => {
      const row = record(entry);
      return {
        product_id: text(row.product_id ?? row.id ?? entry),
        units_sold: number(row.units_sold),
      };
    }),
  };
}

export async function submitEnquiry(payload: SubmitEnquiryPayload): Promise<{
  ref_code: string;
  subtotal: number;
  created_at: string;
}> {
  const response = await sheetsApi.submitEnquiry(payload);
  const data = record(unwrap(response));
  return {
    ref_code: text(data.ref_code),
    subtotal: number(data.subtotal),
    created_at: text(data.created_at),
  };
}

export async function adminFetchAllProducts(): Promise<Product[]> {
  return arrayData(await sheetsApi.getProducts()).map(normalizeProduct);
}

export async function adminFetchProductById(id: string): Promise<Product | null> {
  return (await adminFetchAllProducts()).find((product) => product.id === id) || null;
}

export async function adminCreateProduct(input: ProductInput): Promise<Product> {
  const response = await sheetsApi.upsertProduct(input, adminKey());
  return normalizeProduct({ ...input, ...record(unwrap(response)) });
}

export async function adminUpdateProduct(id: string, patch: Partial<ProductInput>): Promise<Product> {
  const current = await adminFetchProductById(id);
  if (!current) throw new Error('Product not found.');
  const updated = { ...current, ...patch, id };
  const response = await sheetsApi.upsertProduct(updated, adminKey());
  return normalizeProduct({ ...updated, ...record(unwrap(response)) });
}

export async function adminDeleteProduct(id: string): Promise<void> {
  await sheetsApi.deleteProduct(id, adminKey());
}

export async function adminBulkUpdateProducts(ids: string[], patch: Partial<ProductInput>): Promise<void> {
  const products = await adminFetchAllProducts();
  await Promise.all(
    products.filter((product) => ids.includes(product.id)).map((product) =>
      sheetsApi.upsertProduct({ ...product, ...patch }, adminKey())
    )
  );
}

export async function adminBulkDeleteProducts(ids: string[]): Promise<void> {
  await Promise.all(ids.map((id) => sheetsApi.deleteProduct(id, adminKey())));
}

export async function adminFetchAllCategories(): Promise<Category[]> {
  return arrayData(await sheetsApi.getCategories()).map(normalizeCategory);
}

export async function adminUpsertCategory(input: CategoryInput, _isNew: boolean): Promise<Category> {
  const response = await sheetsApi.upsertCategory(input, adminKey());
  return normalizeCategory({ ...input, ...record(unwrap(response)) });
}

export async function adminDeleteCategory(id: string): Promise<void> {
  await sheetsApi.deleteCategory(id, adminKey());
}

export async function adminFetchEnquiries(): Promise<Enquiry[]> {
  return arrayData(await sheetsApi.getEnquiries(adminKey())).map(normalizeEnquiry);
}

export async function adminUpdateEnquiryStatus(id: string, status: EnquiryStatus): Promise<void> {
  await sheetsApi.updateEnquiryStatus(id, status, adminKey());
}

export async function adminFetchSettings(): Promise<BusinessSettings | null> {
  return normalizeSettings(await sheetsApi.getBusinessSettings());
}

export async function adminSaveSettings(patch: SettingsPatch): Promise<BusinessSettings> {
  const response = await sheetsApi.updateBusinessSettings(patch, adminKey());
  return normalizeSettings({ ...patch, ...record(unwrap(response)), id: 1, updated_at: '' }) as BusinessSettings;
}
