import axios from 'axios';
import { settingsService } from './settings';

interface MpesaConfig {
  consumerKey: string;
  consumerSecret: string;
  businessShortCode: string;
  passkey: string;
  environment: 'sandbox' | 'live';
}

interface MpesaPaymentRequest {
  phoneNumber: string;
  amount: number;
  accountReference: string;
  transactionDesc: string;
}

interface MpesaPaymentResponse {
  merchantRequestID: string;
  checkoutRequestID: string;
  responseCode: string;
  responseDescription: string;
  customerMessage: string;
}

class MpesaService {
  private baseUrl: string = '';
  private consumerKey: string = '';
  private consumerSecret: string = '';
  private businessShortCode: string = '';
  private passkey: string = '';
  private callbackUrl: string = '';
  private accessToken?: string;
  private tokenExpiry?: Date;

  private async getConfig(): Promise<MpesaConfig> {
    const mpesaSettings = await settingsService.getMpesaSettings();
    return {
      consumerKey: mpesaSettings.consumerKey || 'bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919',
      consumerSecret: mpesaSettings.consumerSecret || 'b8b925f5aa109b5f4c3b9de85a4696c1e9e2d4e6e7b35c8a4b2f3e1a8c6d9f2e',
      businessShortCode: mpesaSettings.businessShortCode || '174379',
      passkey: mpesaSettings.passkey || 'bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919',
      environment: mpesaSettings.environment || 'sandbox'
    };
  }

  private async getBaseUrl(): Promise<string> {
    const config = await this.getConfig();
    return config.environment === 'sandbox' 
      ? 'https://sandbox.safaricom.co.ke'
      : 'https://api.safaricom.co.ke';
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && this.tokenExpiry && this.tokenExpiry > new Date()) {
      return this.accessToken;
    }

    const config = await this.getConfig();
    const baseUrl = await this.getBaseUrl();
    const auth = Buffer.from(`${config.consumerKey}:${config.consumerSecret}`).toString('base64');

    try {
      const response = await axios.get(`${baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
        headers: {
          'Authorization': `Basic ${auth}`
        }
      });

      this.accessToken = response.data.access_token;
      // Assuming the token expires in 3600 seconds as per Safaricom's documentation
      this.tokenExpiry = new Date(new Date().getTime() + 3600 * 1000); 

      return this.accessToken || '';
    } catch (error) {
      console.error('Failed to get M-Pesa access token:', error);
      throw new Error('Failed to authenticate with M-Pesa');
    }
  }

  private generateTimestamp(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hour = String(now.getHours()).padStart(2, '0');
    const minute = String(now.getMinutes()).padStart(2, '0');
    const second = String(now.getSeconds()).padStart(2, '0');

    return `${year}${month}${day}${hour}${minute}${second}`;
  }

  private async generatePassword(timestamp: string): Promise<string> {
    const config = await this.getConfig();
    const data = config.businessShortCode + config.passkey + timestamp;
    return Buffer.from(data).toString('base64');
  }

  public async initiatePayment(request: MpesaPaymentRequest): Promise<MpesaPaymentResponse> {
    const config = await this.getConfig();
    const baseUrl = await this.getBaseUrl();
    const accessToken = await this.getAccessToken();
    const timestamp = this.generateTimestamp();
    const password = await this.generatePassword(timestamp);

    // Format phone number (ensure it starts with 254)
    let phoneNumber = request.phoneNumber.replace(/\D/g, '');
    if (phoneNumber.startsWith('0')) {
      phoneNumber = '254' + phoneNumber.slice(1);
    } else if (phoneNumber.startsWith('254')) {
      phoneNumber = phoneNumber;
    } else if (phoneNumber.startsWith('+254')) {
      phoneNumber = phoneNumber.slice(1);
    } else {
      phoneNumber = '254' + phoneNumber;
    }

    const mpesaSettings = await settingsService.getMpesaSettings();
    const payload = {
      BusinessShortCode: config.businessShortCode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: Math.round(request.amount / 100), // Convert from cents to KES
      PartyA: phoneNumber,
      PartyB: config.businessShortCode,
      PhoneNumber: phoneNumber,
      CallBackURL: mpesaSettings.callbackUrl || `${process.env.BASE_URL || 'https://your-app.replit.dev'}/api/mpesa/callback`,
      AccountReference: request.accountReference,
      TransactionDesc: request.transactionDesc
    };

    try {
      const response = await axios.post(
        `${baseUrl}/mpesa/stkpush/v1/processrequest`,
        payload,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;
    } catch (error: any) {
      console.error('M-Pesa payment initiation failed:', error.response?.data || error.message);
      throw new Error('Failed to initiate M-Pesa payment');
    }
  }

  public async queryPaymentStatus(checkoutRequestID: string): Promise<any> {
    const config = await this.getConfig();
    const baseUrl = await this.getBaseUrl();
    const accessToken = await this.getAccessToken();
    const timestamp = this.generateTimestamp();
    const password = await this.generatePassword(timestamp);

    const payload = {
      BusinessShortCode: config.businessShortCode,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestID
    };

    try {
      const response = await axios.post(
        `${baseUrl}/mpesa/stkpushquery/v1/query`,
        payload,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;
    } catch (error: any) {
      console.error('M-Pesa status query failed:', error.response?.data || error.message);
      throw new Error('Failed to query payment status');
    }
  }
}

export const mpesaService = new MpesaService();