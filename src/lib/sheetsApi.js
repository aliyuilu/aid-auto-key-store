const API_URL = import.meta.env.VITE_SHEETS_API_URL;

export const isSheetsConfigured = Boolean(import.meta.env.VITE_SHEETS_API_URL);

function requireApiUrl() {
  if (!API_URL?.trim()) throw new Error('VITE_SHEETS_API_URL is not configured');
  return API_URL.trim();
}

async function readJson(response, method) {
  if (!response.ok) throw new Error(`Sheets API ${method} failed (${response.status})`);
  const json = await response.json();
  if (!json.ok) throw new Error(json.error || `Sheets API ${method} failed`);
  return json;
}

async function getJson(params = {}) {
  const url = new URL(requireApiUrl());
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) url.searchParams.set(key, String(value));
  });
  return readJson(await fetch(url.toString(), { method: 'GET' }), 'GET');
}

async function postJson(payload) {
  return readJson(
    await fetch(requireApiUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    }),
    'POST'
  );
}

export const sheetsApi = {
  getCatalogBundle: () => getJson(),
  getCategories: () => getJson({ action: 'categories' }).then((response) => response.data),
  getProducts: () => getJson({ action: 'products' }).then((response) => response.data),
  getBusinessSettings: () => getJson({ action: 'business_settings' }).then((response) => response.data),
  getBestSellingIds: (limit = 6) => getJson({ action: 'best_selling', limit }).then((response) => response.data),
  submitEnquiry: (data) => postJson({ action: 'submit_enquiry', data }),
  getEnquiries: (adminKey) => getJson({ action: 'enquiries', adminKey }).then((response) => response.data),
  upsertCategory: (data, adminKey) =>
    postJson({ action: 'upsert_category', data, adminKey }),
  deleteCategory: (id, adminKey) => postJson({ action: 'delete_category', id, adminKey }),
  upsertProduct: (data, adminKey) =>
    postJson({ action: 'upsert_product', data, adminKey }),
  deleteProduct: (id, adminKey) => postJson({ action: 'delete_product', id, adminKey }),
  updateBusinessSettings: (data, adminKey) =>
    postJson({ action: 'update_business_settings', data, adminKey }),
  updateEnquiryStatus: (id, status, adminKey) =>
    postJson({ action: 'update_enquiry_status', id, status, adminKey }),
};
