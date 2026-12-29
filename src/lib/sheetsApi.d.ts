import type { BusinessSettings, Category, EnquiryStatus, Product } from '../types/db';

interface SheetsResponse<T = unknown> {
  ok: boolean;
  data: T;
  error?: string;
  [key: string]: unknown;
}

export const isSheetsConfigured: boolean;

export const sheetsApi: {
  getCatalogBundle(): Promise<SheetsResponse>;
  getCategories(): Promise<unknown>;
  getProducts(): Promise<unknown>;
  getBusinessSettings(): Promise<unknown>;
  getBestSellingIds(limit?: number): Promise<unknown>;
  submitEnquiry(data: object): Promise<SheetsResponse>;
  getEnquiries(adminKey: string): Promise<unknown>;
  upsertCategory(data: Partial<Category>, adminKey: string): Promise<SheetsResponse>;
  deleteCategory(id: string, adminKey: string): Promise<SheetsResponse>;
  upsertProduct(data: Partial<Product>, adminKey: string): Promise<SheetsResponse>;
  deleteProduct(id: string, adminKey: string): Promise<SheetsResponse>;
  updateBusinessSettings(data: Partial<BusinessSettings>, adminKey: string): Promise<SheetsResponse>;
  updateEnquiryStatus(id: string, status: EnquiryStatus, adminKey: string): Promise<SheetsResponse>;
};
