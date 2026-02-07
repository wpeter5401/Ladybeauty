import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Product, Banner, Order } from "@shared/schema";

/**
 * Product Service - Handles all product API calls
 */
export const productService = {
  async fetchProducts() {
    const response = await apiRequest("GET", "/api/products");
    return response.json();
  },

  async createProduct(data: any) {
    const response = await apiRequest("POST", "/api/products", data, true);
    return response.json();
  },

  async updateProduct(id: number, data: any) {
    const response = await apiRequest("PUT", `/api/products/${id}`, data, true);
    return response.json();
  },

  async deleteProduct(id: number) {
    const response = await apiRequest("DELETE", `/api/products/${id}`, undefined, true);
    return response.json();
  },

  invalidateProducts() {
    queryClient.invalidateQueries({ queryKey: ["/api/products"] });
  }
};

/**
 * Banner Service - Handles all banner API calls
 */
export const bannerService = {
  async fetchBanners() {
    const response = await apiRequest("GET", "/api/banners");
    return response.json();
  },

  async createBanner(data: any) {
    const response = await apiRequest("POST", "/api/banners", data, true);
    return response.json();
  },

  async updateBanner(id: number, data: any) {
    const response = await apiRequest("PUT", `/api/banners/${id}`, data, true);
    return response.json();
  },

  async deleteBanner(id: number) {
    const response = await apiRequest("DELETE", `/api/banners/${id}`, undefined, true);
    return response.json();
  },

  invalidateBanners() {
    queryClient.invalidateQueries({ queryKey: ["/api/banners"] });
  }
};

/**
 * Settings Service - Handles all settings API calls
 */
export const settingsService = {
  async fetchSettings() {
    const response = await apiRequest("GET", "/api/settings");
    return response.json();
  },

  async updateSettings(data: any) {
    const response = await apiRequest("PUT", "/api/settings", data, true);
    return response.json();
  },

  invalidateSettings() {
    queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
  }
};

/**
 * Orders Service - Handles all order API calls
 */
export const ordersService = {
  async fetchOrders() {
    const response = await apiRequest("GET", "/api/admin/orders", undefined, true);
    return response.json();
  },

  async getOrderById(id: number) {
    const response = await apiRequest("GET", `/api/orders/${id}`);
    return response.json();
  },

  async updateOrderStatus(id: number, status: string) {
    const response = await apiRequest("PUT", `/api/admin/orders/${id}`, { status }, true);
    return response.json();
  },

  async reconcileManualPayment(id: number, payload: { payment_status?: string; mpesa_receipt_number?: string; notes?: string }) {
    const response = await apiRequest("PUT", `/api/admin/orders/${id}`, payload, true);
    return response.json();
  },

  invalidateOrders() {
    queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
  }
};

/**
 * Admin Settings Service - Handles AI and admin-specific settings
 */
export const adminSettingsService = {
  async fetchAdminSettings() {
    const response = await apiRequest("GET", "/api/admin/settings", undefined, true);
    return response.json();
  },

  async updateOpenAIKey(apiKey: string) {
    const response = await apiRequest("POST", "/api/admin/openai-key", { apiKey }, true);
    return response.json();
  },

  async updateAISettings(settings: { newKey?: string; provider?: string; model?: string }) {
    const response = await apiRequest("POST", "/api/admin/openai-key", settings, true);
    return response.json();
  },

  async fetchAISettings() {
    const response = await apiRequest("GET", "/api/admin/openai-key", undefined, true);
    return response.json();
  },

  invalidateAdminSettings() {
    queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] });
  }
};
