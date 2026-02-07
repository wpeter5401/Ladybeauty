import { getSupabaseAdmin } from '../db/supabase.js';

const defaultSettings = {
  store: {
    name: 'Lady Beauty',
    description: 'Premium luxury lingerie collection for the modern woman',
    contactEmail: 'hello@ladybeauty.com',
    contactPhone: '+254 700 000 000',
  },
  mpesa: {
    consumerKey: '',
    consumerSecret: '',
    businessShortCode: '174379',
    passkey: '',
    callbackUrl: '',
    enabled: false,
    environment: 'sandbox',
  },
  assistant: {
    name: 'Mrs.L',
    personality: 'Sophisticated, helpful, and knowledgeable about luxury lingerie',
    enabled: false,
  },
  deliveryFee: {
    nairobi: 300,
    other: 450,
  },
  manualPayment: {
    enabled: true,
    bankName: '',
    accountName: '',
    mpesaAccountName: '',
    accountNumber: '',
    mpesaPaybill: '',
    mpesaTill: '',
    mpesaPhone: '',
    bankDetails: '',
  },
  whatsappNumber: '',
};

class SettingsService {
  constructor() {
    this.supabase = getSupabaseAdmin();
  }

  async usesKeyValueSchema() {
    const { data, error } = await this.supabase.from('settings').select('key').limit(1);
    if (error && error.code === '42703') return false;
    if (error) {
      console.error('Settings schema probe failed, assuming key/value shape:', error);
      return true;
    }
    if (!data || data.length === 0) return true;
    return data.some(row => row.key !== undefined && row.key !== null);
  }

  mapColumnShape(row) {
    const companyInfo = row.companyInfo ?? row.company_info ?? {};
    const storeSource = companyInfo.store ?? companyInfo;
    const mpesaSource = companyInfo.mpesa ?? companyInfo.mpesaSettings ?? {};
    const deliveryFeeSource = companyInfo.deliveryFee ?? companyInfo.delivery_fee ?? {};
    const manualPaymentSource = companyInfo.manualPayment ?? companyInfo.manual_payment ?? {};

    const manualPayment = {
      ...defaultSettings.manualPayment,
      ...manualPaymentSource,
      mpesaPaybill: row.mpesaPaybill ?? row.mpesa_paybill ?? manualPaymentSource.mpesaPaybill ?? manualPaymentSource.mpesa_paybill ?? defaultSettings.manualPayment.mpesaPaybill,
      mpesaTill: row.mpesaTill ?? row.mpesa_till ?? manualPaymentSource.mpesaTill ?? manualPaymentSource.mpesa_till ?? defaultSettings.manualPayment.mpesaTill,
      mpesaPhone: row.mpesaPhone ?? row.mpesa_phone ?? manualPaymentSource.mpesaPhone ?? manualPaymentSource.mpesa_phone ?? defaultSettings.manualPayment.mpesaPhone,
      bankName: manualPaymentSource.bankName ?? manualPaymentSource.bank_name ?? defaultSettings.manualPayment.bankName,
      accountName: manualPaymentSource.accountName ?? manualPaymentSource.account_name ?? manualPaymentSource.mpesaAccountName ?? manualPaymentSource.mpesa_account_name ?? defaultSettings.manualPayment.accountName,
      mpesaAccountName: manualPaymentSource.mpesaAccountName ?? manualPaymentSource.mpesa_account_name ?? manualPaymentSource.accountName ?? manualPaymentSource.account_name ?? defaultSettings.manualPayment.mpesaAccountName,
      accountNumber: manualPaymentSource.accountNumber ?? manualPaymentSource.account_number ?? defaultSettings.manualPayment.accountNumber,
      bankDetails: manualPaymentSource.bankDetails ?? manualPaymentSource.bank_details ?? defaultSettings.manualPayment.bankDetails,
      enabled: manualPaymentSource.enabled ?? defaultSettings.manualPayment.enabled,
    };

    const store = {
      ...defaultSettings.store,
      name: storeSource.name ?? defaultSettings.store.name,
      description: storeSource.description ?? defaultSettings.store.description,
      contactEmail: storeSource.contactEmail ?? storeSource.email ?? defaultSettings.store.contactEmail,
      contactPhone: storeSource.contactPhone ?? storeSource.phone ?? defaultSettings.store.contactPhone,
    };

    const mpesa = { ...defaultSettings.mpesa, ...mpesaSource };
    const deliveryFee = { ...defaultSettings.deliveryFee, ...deliveryFeeSource };

    return {
      ...defaultSettings,
      store,
      mpesa,
      deliveryFee,
      manualPayment,
      whatsappNumber: row.whatsappNumber ?? row.whatsapp_number ?? defaultSettings.whatsappNumber,
      socialLinks: row.socialLinks ?? row.social_links ?? companyInfo.socialLinks ?? companyInfo.social_links ?? defaultSettings.socialLinks,
      companyInfo,
    };
  }

  async getSettings() {
    try {
      const { data, error } = await this.supabase.from('settings').select('*');
      if (error) {
        console.error('Failed to fetch settings:', error);
        return { ...defaultSettings };
      }
      const rows = data || [];
      if (rows.length === 0) return { ...defaultSettings };
      const keyValueRows = rows.filter(row => row?.key !== undefined);
      if (keyValueRows.length > 0) {
        const settingsMap = new Map();
        keyValueRows.forEach(row => settingsMap.set(row.key, row.value));
        return { ...defaultSettings, ...Object.fromEntries(settingsMap) };
      }
      const row = rows[0];
      return this.mapColumnShape(row);
    } catch (error) {
      console.error('Error in getSettings:', error);
      return { ...defaultSettings };
    }
  }

  async saveSettings(newSettings) {
    const isKeyValue = await this.usesKeyValueSchema();
    const normalizedSettings = { ...defaultSettings, ...newSettings };

    if (isKeyValue) {
      const entries = Object.entries(normalizedSettings).map(([key, value]) => ({ key, value }));
      const { data, error } = await this.supabase.from('settings').upsert(entries, { onConflict: 'key' });
      if (error) {
        console.error('Failed to save settings (kv):', error);
        throw error;
      }
      return normalizedSettings;
    }

    const { store, mpesa, deliveryFee, manualPayment, whatsappNumber, socialLinks, companyInfo } = normalizedSettings;
    const payload = {
      company_info: companyInfo || {},
      whatsapp_number: whatsappNumber,
      social_links: socialLinks,
      store,
      mpesa,
      delivery_fee: deliveryFee,
      manual_payment: manualPayment,
      mpesa_paybill: manualPayment?.mpesaPaybill,
      mpesa_till: manualPayment?.mpesaTill,
      mpesa_phone: manualPayment?.mpesaPhone,
    };

    const { data, error } = await this.supabase.from('settings').upsert(payload).select().single();
    if (error) {
      console.error('Failed to save settings (columns):', error);
      throw error;
    }

    return normalizedSettings;
  }

  async getAISettings() {
    try {
      const { data, error } = await this.supabase.from('ai_settings').select('*').maybeSingle?.() ?? await this.supabase.from('ai_settings').select('*').single();
      if (error && (error.code !== 'PGRST116' && error.code !== 'PGRST123')) {
        console.error('Failed to fetch AI settings:', error);
      }
      if (!data) return {};
      return data;
    } catch (error) {
      console.error('Error in getAISettings:', error);
      return {};
    }
  }
}

export const settingsService = new SettingsService();
export { SettingsService };
export default { settingsService, SettingsService };
