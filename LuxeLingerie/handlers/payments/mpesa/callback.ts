import type { VercelRequest, VercelResponse } from '@vercel/node';
import cors from '../../../api/_middleware/cors.js';
import { getSupabaseAdmin } from '../../../lib/db/supabase';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // M-Pesa callbacks don't need CORS, but handle it anyway
  if (cors(req, res)) return;

  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ message: 'Method not allowed' });
    }

    console.log('M-Pesa callback received:', JSON.stringify(req.body, null, 2));

    const { Body } = req.body;

    if (Body && Body.stkCallback) {
      const { ResultCode, ResultDesc, CheckoutRequestID, CallbackMetadata } = Body.stkCallback;

      if (ResultCode === 0) {
        // Payment successful
        console.log('Payment successful:', ResultDesc);

        const metadata: Record<string, any> = {};
        if (CallbackMetadata && CallbackMetadata.Item) {
          CallbackMetadata.Item.forEach((item: any) => {
            metadata[item.Name] = item.Value;
          });
        }

        console.log('Payment metadata:', metadata);

        // Update order status in database
        const supabase = getSupabaseAdmin();
        
        // Find order by checkout request ID (you'll need to store this during payment initiation)
        // For now, just log the success
        
        // You can implement order status update here:
        // await supabase
        //   .from('orders')
        //   .update({ payment_status: 'paid', status: 'confirmed' })
        //   .eq('mpesa_checkout_id', CheckoutRequestID);

      } else {
        // Payment failed
        console.log('Payment failed:', ResultDesc);
      }
    }

    // Always respond with success to M-Pesa
    return res.status(200).json({ ResultCode: 0, ResultDesc: 'Success' });
  } catch (error) {
    console.error('M-Pesa callback error:', error);
    // Still return success to M-Pesa to avoid retries
    return res.status(200).json({ ResultCode: 0, ResultDesc: 'Success' });
  }
}
