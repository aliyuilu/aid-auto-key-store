export interface ProductImage {
  url: string;
  alt: string;
  is_primary: boolean;
  storage_path?: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  image_url: string;
  image_storage_path: string | null;
  is_visible: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  sku: string;
  category_id: string;
  name: string;
  brand: string;
  product_type: string;
  description: string;
  price: number;
  previous_price: number | null;
  images: ProductImage[];
  features: string[];
  specifications: ProductSpec[];
  compatibility_info: string;
  stock_quantity: number | null;
  in_stock: boolean;
  is_published: boolean;
  is_featured: boolean;
  tag: string;
  tags: string[];
  seo_title: string;
  seo_description: string;
  created_at: string;
  updated_at: string;
}

export interface BusinessSettings {
  id: number;
  business_name: string;
  whatsapp_number: string;
  whatsapp_display: string;
  email: string;
  location: string;
  website_url: string;
  currency_symbol: string;
  currency_code: string;
  hero_eyebrow: string;
  hero_headline: string;
  hero_description: string;
  hero_image_url: string;
  hero_image_storage_path: string | null;
  delivery_info: string;
  payment_info: string;
  contact_intro: string;
  delivery_countries: string[];
  updated_at: string;
}

export type EnquiryType = 'order' | 'compatibility' | 'contact';
export type EnquiryStatus = 'pending_whatsapp' | 'confirmed' | 'dispatched' | 'completed' | 'cancelled';

export interface EnquiryItem {
  product_id: string;
  name: string;
  sku: string;
  qty: number;
  unit_price: number;
}

export interface Enquiry {
  id: string;
  ref_code: string;
  enquiry_type: EnquiryType;
  status: EnquiryStatus;
  customer_name: string;
  customer_phone: string;
  country: string;
  state_region: string;
  city: string;
  address: string;
  vehicle_info: string;
  notes: string;
  items: EnquiryItem[];
  subtotal: number;
  created_at: string;
  updated_at: string;
}

export interface AdminUser {
  user_id: string;
  email: string;
  role: 'super_admin' | 'admin';
  created_at: string;
}

export interface CartItem {
  id: string;
  qty: number;
}

export interface BestSellerRow {
  product_id: string;
  units_sold: number;
}
