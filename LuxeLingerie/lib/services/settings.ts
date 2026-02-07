import { getSupabaseAdmin } from '../db/supabase';

interface Settings {
  store?: {
    name: string;
    description: string;
    contactEmail: string;
    contactPhone: string;
  };
  mpesa?: {
    consumerKey: string;
    consumerSecret: string;
    businessShortCode: string;
    passkey: string;
    callbackUrl: string;
    enabled: boolean;
    environment: 'sandbox' | 'live';
  };
  assistant?: {
    name: string;
    personality: string;
    enabled: boolean;
  };
  deliveryFee?: {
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
  whatsappNumber?: string;
  socialLinks?: any;
  companyInfo?: any;
}

const defaultSettings: Settings = {
  store: {
    name: "Lady Beauty",
    description: "Premium luxury lingerie collection for the modern woman",
    contactEmail: "hello@ladybeauty.com",
    contactPhone: "+254 700 000 000"
  },
  mpesa: {
    consumerKey: '',
    consumerSecret: '',
    businessShortCode: '174379',
    passkey: '',
    callbackUrl: '',
    enabled: false,
    environment: 'sandbox'
  },
  assistant: {
    name: "Mrs.L",
    personality: "Sophisticated, helpful, and knowledgeable about luxury lingerie",
    enabled: false
  },
  deliveryFee: {
    nairobi: 300,
    other: 450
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
    bankDetails: ''
  },
  whatsappNumber: ''
};

export class SettingsService {
  private supabase = getSupabaseAdmin();

  // Detect whether the table uses the key/value schema (key, value) or the legacy column schema
  private async usesKeyValueSchema(): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('settings')
      .select('key')
      .limit(1);

    // If the column doesn't exist, Postgres returns 42703
    if (error && (error as any)?.code === '42703') {
      return false;
    }

    if (error) {
      console.error('Settings schema probe failed, assuming key/value shape:', error);
      return true;
    }

    if (!data || data.length === 0) return true;
    return data.some((row: any) => row.key !== undefined && row.key !== null);
  }

  private mapColumnShape(row: any): Settings {
    const companyInfo = row.companyInfo ?? row.company_info ?? {};
    const storeSource = companyInfo.store ?? companyInfo;
    const mpesaSource = companyInfo.mpesa ?? companyInfo.mpesaSettings ?? {};
    const deliveryFeeSource = companyInfo.deliveryFee ?? companyInfo.delivery_fee ?? {};
    const manualPaymentSource = companyInfo.manualPayment ?? companyInfo.manual_payment ?? {};

    const manualPayment = {
      ...defaultSettings.manualPayment,
      ...manualPaymentSource,
      mpesaPaybill: row.mpesaPaybill ?? row.mpesa_paybill ?? manualPaymentSource.mpesaPaybill ?? manualPaymentSource.mpesa_paybill ?? defaultSettings.manualPayment?.mpesaPaybill,
      mpesaTill: row.mpesaTill ?? row.mpesa_till ?? manualPaymentSource.mpesaTill ?? manualPaymentSource.mpesa_till ?? defaultSettings.manualPayment?.mpesaTill,
      mpesaPhone: row.mpesaPhone ?? row.mpesa_phone ?? manualPaymentSource.mpesaPhone ?? manualPaymentSource.mpesa_phone ?? defaultSettings.manualPayment?.mpesaPhone,
      bankName: manualPaymentSource.bankName ?? manualPaymentSource.bank_name ?? defaultSettings.manualPayment?.bankName,
      accountName: manualPaymentSource.accountName ?? manualPaymentSource.account_name ?? manualPaymentSource.mpesaAccountName ?? manualPaymentSource.mpesa_account_name ?? defaultSettings.manualPayment?.accountName,
      mpesaAccountName: manualPaymentSource.mpesaAccountName ?? manualPaymentSource.mpesa_account_name ?? manualPaymentSource.accountName ?? manualPaymentSource.account_name ?? defaultSettings.manualPayment?.mpesaAccountName,
      accountNumber: manualPaymentSource.accountNumber ?? manualPaymentSource.account_number ?? defaultSettings.manualPayment?.accountNumber,
      bankDetails: manualPaymentSource.bankDetails ?? manualPaymentSource.bank_details ?? defaultSettings.manualPayment?.bankDetails,
      enabled: manualPaymentSource.enabled ?? defaultSettings.manualPayment?.enabled,
    };

    const store = {
      ...defaultSettings.store,
      name: storeSource.name ?? defaultSettings.store?.name,
      description: storeSource.description ?? defaultSettings.store?.description,
      contactEmail: storeSource.contactEmail ?? storeSource.email ?? defaultSettings.store?.contactEmail,
      contactPhone: storeSource.contactPhone ?? storeSource.phone ?? defaultSettings.store?.contactPhone,
    };

    const mpesa = {
      ...defaultSettings.mpesa,
      ...mpesaSource,
    };

    const deliveryFee = {
      ...defaultSettings.deliveryFee,
      ...deliveryFeeSource,
    };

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

  async getSettings(): Promise<Settings> {
    try {
      const { data, error } = await this.supabase
        .from('settings')
        .select('*');

      if (error) {
        console.error('Failed to fetch settings:', error);
        return { ...defaultSettings };
      }

      // Support both key/value shape (key, value) and column shape (whatsapp_number, social_links, company_info)
      const rows = data || [];
      if (rows.length === 0) return { ...defaultSettings };

      const keyValueRows = rows.filter((row: any) => row?.key !== undefined);

      // key/value shape
      if (keyValueRows.length > 0) {
        const settingsMap = new Map<string, any>();
        keyValueRows.forEach((row: any) => settingsMap.set(row.key, row.value));
        return {
          ...defaultSettings,
          ...Object.fromEntries(settingsMap),
        };
      }

      // column shape
      const row = rows[0] as any;
      return this.mapColumnShape(row);
    } catch (error) {
      console.error('Error in getSettings:', error);
      return { ...defaultSettings };
    }
  }

  async saveSettings(newSettings: Partial<Settings>): Promise<Settings> {
    const isKeyValue = await this.usesKeyValueSchema();

    if (isKeyValue) {
      const rows = Object.keys(newSettings).map((key) => ({
        key,
        value: (newSettings as any)[key],
        updated_at: new Date().toISOString(),
      }));

      const { error } = await this.supabase.from('settings').upsert(rows, { onConflict: 'key' });
      if (error) {
        console.error('[settingsService.saveSettings] upsert (key/value) failed:', error);
        throw error;
      }
      return this.getSettings();
    }

    // Legacy column schema fallback
    const { data: currentRows, error: currentError } = await this.supabase
      .from('settings')
      .select('*')
      .limit(1);

    if (currentError) {
      console.error('Failed to read settings row before column update:', currentError);
    }

    const currentRow = currentRows?.[0] ?? {};
    const currentCompany = currentRow.company_info ?? currentRow.companyInfo ?? {};

    const mergedCompany = {
      ...currentCompany,
      ...(newSettings.companyInfo ?? {}),
    } as any;

    if (newSettings.store) {
      mergedCompany.store = {
        ...(currentCompany.store ?? {}),
        ...newSettings.store,
      };
    }

    if (newSettings.mpesa) {
      mergedCompany.mpesa = {
        ...(currentCompany.mpesa ?? {}),
        ...newSettings.mpesa,
      };
    }

    if (newSettings.deliveryFee) {
      mergedCompany.deliveryFee = {
        ...(currentCompany.deliveryFee ?? currentCompany.delivery_fee ?? {}),
        ...newSettings.deliveryFee,
      };
    }

    if (newSettings.manualPayment) {
      mergedCompany.manualPayment = {
        ...(currentCompany.manualPayment ?? currentCompany.manual_payment ?? {}),
        ...newSettings.manualPayment,
      };
    }

    const manualColumns: Record<string, any> = {};
    if (newSettings.manualPayment) {
      if (newSettings.manualPayment.mpesaPaybill !== undefined) manualColumns.mpesa_paybill = newSettings.manualPayment.mpesaPaybill;
      if (newSettings.manualPayment.mpesaTill !== undefined) manualColumns.mpesa_till = newSettings.manualPayment.mpesaTill;
      if (newSettings.manualPayment.mpesaPhone !== undefined) manualColumns.mpesa_phone = newSettings.manualPayment.mpesaPhone;
      if (newSettings.manualPayment.mpesaAccountName !== undefined) {
        manualColumns.mpesa_account_name = newSettings.manualPayment.mpesaAccountName;
      } else if (newSettings.manualPayment.accountName !== undefined) {
        manualColumns.mpesa_account_name = newSettings.manualPayment.accountName;
      }
    }

    const payload: any = {
      id: currentRow.id,
      whatsapp_number: newSettings.whatsappNumber ?? currentRow.whatsapp_number,
      social_links: newSettings.socialLinks ?? currentRow.social_links,
      company_info: mergedCompany,
      ...manualColumns,
      updated_at: new Date().toISOString(),
    };

    const { error } = await this.supabase.from('settings').upsert([payload], { onConflict: 'id' });
    if (error) {
      console.error('[settingsService.saveSettings] upsert (column) failed:', error);
      throw error;
    }
    return this.getSettings();
  }

  async getOpenAIKey(): Promise<string> {
    const { data, error } = await this.supabase
      .from('settings')
      .select('value')
      .eq('key', 'openai')
      .single();

    if (error || !data) {
      return process.env.AI_API_KEY || '';
    }

    return data.value?.apiKey || '';
  }

  async updateOpenAIKey(newKey: string): Promise<void> {
    await this.supabase.from('settings').upsert({
      key: 'openai',
      value: { apiKey: newKey },
      updated_at: new Date().toISOString(),
    });
  }

  async getAISettings(): Promise<{ apiKey: string; provider: string; model: string }> {
    // Priority: Database (if admin configured) > Environment Variables (default for deployment)
    const settings = await this.getSettings();
    const openai = settings.openai || {};
    
    const envProvider = process.env.AI_PROVIDER || 'huggingface';
    const envModel = process.env.AI_MODEL || 'mistralai/Mistral-7B-Instruct-v0.2';
    const envApiKey = process.env.AI_API_KEY || '';
    
    return {
      apiKey: openai.apiKey ? openai.apiKey : envApiKey,
      provider: openai.provider ? openai.provider : envProvider,
      model: openai.model ? openai.model : envModel,
    };
  }

  async updateAISettings(update: { apiKey?: string; provider?: string; model?: string }): Promise<void> {
    const current = await this.getAISettings();
    const next = {
      apiKey: update.apiKey ?? current.apiKey,
      provider: update.provider ?? current.provider,
      model: update.model ?? current.model,
    };

    await this.supabase.from('settings').upsert({
      key: 'openai',
      value: next,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'key' });
  }

  async getMpesaSettings() {
    const settings = await this.getSettings();
    return settings.mpesa || defaultSettings.mpesa!;
  }
}

export const settingsService = new SettingsService();
