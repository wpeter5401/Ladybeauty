import type { VercelRequest, VercelResponse } from '@vercel/node';
import cors from '../../api/_middleware/cors.js';
import { handleError } from '../../lib/middleware/error';
import { getSupabaseAdmin } from '../../lib/db/supabase';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Handle CORS
  if (cors(req, res)) return;

  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ message: 'Method not allowed' });
    }

    const { query } = req.body;

    if (!query || query.length < 2) {
      return res.status(200).json({ suggestions: [] });
    }

    const supabase = getSupabaseAdmin();
    const searchLower = query.toLowerCase().trim();

    // Get products matching the search query
    const { data: products } = await supabase
      .from('products')
      .select('name, category, tags')
      .or(`name.ilike.%${searchLower}%,description.ilike.%${searchLower}%,category.ilike.%${searchLower}%`)
      .limit(20);

    const suggestions = new Set<string>();

    if (products) {
      // Add matching product names
      products.forEach(product => {
        if (product.name.toLowerCase().includes(searchLower)) {
          suggestions.add(product.name);
        }
      });

      // Add matching categories
      products.forEach(product => {
        if (product.category.toLowerCase().includes(searchLower)) {
          suggestions.add(product.category);
        }
      });

      // Add matching tags
      products.forEach(product => {
        if (product.tags && Array.isArray(product.tags)) {
          product.tags.forEach((tag: string) => {
            if (tag.toLowerCase().includes(searchLower)) {
              suggestions.add(tag);
            }
          });
        }
      });
    }

    // Common search term suggestions based on partial input
    const commonTerms: Record<string, string[]> = {
      'b': ['bra', 'black lingerie', 'bridal lingerie', 'bodysuit'],
      'l': ['lace', 'lingerie set', 'luxury lingerie'],
      'r': ['romantic', 'red lingerie', 'robe'],
      's': ['sexy', 'silk', 'satin', 'sleepwear', 'set'],
      'p': ['push-up bra', 'panties', 'plus size', 'pink'],
      'c': ['chemise', 'corset', 'comfortable bra'],
      't': ['teddy', 'thong'],
      'n': ['nightwear', 'nursing bra'],
      'e': ['elegant', 'everyday comfort'],
    };

    const firstChar = searchLower[0];
    if (commonTerms[firstChar]) {
      commonTerms[firstChar].forEach(term => {
        if (term.startsWith(searchLower) || term.includes(searchLower)) {
          suggestions.add(term);
        }
      });
    }

    // Limit to top 5 suggestions
    const suggestionArray = Array.from(suggestions).slice(0, 5);

    return res.status(200).json({ suggestions: suggestionArray });
  } catch (error) {
    console.error('Search suggestions error:', error);
    handleError(error, res);
  }
}
