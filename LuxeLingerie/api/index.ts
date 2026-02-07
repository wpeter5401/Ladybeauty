import type { VercelRequest, VercelResponse } from '@vercel/node';
import cors from './_middleware/cors.js';
import { handleError } from '../lib/middleware/error';
import { getSupabaseAdmin } from '../lib/db/supabase';
import { settingsService } from '../lib/services/settings';

// Import all existing handlers from handlers directory
import productsHandler from '../handlers/products/index';
import productByIdHandler from '../handlers/products/[id]';
import ordersHandler from '../handlers/orders/index';
import orderByIdHandler from '../handlers/orders/[id]';
import guestLookupHandler from '../handlers/orders/guest-lookup';
import bannersHandler from '../handlers/banners/index';
import bannerByIdHandler from '../handlers/banners/[id]';
import chatHandler from '../handlers/chat/index';
import settingsHandler from './settings';
import sitemapHandler from './sitemap.xml';
import wishlistHandler from '../handlers/wishlist/index';
import wishlistByProductHandler from '../handlers/wishlist/[productId]';
import wishlistMergeHandler from '../handlers/wishlist/merge';
import searchSuggestionsHandler from '../handlers/search/suggestions';
import { handleColorExtraction } from '../handlers/colors/extract';
import seoEntitiesHandler from '../handlers/seo/entities';
import seoProductHandler from '../handlers/seo/product/[slug]';
import mpesaInitiateHandler from '../handlers/payments/mpesa/initiate';
import mpesaCallbackHandler from '../handlers/payments/mpesa/callback';
import mpesaQueryHandler from '../handlers/payments/mpesa/query';
import adminSettingsHandler from '../handlers/admin/settings';
import adminOpenaiKeyHandler from '../handlers/admin/openai-key';
import adminOrdersHandler from '../handlers/admin/orders/index';
import adminOrderByIdHandler from '../handlers/admin/orders/[id]';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Handle CORS
  if (cors(req, res)) return;

  try {
    const path = req.url?.replace(/\?.*$/, '') || '/'; // Remove query params
    console.log(`[API] ${req.method} ${path}`);
    
    // Log environment variables on first request
    if (path === '/api/settings' && req.method === 'GET') {
      console.log('[API DEBUG] Environment variables check:');
      console.log('  SUPABASE_URL:', !!process.env.SUPABASE_URL ? '✅' : '❌');
      console.log('  supabase_url:', !!process.env.supabase_url ? '✅' : '❌');
      console.log('  VITE_SUPABASE_URL:', !!process.env.VITE_SUPABASE_URL ? '✅' : '❌');
      console.log('  SUPABASE_SERVICE_ROLE:', !!process.env.SUPABASE_SERVICE_ROLE ? '✅' : '❌');
      console.log('  supabase_service_role:', !!process.env.supabase_service_role ? '✅' : '❌');
      console.log('  VITE_SUPABASE_SERVICE_ROLE:', !!process.env.VITE_SUPABASE_SERVICE_ROLE ? '✅' : '❌');
      const keys = Object.keys(process.env).filter(k => k.toLowerCase().includes('supabase'));
      console.log('  All SUPABASE keys:', keys);
    }

    // Route matching - simple path matching
    
    // Sitemap (special case - XML)
    if (path === '/api/sitemap.xml') {
      return sitemapHandler(req, res);
    }

    // Settings
    if (path === '/api/settings') {
      try {
        const settings = await settingsService.getSettings();
        const aiSettings = await settingsService.getAISettings();
        const manualPayment = settings.manualPayment || {};
        
        const aiEnabled = !!aiSettings.apiKey;
        
        const publicSettings = {
          store: settings.store || {},
          mpesa: {
            enabled: settings.mpesa?.enabled || false,
          },
          deliveryFee: settings.deliveryFee || {
            nairobi: 300,
            other: 500,
          },
          mpesaPaybill: manualPayment.mpesaPaybill || settings.mpesa?.businessShortCode || '',
          mpesaTill: manualPayment.mpesaTill || '',
          mpesaPhone: manualPayment.mpesaPhone || settings.store?.contactPhone || '',
          mpesaAccountName: manualPayment.mpesaAccountName || manualPayment.accountName || settings.store?.name || 'Lady Beauty',
          whatsappNumber: settings.whatsappNumber || settings.store?.contactPhone || '',
          assistant: {
            name: settings.assistant?.name || "Mrs. L",
            personality: settings.assistant?.personality || "friendly",
            enabled: aiEnabled,
          },
        };
        
        return res.status(200).json(publicSettings);
      } catch (error) {
        console.error('[API /api/settings] Error:', error instanceof Error ? error.message : error);
        console.error('[API] Env vars check:', {
          SUPABASE_URL: !!process.env.SUPABASE_URL,
          SUPABASE_SERVICE_ROLE: !!process.env.SUPABASE_SERVICE_ROLE,
          VITE_SUPABASE_URL: !!process.env.VITE_SUPABASE_URL,
        });
        // Surface debug info to the client for troubleshooting (no secrets included)
        return res.status(500).json({ 
          error: 'Failed to fetch settings',
          message: error instanceof Error ? error.message : 'Unknown error',
          env: {
            SUPABASE_URL: !!process.env.SUPABASE_URL,
            supabase_url: !!process.env.supabase_url,
            VITE_SUPABASE_URL: !!process.env.VITE_SUPABASE_URL,
            SUPABASE_SERVICE_ROLE: !!process.env.SUPABASE_SERVICE_ROLE,
            supabase_service_role: !!process.env.supabase_service_role,
            VITE_SUPABASE_SERVICE_ROLE: !!process.env.VITE_SUPABASE_SERVICE_ROLE,
          }
        });
      }
    }

    // Admin routes
    if (path === '/api/admin/settings') {
      return adminSettingsHandler(req, res);
    }
    if (path === '/api/admin/openai-key') {
      return adminOpenaiKeyHandler(req, res);
    }
    if (path === '/api/admin/orders') {
      return adminOrdersHandler(req, res);
    }
    if (path.match(/^\/api\/admin\/orders\/\d+$/)) {
      const id = path.split('/').pop();
      if (id) req.query = { ...req.query, id };
      return adminOrderByIdHandler(req, res);
    }

    // Products - specific routes must come before generic /api/products
    if (path === '/api/products/colors') {
      try {
        const supabase = getSupabaseAdmin();
        const { data, error } = await supabase
          .from('products')
          .select('colors')
          .not('colors', 'is', null);
        
        if (error) throw error;
        
        const allColors = new Set<string>();
        data?.forEach(product => {
          if (product.colors && Array.isArray(product.colors)) {
            product.colors.forEach((color: string) => allColors.add(color));
          } else if (product.colors && typeof product.colors === 'string') {
            allColors.add(product.colors);
          }
        });
        
        return res.status(200).json(Array.from(allColors));
      } catch (error) {
        console.error('[API /api/products/colors] Error:', error instanceof Error ? error.message : error);
        return res.status(500).json({ 
          error: 'Failed to fetch colors',
          message: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
    if (path === '/api/products/price-range') {
      try {
        const supabase = getSupabaseAdmin();
        const { data, error } = await supabase
          .from('products')
          .select('price')
          .order('price', { ascending: true });
        
        if (error) throw error;
        
        const prices = data
          ?.map(p => p.price)
          .filter((p): p is number => typeof p === 'number' && p > 0) || [];
        
        if (prices.length === 0) {
          return res.status(200).json({ min: 0, max: 0 });
        }
        
        return res.status(200).json({
          min: Math.min(...prices),
          max: Math.max(...prices)
        });
      } catch (error) {
        console.error('[API /api/products/price-range] Error:', error instanceof Error ? error.message : error);
        return res.status(500).json({ 
          error: 'Failed to fetch price range',
          message: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
    if (path === '/api/products') {
      try {
        return await productsHandler(req, res);
      } catch (error) {
        console.error('[API /api/products] Handler error:', error instanceof Error ? error.message : error);
        console.error('[API /api/products] Stack:', error instanceof Error ? error.stack : '');
        return res.status(500).json({ 
          error: 'Failed to fetch products',
          message: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
    if (path.match(/^\/api\/products\/\d+$/)) {
      const id = path.split('/').pop();
      if (id) req.query = { ...req.query, id };
      return productByIdHandler(req, res);
    }

    // Orders
    if (path === '/api/orders') {
      return ordersHandler(req, res);
    }
    if (path === '/api/orders/guest-lookup') {
      return guestLookupHandler(req, res);
    }
    if (path.match(/^\/api\/orders\/\d+$/)) {
      const id = path.split('/').pop();
      if (id) req.query = { ...req.query, id };
      return orderByIdHandler(req, res);
    }

    // Banners
    if (path === '/api/banners') {
      try {
        return await bannersHandler(req, res);
      } catch (error) {
        console.error('[API /api/banners] Handler error:', error instanceof Error ? error.message : error);
        return res.status(500).json({ 
          error: 'Failed to fetch banners',
          message: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
    if (path.match(/^\/api\/banners\/\d+$/)) {
      const id = path.split('/').pop();
      if (id) req.query = { ...req.query, id };
      return bannerByIdHandler(req, res);
    }

    // Chat
    if (path === '/api/chat') {
      return chatHandler(req, res);
    }

    // Wishlist
    if (path === '/api/wishlist') {
      return wishlistHandler(req, res);
    }
    if (path === '/api/wishlist/merge') {
      return wishlistMergeHandler(req, res);
    }
    if (path.match(/^\/api\/wishlist\/\d+$/)) {
      const productId = path.split('/').pop();
      if (productId) req.query = { ...req.query, productId };
      return wishlistByProductHandler(req, res);
    }

    // Search
    if (path === '/api/search/suggestions') {
      return searchSuggestionsHandler(req, res);
    }

    // Colors
    if (path === '/api/colors/extract') {
      const result = await handleColorExtraction(req);
      return res.status(200).json(result);
    }

    // SEO
    if (path === '/api/seo/entities') {
      return seoEntitiesHandler(req, res);
    }
    if (path.match(/^\/api\/seo\/product\/.+$/)) {
      const pathParts = path.split('/');
      const slug = pathParts[pathParts.length - 1];
      req.query = { ...req.query, slug };
      return seoProductHandler(req, res);
    }

    // Payments - M-Pesa
    if (path === '/api/payments/mpesa/initiate') {
      return mpesaInitiateHandler(req, res);
    }
    if (path === '/api/payments/mpesa/callback') {
      return mpesaCallbackHandler(req, res);
    }
    if (path === '/api/payments/mpesa/query') {
      return mpesaQueryHandler(req, res);
    }

    // No route matched
    return res.status(404).json({ message: 'API route not found' });
  } catch (error) {
    handleError(error, res);
  }
}
