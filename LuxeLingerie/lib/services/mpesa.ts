import axios from 'axios';
import { settingsService } from './settings';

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

export class MpesaService {
  private accessToken?: string;
  private tokenExpiry?: Date;

  private async getBaseUrl(): Promise<string> {
    const mpesaSettings = await settingsService.getMpesaSettings();
    return mpesaSettings.environment === 'sandbox'
      ? 'https://sandbox.safaricom.co.ke'
      : 'https://api.safaricom.co.ke';
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && this.tokenExpiry && this.tokenExpiry > new Date()) {
      return this.accessToken;
    }

    const mpesaSettings = await settingsService.getMpesaSettings();
    const baseUrl = await this.getBaseUrl();
    const auth = Buffer.from(
      `${mpesaSettings.consumerKey}:${mpesaSettings.consumerSecret}`
    ).toString('base64');

    try {
      const response = await axios.get(
        `${baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
        {
          headers: {
            Authorization: `Basic ${auth}`
          }
        }
      );

      this.accessToken = response.data.access_token;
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
    const mpesaSettings = await settingsService.getMpesaSettings();
    const data = mpesaSettings.businessShortCode + mpesaSettings.passkey + timestamp;
    return Buffer.from(data).toString('base64');
  }

  private formatPhoneNumber(phone: string): string {
    let phoneNumber = phone.replace(/\D/g, '');
    
    if (phoneNumber.startsWith('0')) {
      phoneNumber = '254' + phoneNumber.slice(1);
    } else if (phoneNumber.startsWith('+254')) {
      phoneNumber = phoneNumber.slice(1);
    } else if (!phoneNumber.startsWith('254')) {
      phoneNumber = '254' + phoneNumber;
    }

    return phoneNumber;
  }

  async initiatePayment(request: MpesaPaymentRequest): Promise<MpesaPaymentResponse> {
    const mpesaSettings = await settingsService.getMpesaSettings();
    const baseUrl = await this.getBaseUrl();
    const accessToken = await this.getAccessToken();
    const timestamp = this.generateTimestamp();
    const password = await this.generatePassword(timestamp);
    const phoneNumber = this.formatPhoneNumber(request.phoneNumber);

    const payload = {
      BusinessShortCode: mpesaSettings.businessShortCode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: Math.round(request.amount / 100), // Convert from cents to KES
      PartyA: phoneNumber,
      PartyB: mpesaSettings.businessShortCode,
      PhoneNumber: phoneNumber,
      CallBackURL: mpesaSettings.callbackUrl || `${process.env.BASE_URL}/api/payments/mpesa/callback`,
      AccountReference: request.accountReference,
      TransactionDesc: request.transactionDesc
    };

    try {
      const response = await axios.post(
        `${baseUrl}/mpesa/stkpush/v1/processrequest`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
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

  async queryPaymentStatus(checkoutRequestID: string): Promise<any> {
    const mpesaSettings = await settingsService.getMpesaSettings();
    const baseUrl = await this.getBaseUrl();
    const accessToken = await this.getAccessToken();
    const timestamp = this.generateTimestamp();
    const password = await this.generatePassword(timestamp);

    const payload = {
      BusinessShortCode: mpesaSettings.businessShortCode,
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
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;
    } catch (error: any) {
      console.error('M-Pesa query failed:', error.response?.data || error.message);
      throw new Error('Failed to query payment status');
    }
  }
}

export const mpesaService = new MpesaService();
