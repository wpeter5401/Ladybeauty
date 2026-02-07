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
      const aiSettings = await settingsService.getAISettings();
      return res.status(200).json({ 
        apiKey: aiSettings.apiKey ? `****${aiSettings.apiKey.slice(-4)}` : '',
        provider: aiSettings.provider,
        model: aiSettings.model,
      });
    }

    if (req.method === 'POST') {
      const { newKey, provider, model } = req.body;

      if (newKey && typeof newKey !== 'string') {
        return res.status(400).json({ message: 'API key must be a string' });
      }
      if (provider && typeof provider !== 'string') {
        return res.status(400).json({ message: 'Provider must be a string' });
      }
      if (model && typeof model !== 'string') {
        return res.status(400).json({ message: 'Model must be a string' });
      }

      await settingsService.updateAISettings({
        apiKey: newKey,
        provider,
        model,
      });
      return res.status(200).json({ message: 'AI settings updated successfully' });
    }

    return res.status(405).json({ message: 'Method not allowed' });
  } catch (error) {
    handleError(error, res);
  }
}
