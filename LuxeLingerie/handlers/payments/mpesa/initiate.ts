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

    const { phoneNumber, amount, accountReference, transactionDesc } = req.body;

    if (!phoneNumber || !amount) {
      return res.status(400).json({ message: 'Phone number and amount are required' });
    }

    const response = await mpesaService.initiatePayment({
      phoneNumber,
      amount: Math.round(amount),
      accountReference: accountReference || 'Lady Beauty Order',
      transactionDesc: transactionDesc || 'Lingerie Purchase'
    });

    return res.status(200).json(response);
  } catch (error) {
    console.error('M-Pesa initiation error:', error);
    handleError(error, res);
  }
}
