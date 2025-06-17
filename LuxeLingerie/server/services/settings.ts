
import { promises as fs } from 'fs';
import path from 'path';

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
}

const SETTINGS_FILE = path.join(process.cwd(), 'settings.json');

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
  }
};

class SettingsService {
  private settings: Settings | null = null;

  async getSettings(): Promise<Settings> {
    if (this.settings) {
      return this.settings;
    }

    try {
      const settingsData = await fs.readFile(SETTINGS_FILE, 'utf-8');
      this.settings = { ...defaultSettings, ...JSON.parse(settingsData) };
    } catch (error) {
      // File doesn't exist or is invalid, use defaults
      this.settings = defaultSettings;
      await this.saveSettings(this.settings);
    }

    return this.settings;
  }

  async saveSettings(newSettings: Partial<Settings>): Promise<Settings> {
    const currentSettings = await this.getSettings();
    this.settings = {
      store: { ...currentSettings.store, ...newSettings.store },
      mpesa: { ...currentSettings.mpesa, ...newSettings.mpesa },
      assistant: { ...currentSettings.assistant, ...newSettings.assistant }
    };

    try {
      await fs.writeFile(SETTINGS_FILE, JSON.stringify(this.settings, null, 2));
    } catch (error) {
      console.error('Failed to save settings:', error);
      throw new Error('Failed to save settings');
    }

    return this.settings;
  }

  async updateMpesaSettings(mpesaSettings: Partial<Settings['mpesa']>): Promise<Settings> {
    return this.saveSettings({ mpesa: mpesaSettings });
  }

  async getMpesaSettings(): Promise<Settings['mpesa']> {
    const settings = await this.getSettings();
    return settings.mpesa;
  }
}

export const settingsService = new SettingsService();
