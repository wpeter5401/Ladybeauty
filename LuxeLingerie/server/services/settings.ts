import { supabase } from './supabase';

interface Settings {
  store: {
    name: string;
    description: string;
    contactEmail: string;
    contactPhone: string;
  };
  mpesa: {
    consumerKey: string;
    consumerSecret: string;
    businessShortCode: string;
    passkey: string;
    callbackUrl: string;
    enabled: boolean;
    environment: 'sandbox' | 'live';
  };
  assistant: {
    name: string;
    personality: string;
    enabled: boolean;
  };
  whatsappNumber?: string;
  socialLinks?: Record<string, string>;
  companyInfo?: Record<string, any>;
  deliveryFee: {
    nairobi: number;
    other: number;
  };
  manualPayment?: {
    enabled?: boolean;
    bankName?: string;
    accountName?: string;
    mpesaAccountName?: string;
    accountNumber?: string;
    mpesaPaybill?: string;
    mpesaTill?: string;
    mpesaPhone?: string;
    bankDetails?: string;
  };
  openai?: {
    apiKey?: string;
    provider?: string;
    model?: string;
  };
}

const defaultSettings: Settings = {
  store: {
    name: process.env.STORE_NAME || "Lady Beauty",
    description: process.env.STORE_DESCRIPTION || "Premium luxury lingerie collection for the modern woman",
    contactEmail: process.env.CONTACT_EMAIL || "hello@ladybeauty.com",
    contactPhone: process.env.CONTACT_PHONE || "+254 700 000 000"
  },
  mpesa: {
    consumerKey: process.env.MPESA_CONSUMER_KEY || '',
    consumerSecret: process.env.MPESA_CONSUMER_SECRET || '',
    businessShortCode: process.env.MPESA_BUSINESS_SHORT_CODE || '174379',
    passkey: process.env.MPESA_PASSKEY || '',
    callbackUrl: process.env.MPESA_CALLBACK_URL || `${process.env.BASE_URL || 'https://your-app.replit.dev'}/api/mpesa/callback`,
    enabled: false,
    environment: (process.env.MPESA_ENVIRONMENT as 'sandbox' | 'live') || 'sandbox'
  },
  assistant: {
    name: process.env.ASSISTANT_NAME || "Mrs.L",
    personality: process.env.ASSISTANT_PERSONALITY || "Sophisticated, helpful, and knowledgeable about luxury lingerie",
    enabled: !!process.env.AI_API_KEY
  },
  whatsappNumber: process.env.WHATSAPP_BUSINESS_NUMBER || "",
  socialLinks: undefined,
  companyInfo: undefined,
  deliveryFee: {
    nairobi: 300,
    other: 450
  },
  manualPayment: {
    enabled: true,
    bankName: '',
    accountName: '',
    accountNumber: '',
    mpesaPaybill: '',
    mpesaTill: '',
    mpesaPhone: '',
    bankDetails: ''
  },
  openai: {
    apiKey: process.env.AI_API_KEY || "",
    provider: process.env.AI_PROVIDER || "huggingface",
    model: process.env.AI_MODEL || "mistralai/Mistral-7B-Instruct-v0.2"
  },
};

class SettingsService {
  async getSettings(): Promise<Settings> {
    // Fetch all settings keys from Supabase
    const { data, error } = await supabase.from('settings').select('*');
    if (error) {
      console.error('Failed to fetch settings from Supabase:', error);
      // fallback to defaults
      return { ...defaultSettings };
    }
    const rows = data || [];
    if (rows.length === 0) return { ...defaultSettings };

    // key/value shape
    if (rows[0]?.key !== undefined) {
      const settingsMap = new Map<string, any>();
      rows.forEach((row: any) => settingsMap.set(row.key, row.value));
      return {
        ...defaultSettings,
        ...Object.fromEntries(settingsMap),
      };
    }

    // column shape (legacy)
    const row = rows[0] as any;
    return {
      ...defaultSettings,
      whatsappNumber: row.whatsappNumber || row.whatsapp_number || defaultSettings.whatsappNumber,
      socialLinks: row.socialLinks || row.social_links || defaultSettings.socialLinks,
      companyInfo: row.companyInfo || row.company_info || defaultSettings.companyInfo,
    };
  }

  async saveSettings(newSettings: Partial<Settings>): Promise<Settings> {
    console.log('[SettingsService] saveSettings called with:', newSettings);
    // Save each section as a separate row via a single upsert to avoid per-row conflicts
    const rows = Object.keys(newSettings).map((key) => ({
      key,
      value: (newSettings as any)[key],
      updated_at: new Date().toISOString(),
    }));

    console.log('[SettingsService] Upserting rows:', rows);
    const { data, error, status, statusText } = await supabase
      .from('settings')
      .upsert(rows, { onConflict: 'key' });

    if (error) {
      console.error('[SettingsService] Upsert error:', { status, statusText, error });
    }
    console.log('[SettingsService] Upsert data:', data);

    const finalSettings = await this.getSettings();
    console.log('[SettingsService] Final settings after save:', finalSettings);
    return finalSettings;
  }

  async updateMpesaSettings(mpesaSettings: Partial<Settings['mpesa']>): Promise<Settings> {
    const currentSettings = await this.getSettings();
    return this.saveSettings({ mpesa: { ...currentSettings.mpesa, ...mpesaSettings } });
  }

  async getMpesaSettings(): Promise<Settings['mpesa']> {
    const settings = await this.getSettings();
    return settings.mpesa;
  }

  async getOpenAIKey(): Promise<string> {
    const { data, error } = await supabase.from('settings').select('value').eq('key', 'openai').single();
    if (error || !data) return (defaultSettings.openai?.apiKey || "").trim();
    // Trim whitespace/newlines from stored key to avoid copy/paste artifacts
    return (data.value?.apiKey || "").trim();
  }

  async updateOpenAIKey(newKey: string): Promise<Settings> {
    await supabase.from('settings').upsert({
      key: 'openai',
      value: { apiKey: newKey },
      updated_at: new Date().toISOString(),
    }, { onConflict: 'key' });
    return this.getSettings();
  }

  async getAISettings(): Promise<{ apiKey: string; provider: string; model: string }> {
    // Priority: Database (if admin configured) > Environment Variables (default for deployment)
    const settings = await this.getSettings();
    const openai = settings.openai || {};
    
    const envProvider = process.env.AI_PROVIDER || "huggingface";
    const envModel = process.env.AI_MODEL || "mistralai/Mistral-7B-Instruct-v0.2";
    const envApiKey = process.env.AI_API_KEY || "";
    
    return {
      apiKey: (openai.apiKey ? openai.apiKey : envApiKey).trim(),
      provider: (openai.provider ? openai.provider : envProvider).trim(),
      model: (openai.model ? openai.model : envModel).trim(),
    };
  }

  async updateAISettings(update: { apiKey?: string; provider?: string; model?: string }): Promise<Settings> {
    const current = await this.getAISettings();
    const next = {
      // Trim incoming values to drop stray spaces/newlines from paste
      apiKey: (update.apiKey ?? current.apiKey).trim(),
      provider: (update.provider ?? current.provider).trim(),
      model: (update.model ?? current.model).trim(),
    };

    await supabase.from('settings').upsert({
      key: 'openai',
      value: next,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'key' });

    return this.getSettings();
  }
}

export const settingsService = new SettingsService();
