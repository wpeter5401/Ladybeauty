import type { VercelRequest, VercelResponse } from '@vercel/node';
import cors from '../../api/_middleware/cors.js';
import { handleError } from '../../lib/middleware/error';
import { requireAdmin, type AuthRequest } from '../../lib/middleware/auth';
import { settingsService } from '../../lib/services/settings';

export default async function handler(req: AuthRequest, res: VercelResponse) {
  // Handle CORS
  if (cors(req, res)) return;

  try {
    const isAuthorized = await requireAdmin(req, res);
    if (!isAuthorized) return;

    if (req.method === 'GET') {
      const settings = await settingsService.getSettings();
      return res.status(200).json(settings);
    }

    if (req.method === 'POST') {
      const settingsData = req.body;
      
      // Map frontend data to backend structure if needed
      const mappedSettings: any = {};
      
      if (settingsData.companyInfo) {
        mappedSettings.store = {
          name: settingsData.companyInfo.name,
          description: settingsData.companyInfo.description,
          contactEmail: settingsData.companyInfo.email,
          contactPhone: settingsData.companyInfo.phone
        };
      }
      
      if (settingsData.mpesa) {
        mappedSettings.mpesa = settingsData.mpesa;
      }
      
      if (settingsData.deliveryFee) {
        mappedSettings.deliveryFee = settingsData.deliveryFee;
      }
      
      if (settingsData.socialLinks) {
        mappedSettings.socialLinks = settingsData.socialLinks;
      }
      
      if (settingsData.whatsappNumber) {
        mappedSettings.whatsappNumber = settingsData.whatsappNumber;
      }

      if (settingsData.manualPayment) {
        mappedSettings.manualPayment = settingsData.manualPayment;
      }

      const savedSettings = await settingsService.saveSettings(
        Object.keys(mappedSettings).length > 0 ? mappedSettings : settingsData
      );
      
      return res.status(200).json(savedSettings);
    }

    return res.status(405).json({ message: 'Method not allowed' });
  } catch (error) {
    handleError(error, res);
  }
}
