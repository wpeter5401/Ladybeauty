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
  deliveryFee: {
    nairobi: number;
    other: number;
  };
  openai?: {
    apiKey?: string;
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
    enabled: !!process.env.OPENAI_API_KEY
  },
  deliveryFee: {
    nairobi: 300,
    other: 450
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY || ""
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
    const settingsMap = new Map<string, any>();
    (data || []).forEach((row: any) => {
      settingsMap.set(row.key, row.value);
    });
    // Merge with defaults
    return {
      ...defaultSettings,
      ...Object.fromEntries(settingsMap),
    };
  }

  async saveSettings(newSettings: Partial<Settings>): Promise<Settings> {
    console.log('[SettingsService] saveSettings called with:', newSettings);
    // Save each section as a separate key in the settings table
    const updates = [];
    for (const key of Object.keys(newSettings)) {
      console.log(`[SettingsService] Upserting key: ${key}, value:`, (newSettings as any)[key]);
      updates.push(
        supabase.from('settings').upsert({
          key,
          value: (newSettings as any)[key],
          updated_at: new Date().toISOString(),
        })
      );
    }
    const results = await Promise.all(updates);
    console.log('[SettingsService] Upsert results:', results);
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
    if (error || !data) return defaultSettings.openai?.apiKey || "";
    return data.value?.apiKey || "";
  }

  async updateOpenAIKey(newKey: string): Promise<Settings> {
    await supabase.from('settings').upsert({
      key: 'openai',
      value: { apiKey: newKey },
      updated_at: new Date().toISOString(),
    });
    return this.getSettings();
  }
}

export const settingsService = new SettingsService();
