import type { VercelRequest, VercelResponse } from '@vercel/node';
import cors from '../../../api/_middleware/cors.js';
import { handleError } from '../../../lib/middleware/error';
import { mpesaService } from '../../../lib/services/mpesa';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Handle CORS
  if (cors(req, res)) return;

  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ message: 'Method not allowed' });
    }

    const { checkoutRequestID } = req.body;

    if (!checkoutRequestID) {
      return res.status(400).json({ message: 'Checkout request ID is required' });
    }

    const response = await mpesaService.queryPaymentStatus(checkoutRequestID);

    return res.status(200).json(response);
  } catch (error) {
    console.error('M-Pesa query error:', error);
    handleError(error, res);
  }
}
