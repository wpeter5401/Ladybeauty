import type { VercelRequest, VercelResponse } from '@vercel/node';
import cors from '../../api/_middleware/cors.js';
import { handleError, APIError } from '../../lib/middleware/error';
import { getMrsLResponse } from '../../lib/services/openai';
import { productService } from '../../lib/services/products';
import { getSupabaseAdmin } from '../../lib/db/supabase';
import { insertChatMessageSchema } from '../../shared/schema';
import { extractBearerToken, verifyToken } from '../../lib/auth/jwt';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Handle CORS
  if (cors(req, res)) return;

  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ message: 'Method not allowed' });
    }

    const { message, sessionId } = req.body;

    if (!message || !sessionId) {
      return res.status(400).json({ message: 'Message and session ID are required' });
    }

    const supabase = getSupabaseAdmin();

    // Check if user is admin (optional)
    let isAdmin = false;
    const token = extractBearerToken(req.headers.authorization as string);
    if (token) {
      const user = await verifyToken(token);
      isAdmin = user?.isAdmin || false;
    }

    // Get chat history
    const { data: history } = await supabase
      .from('chat_messages')
      .select('message, response')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })
      .limit(10);

    // Get current products for context
    const products = await productService.getProducts({ featured: true });

    // Get AI response
    const aiResponse = await getMrsLResponse(
      message,
      history || [],
      {
        currentProducts: products,
        isAdmin
      }
    );

    // Save chat message
    await supabase
      .from('chat_messages')
      .insert({
        session_id: sessionId,
        message,
        response: aiResponse.message
      });

    return res.status(200).json(aiResponse);
  } catch (error) {
    console.error('Chat error:', error);
    
    // Return graceful error for OpenAI issues
    if (error instanceof Error && error.message.includes('OpenAI')) {
      return res.status(200).json({
        message: "Mrs.L is temporarily unavailable. Please try again in a moment or contact us via WhatsApp.",
        suggestions: ["Try again", "Contact WhatsApp support"],
        shouldHandoffToWhatsApp: true
      });
    }

    handleError(error, res);
  }
}
