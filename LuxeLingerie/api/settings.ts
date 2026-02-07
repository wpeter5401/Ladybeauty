import type { VercelRequest, VercelResponse } from '@vercel/node';
import cors from './_middleware/cors.js';
import { settingsService } from '../lib/services/settings';

/**
 * Public settings endpoint - returns non-sensitive settings for guests/users
 * No authentication required
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Handle CORS
  if (cors(req, res)) return;

  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const settings = await settingsService.getSettings();
    const aiSettings = await settingsService.getAISettings();
    const manualPayment = settings.manualPayment || {};
    
    // Check if AI is actually configured (has an API key)
    const aiEnabled = !!aiSettings.apiKey;
    
    // Return only public-safe settings (no API keys, secrets, etc.)
    const publicSettings = {
      store: settings.store || {},
      mpesa: {
        enabled: settings.mpesa?.enabled || false,
      },
      deliveryFee: settings.deliveryFee || {
        nairobi: 300,
        other: 500,
      },
      // Manual payment contact points (for checkout UI)
      mpesaPaybill: manualPayment.mpesaPaybill || settings.mpesa?.businessShortCode || '',
      mpesaTill: manualPayment.mpesaTill || '',
      mpesaPhone: manualPayment.mpesaPhone || settings.store?.contactPhone || '',
      mpesaAccountName: manualPayment.mpesaAccountName || manualPayment.accountName || settings.store?.name || 'Lady Beauty',
      whatsappNumber: settings.whatsappNumber || settings.store?.contactPhone || '',
      assistant: {
        name: settings.assistant?.name || "Mrs. L",
        personality: settings.assistant?.personality || "friendly",
        enabled: aiEnabled, // Use actual AI configuration state
      },
    };
    
    return res.status(200).json(publicSettings);
  } catch (error) {
    console.error('Failed to get public settings:', error);
    
    // Return safe defaults if settings service fails
    return res.status(200).json({
      store: {
        name: "Lady Beauty",
        description: "Premium luxury lingerie collection for the modern woman",
        contactEmail: "hello@ladybeauty.com",
        contactPhone: "+254 700 000 000"
      },
      mpesa: { enabled: false },
      deliveryFee: {
        nairobi: 300,
        other: 500,
      },
      assistant: {
        name: "Mrs. L",
        personality: "friendly",
        enabled: false, // Default to disabled if we can't check settings
      },
    });
  }
}
