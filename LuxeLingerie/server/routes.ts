import type { Express, Request } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { supabaseProductService } from "./services/supabase";
import { getMrsLResponse, getProductSearchSuggestions } from "./services/openai";
import { 
  insertProductSchema, 
  insertChatMessageSchema,
  insertBannerSchema 
} from "@shared/schema";
import multer from 'multer';
import path from 'path';
import { promises as fs } from 'fs';
import { supabase } from "./services/supabase";
import * as supabaseBanners from "./services/supabase-banners";
import { settingsService } from './services/settings';
import { handleColorExtraction } from "../handlers/colors/extract";
import { getSeoEntities, buildProductInternalLinks, buildSitemapEntries } from "../lib/services/seo";
import {
  buildImageAlt,
  buildImageFilename,
  buildProductDescription,
  buildProductSchema,
  buildProductTitle,
  buildProductUrl,
  SEO_DOMAIN,
} from "../shared/seo";

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), 'uploads');
const upload = multer({
  storage: multer.diskStorage({
    destination: async (req, file, cb) => {
      try {
        await fs.mkdir(uploadDir, { recursive: true });
        cb(null, uploadDir);
      } catch (error) {
        cb(error as Error, uploadDir);
      }
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
  }),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

declare module "express-session" {
  interface SessionData {
    userId: number;
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  const getDomain = (req: Request) => {
    const host = (req.headers["x-forwarded-host"] || req.headers.host) as string | undefined;
    const proto = (req.headers["x-forwarded-proto"] as string | undefined) || "https";
    return host ? `${proto}://${host}` : SEO_DOMAIN;
  };
  const requireAdmin = async (req: any, res: any, next: any) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const token = authHeader.substring(7);

      const { data: { user }, error } = await supabase.auth.getUser(token);
      if (error || !user) {
        return res.status(401).json({ message: "Invalid token" });
      }

      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('is_admin')
        .eq('id', user.id)
        .single();

      if (profileError || !profile?.is_admin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      req.user = user;
      req.isAdmin = true;
      next();
    } catch (error) {
      console.error('Admin check error:', error);
      return res.status(500).json({ message: "Authentication error" });
    }
  };

  // Product routes
  app.get("/api/products", async (req, res) => {
    try {
      const filters = {
        moods: req.query.moods ? (req.query.moods as string).split(',') : undefined,
        sizes: req.query.sizes ? (req.query.sizes as string).split(',') : undefined,
        colors: req.query.colors ? (req.query.colors as string).split(',') : undefined,
        category: req.query.category as string,
        priceRange: req.query.minPrice && req.query.maxPrice ? 
          [parseInt(req.query.minPrice as string), parseInt(req.query.maxPrice as string)] as [number, number] : undefined,
        search: req.query.search as string,
        featured: req.query.featured === 'true' ? true : undefined,
        sort: (req.query.sort as string) || 'featured',
        offset: req.query.offset ? parseInt(req.query.offset as string) : 0,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 12,
      };

      const products = await supabaseProductService.getProducts(filters);
      res.json(products);
    } catch (error) {
      console.error('Error fetching products:', error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.get("/api/products/colors", async (_req, res) => {
    try {
      const colors = await supabaseProductService.getAvailableColors();
      res.json(colors);
    } catch (error) {
      console.error('Error fetching available colors:', error);
      res.status(500).json({ message: "Failed to fetch colors" });
    }
  });

  app.get("/api/products/price-range", async (_req, res) => {
    try {
      const range = await supabaseProductService.getPriceRange();
      if (!range) return res.status(200).json({ min: 0, max: 0 });
      res.json(range);
    } catch (error) {
      console.error('Error fetching price range:', error);
      res.status(500).json({ message: "Failed to fetch price range" });
    }
  });

  app.get("/api/products/:id", async (req, res) => {
    try {
      const product = await supabaseProductService.getProduct(parseInt(req.params.id));
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error('Error fetching product:', error);
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  // SEO entities endpoint
  app.get("/api/seo/entities", async (_req, res) => {
    try {
      const entities = await getSeoEntities();
      res.json({
        categories: entities.categories,
        moods: entities.moods,
        colors: entities.colors,
        sizes: entities.sizes,
        locations: entities.locations,
      });
    } catch (error) {
      console.error("Failed to build SEO entities:", error);
      res.status(500).json({ message: "Failed to build SEO entities" });
    }
  });

  // SEO product metadata endpoint (slug or id)
  app.get("/api/seo/product/:slug", async (req, res) => {
    try {
      const slug = req.params.slug;
      const match = slug.match(/-(\d+)$/);
      const id = match ? Number(match[1]) : Number(req.query.id);

      if (!id) {
        return res.status(400).json({ message: "Invalid product identifier" });
      }

      const product = await supabaseProductService.getProduct(id);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      const domain = getDomain(req);
      const title = buildProductTitle(product);
      const description = buildProductDescription(product);
      const url = buildProductUrl(product, domain);
      const schema = buildProductSchema(product, domain);
      const images = (product.images || []).map((image, index) => ({
        url: image.startsWith("http") ? image : `${domain}${image.startsWith("/") ? "" : "/"}${image}`,
        alt: buildImageAlt(product, index),
        filename: buildImageFilename(product, index),
      }));

      const internalLinks = buildProductInternalLinks(product, domain);

      res.json({ meta: { title, description, url }, schema, images, internalLinks });
    } catch (error) {
      console.error("Failed to build product SEO:", error);
      res.status(500).json({ message: "Failed to build product SEO" });
    }
  });

  // SEO sitemap endpoint
  app.get("/api/sitemap.xml", async (req, res) => {
    try {
      const domain = getDomain(req);
      const { products } = await getSeoEntities();
      const entries = buildSitemapEntries(products, domain);
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        entries.map((entry) => {
          return `  <url>\n    <loc>${entry.loc}</loc>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`;
        }).join("\n") +
        `\n</urlset>`;

      res.setHeader("Content-Type", "application/xml");
      res.status(200).send(xml);
    } catch (error) {
      console.error("Failed to build sitemap:", error);
      res.status(500).json({ message: "Failed to build sitemap" });
    }
  });

  // Public settings endpoint (used by cart modal)
  app.get("/api/settings", async (req, res) => {
    try {
      const settings = await settingsService.getSettings();
      // Return only public-safe settings (delivery fees, store name, etc.)
      // Don't return sensitive data like API keys
      const publicSettings = {
        store: settings.store || {},
        mpesa: {
          enabled: settings.mpesa?.enabled || false,
          businessShortCode: settings.mpesa?.businessShortCode,
        },
        mpesaPaybill: settings.manualPayment?.mpesaPaybill || "",
        mpesaTill: settings.manualPayment?.mpesaTill || "",
        mpesaPhone: settings.manualPayment?.mpesaPhone || "",
        mpesaAccountName: settings.manualPayment?.mpesaAccountName || settings.manualPayment?.accountName || settings.store?.name || "",
        whatsappNumber: settings.whatsappNumber || settings.store?.contactPhone || "",
        manualPayment: settings.manualPayment || {},
        deliveryFee: settings.deliveryFee || {},
      };
      res.json(publicSettings);
    } catch (error) {
      console.error('Failed to get public settings:', error);
      // Return defaults if settings service fails
      res.json({
        store: {},
        mpesa: { enabled: false },
        mpesaPaybill: "",
        mpesaTill: "",
        mpesaPhone: "",
        mpesaAccountName: "",
        whatsappNumber: "",
        manualPayment: {},
        deliveryFee: { nairobi: 300 },
      });
    }
  });

  // Guest order creation (used by checkout)
  app.post("/api/orders", async (req, res) => {
    try {
      const {
        items,
        totalAmount,
        shippingAddress,
        paymentMethod,
        paymentStatus,
        phone,
        notes,
        customerName,
        customerEmail,
        customerPhone,
        deliveryAddress,
      } = req.body || {};

      if (!items || !totalAmount || !paymentMethod) {
        return res.status(400).json({ message: "Missing required order information" });
      }

      const resolvedName = customerName || shippingAddress?.name || null;
      const resolvedPhone = customerPhone || shippingAddress?.phone || phone || null;
      const resolvedEmail = customerEmail || shippingAddress?.email || null;
      const resolvedDeliveryAddress = deliveryAddress || shippingAddress || null;

      if (!resolvedPhone) {
        return res.status(400).json({ message: "Phone number is required for guest orders" });
      }

      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

      const { data, error } = await supabase
        .from('orders')
        .insert({
          order_number: orderNumber,
          status: 'pending',
          total_amount: totalAmount,
          items,
          shipping_address: shippingAddress,
          delivery_address: resolvedDeliveryAddress,
          customer_name: resolvedName,
          customer_email: resolvedEmail,
          customer_phone: resolvedPhone,
          guest_phone: resolvedPhone,
          payment_method: paymentMethod,
          payment_status: paymentStatus || 'pending',
          phone: resolvedPhone,
          notes,
          user_id: null,
        })
        .select()
        .single();

      if (error) {
        console.error('Order create error:', error);
        return res.status(500).json({ message: "Failed to create order" });
      }

      return res.status(201).json({
        orderNumber: data.order_number,
        trackingId: data.guest_order_tracking_id,
        order: data,
      });
    } catch (error) {
      console.error('Order create error:', error);
      res.status(500).json({ message: "Failed to create order" });
    }
  });

  // Guest order lookup (phone + order ID/tracking ID)
  app.post("/api/orders/guest-lookup", async (req, res) => {
    try {
      const { phone, orderId } = req.body || {};

      if (!phone || !orderId) {
        return res.status(400).json({ message: 'Phone number and order ID are required' });
      }

      const normalizedPhone = phone.replace(/\D/g, '');
      if (normalizedPhone.length < 9) {
        return res.status(400).json({ message: 'Invalid phone number' });
      }

      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId);
      const isNumeric = /^\d+$/.test(orderId);
      const filters = [`order_number.eq.${orderId}`];
      if (isUuid) filters.push(`guest_order_tracking_id.eq.${orderId}`);
      if (isNumeric) filters.push(`id.eq.${orderId}`);

      const { data: order, error } = await supabase
        .from('orders')
        .select(`
          id,
          order_number,
          customer_name,
          customer_email,
          customer_phone,
          delivery_address,
          total_amount,
          status,
          payment_method,
          items,
          created_at,
          updated_at,
          guest_phone,
          guest_order_tracking_id
        `)
        .or(filters.join(','))
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Guest lookup error:', error);
        return res.status(500).json({ message: 'Failed to lookup order' });
      }

      if (!order) {
        return res.status(404).json({ message: 'Order not found. Please check the order ID and try again.' });
      }

      const orderPhone = (order.guest_phone || order.customer_phone || '').replace(/\D/g, '');
      if (orderPhone !== normalizedPhone) {
        return res.status(403).json({ message: 'Phone number does not match this order' });
      }

      return res.status(200).json({
        order: {
          orderId: order.order_number || order.id,
          trackingId: order.guest_order_tracking_id,
          customerName: order.customer_name,
          customerEmail: order.customer_email,
          customerPhone: order.customer_phone || order.guest_phone,
          deliveryAddress: order.delivery_address,
          items: order.items || [],
          totalAmount: order.total_amount,
          status: order.status,
          paymentMethod: order.payment_method,
          createdAt: order.created_at,
          updatedAt: order.updated_at,
          canEdit: false,
          canTrack: true,
        },
        canTrack: true,
        message: 'Order found successfully',
      });
    } catch (error) {
      console.error('Guest lookup error:', error);
      res.status(500).json({ message: 'Failed to lookup order' });
    }
  });

  // Guest order list (phone-only)
  app.post("/api/orders/guest-list", async (req, res) => {
    try {
      const { phone } = req.body || {};

      if (!phone) {
        return res.status(400).json({ message: 'Phone number is required' });
      }

      const normalizedPhone = phone.replace(/\D/g, '');
      if (normalizedPhone.length < 9) {
        return res.status(400).json({ message: 'Invalid phone number' });
      }

      const { data, error } = await supabase
        .from('orders')
        .select(`
          id,
          order_number,
          customer_name,
          customer_phone,
          guest_phone,
          total_amount,
          status,
          payment_method,
          created_at,
          guest_order_tracking_id
        `)
        .or(`guest_phone.ilike.%${normalizedPhone}%,customer_phone.ilike.%${normalizedPhone}%`)
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) {
        console.error('Guest list error:', error);
        return res.status(500).json({ message: 'Failed to load orders' });
      }

      res.json({
        orders: (data || []).map((order) => ({
          orderId: order.order_number || order.id,
          trackingId: order.guest_order_tracking_id,
          customerName: order.customer_name,
          customerPhone: order.customer_phone || order.guest_phone,
          totalAmount: order.total_amount,
          status: order.status,
          paymentMethod: order.payment_method,
          createdAt: order.created_at,
        }))
      });
    } catch (error) {
      console.error('Guest list error:', error);
      res.status(500).json({ message: 'Failed to load orders' });
    }
  });

  app.post("/api/products", requireAdmin, async (req, res) => {
    try {
      console.log('Incoming product data:', req.body);
      const productData = insertProductSchema.parse(req.body);
      const product = await supabaseProductService.createProduct(productData);
      res.status(201).json(product);
    } catch (error) {
      console.error('Error creating product:', error);
      res.status(400).json({ 
        message: "Invalid product data", 
        error: error instanceof Error ? error.message : String(error), 
        details: error 
      });
    }
  });

  app.put("/api/products/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = insertProductSchema.partial().parse(req.body);
      const product = await supabaseProductService.updateProduct(id, updates);

      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      res.json(product);
    } catch (error) {
      console.error('Error updating product:', error);
      res.status(400).json({ message: "Invalid update data" });
    }
  });

  app.delete("/api/products/:id", requireAdmin, async (req, res) => {
    try {
      const success = await supabaseProductService.deleteProduct(parseInt(req.params.id));
      if (!success) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json({ message: "Product deleted successfully" });
    } catch (error) {
      console.error('Error deleting product:', error);
      res.status(500).json({ message: "Failed to delete product" });
    }
  });

  // AI Assistant routes
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, sessionId } = req.body;
      console.log("Chat request received:", { message, sessionId });

      if (!message || !sessionId) {
        return res.status(400).json({ message: "Message and session ID are required" });
      }

      // Check if user is admin (by checking authorization header)
      let isAdmin = false;
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        try {
          const token = authHeader.substring(7);
          const { data: { user }, error } = await supabase.auth.getUser(token);
          
          if (!error && user) {
            const { data: profile } = await supabase
              .from('user_profiles')
              .select('is_admin')
              .eq('id', user.id)
              .single();
            
            isAdmin = profile?.is_admin || false;
          }
        } catch (error) {
          console.error('Error checking admin status:', error);
        }
      }

      // Check if AI API key is configured
      const { settingsService } = await import('./services/settings');
      const openaiKey = await settingsService.getOpenAIKey();
      if (!openaiKey) {
        console.error("AI API key not configured");
        let whatsappFallback = "";
        try {
          const settings = await settingsService.getSettings();
          whatsappFallback = settings?.whatsappNumber || "";
        } catch (error) {
          console.error('Error fetching WhatsApp fallback:', error);
        }
        return res.json({
          message: isAdmin
            ? "Mrs.L is temporarily unavailable. Please check that the AI API key is configured in AI Settings."
            : "Mrs.L is temporarily unavailable. Please contact support.",
          suggestions: isAdmin ? ["Check AI settings", "Try again later"] : ["Contact WhatsApp support"],
          shouldHandoffToWhatsApp: true,
          whatsappNumber: whatsappFallback,
        });
      }

      // Get chat history
      const history = await storage.getChatHistory(sessionId);

      // Get current products for context
      const products = await supabaseProductService.getProducts({ featured: true });

      // Get WhatsApp number for handoff
      let whatsappNumber = "";
      try {
        const settings = await settingsService.getSettings();
        whatsappNumber = settings?.whatsappNumber || "";
      } catch (error) {
        console.error('Error fetching WhatsApp number:', error);
      }

      // Get AI response with admin context and WhatsApp number
      const aiResponse = await getMrsLResponse(message, history, { 
        currentProducts: products,
        isAdmin: isAdmin,
        whatsappNumber: whatsappNumber
      });
      console.log("Mrs.L response:", aiResponse);

      // Save chat message
      await storage.saveChatMessage({
        sessionId,
        message,
        response: aiResponse.message,
      });

      res.json(aiResponse);
    } catch (error) {
      console.error("Chat error:", (error instanceof Error ? error.message : error));
      let whatsappFallback = "";
      try {
        const { settingsService } = await import('./services/settings');
        const settings = await settingsService.getSettings();
        whatsappFallback = settings?.whatsappNumber || "";
      } catch (e) {
        console.error('Error fetching WhatsApp fallback:', e);
      }
      res.status(500).json({ 
        message: "Mrs.L is having trouble right now. Please try again in a moment.",
        suggestions: ["Try again", "Contact WhatsApp support"],
        shouldHandoffToWhatsApp: true,
        whatsappNumber: whatsappFallback,
      });
    }
  });

  app.get("/api/chat/:sessionId", async (req, res) => {
    try {
      const history = await storage.getChatHistory(req.params.sessionId);
      res.json(history);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch chat history" });
    }
  });

  app.post("/api/search/suggestions", async (req, res) => {
    try {
      const { query } = req.body;
      if (!query) {
        return res.status(400).json({ message: "Query is required" });
      }

      const suggestions = await getProductSearchSuggestions(query);
      res.json({ suggestions });
    } catch (error) {
      res.status(500).json({ message: "Failed to get search suggestions" });
    }
  });

  // File upload route
  app.post("/api/upload", requireAdmin, upload.single('image'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const imageUrl = `/uploads/${req.file.filename}`;
      res.json({ imageUrl });
    } catch (error) {
      res.status(500).json({ message: "File upload failed" });
    }
  });

  // Serve uploaded files
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  // Banner routes
  app.get("/api/banners", async (req, res) => {
    try {
      const banners = await supabaseBanners.getBanners();
      res.json(banners);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch banners" });
    }
  });

  app.post("/api/banners", requireAdmin, async (req, res) => {
    try {
      const bannerData = insertBannerSchema.parse(req.body);
      const banner = await supabaseBanners.createBanner(bannerData);
      res.status(201).json(banner);
    } catch (error) {
      res.status(400).json({ message: "Invalid banner data" });
    }
  });

  app.put("/api/banners/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = insertBannerSchema.partial().parse(req.body);
      const banner = await supabaseBanners.updateBanner(id, updates);
      if (!banner) return res.status(404).json({ message: "Banner not found" });
      res.json(banner);
    } catch (error) {
      res.status(400).json({ message: "Invalid update data" });
    }
  });

  app.delete("/api/banners/:id", requireAdmin, async (req, res) => {
    try {
      await supabaseBanners.deleteBanner(parseInt(req.params.id));
      res.json({ message: "Banner deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete banner" });
    }
  });

  // M-Pesa payment routes
  app.post("/api/payments/mpesa/initiate", async (req, res) => {
    try {
      const { phoneNumber, amount, accountReference, transactionDesc } = req.body;

      if (!phoneNumber || !amount) {
        return res.status(400).json({ message: "Phone number and amount are required" });
      }

      // Import M-Pesa service dynamically
      const { mpesaService } = await import('./services/mpesa');

      const response = await mpesaService.initiatePayment({
        phoneNumber,
        amount: Math.round(amount), // Ensure it's an integer
        accountReference: accountReference || 'Lady Beauty Order',
        transactionDesc: transactionDesc || 'Lingerie Purchase'
      });

      res.json(response);
    } catch (error: any) {
      console.error('M-Pesa initiation error:', error);
      res.status(500).json({ 
        message: "Failed to initiate M-Pesa payment",
        error: error.message 
      });
    }
  });

  app.post("/api/payments/mpesa/query", async (req, res) => {
    try {
      const { checkoutRequestID } = req.body;

      if (!checkoutRequestID) {
        return res.status(400).json({ message: "Checkout request ID is required" });
      }

      const { mpesaService } = await import('./services/mpesa');
      const response = await mpesaService.queryPaymentStatus(checkoutRequestID);

      res.json(response);
    } catch (error: any) {
      console.error('M-Pesa query error:', error);
      res.status(500).json({ 
        message: "Failed to query payment status",
        error: error.message 
      });
    }
  });

  app.post("/api/mpesa/callback", async (req, res) => {
    try {
      console.log('M-Pesa callback received:', JSON.stringify(req.body, null, 2));

      // Process the callback data
      const { Body } = req.body;
      if (Body && Body.stkCallback) {
        const { ResultCode, ResultDesc, CallbackMetadata } = Body.stkCallback;

        if (ResultCode === 0) {
          // Payment successful
          console.log('Payment successful:', ResultDesc);

          // Here you would typically:
          // 1. Update order status in database
          // 2. Send confirmation SMS/email
          // 3. Update inventory

          // For now, just log the successful payment
          if (CallbackMetadata && CallbackMetadata.Item) {
            const metadata = CallbackMetadata.Item.reduce((acc: any, item: any) => {
              acc[item.Name] = item.Value;
              return acc;
            }, {});

            console.log('Payment metadata:', metadata);
          }
        } else {
          // Payment failed
          console.log('Payment failed:', ResultDesc);
        }
      }

      // Always respond with success to M-Pesa
      res.json({ ResultCode: 0, ResultDesc: "Success" });
    } catch (error) {
      console.error('M-Pesa callback error:', error);
      res.json({ ResultCode: 1, ResultDesc: "Error processing callback" });
    }
  });

  // Admin routes
  app.get("/api/admin/orders", requireAdmin, async (_req, res) => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Admin orders error:', error);
        return res.status(500).json({ message: 'Failed to fetch orders' });
      }

      res.json(data || []);
    } catch (error) {
      console.error('Admin orders error:', error);
      res.status(500).json({ message: 'Failed to fetch orders' });
    }
  });

  app.put("/api/admin/orders/:id", requireAdmin, async (req, res) => {
    try {
      const orderId = parseInt(req.params.id, 10);
      if (Number.isNaN(orderId)) {
        return res.status(400).json({ message: "Invalid order ID" });
      }

      const { status, payment_status, mpesa_receipt_number } = req.body || {};
      const updates: Record<string, any> = {};
      if (status) updates.status = status;
      if (payment_status) updates.payment_status = payment_status;
      if (mpesa_receipt_number) updates.mpesa_receipt_number = mpesa_receipt_number;

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ message: "No updates provided" });
      }

      const { data, error } = await supabase
        .from('orders')
        .update(updates)
        .eq('id', orderId)
        .select()
        .single();

      if (error) {
        console.error('Admin order update error:', error);
        return res.status(500).json({ message: "Failed to update order" });
      }

      res.json(data);
    } catch (error) {
      console.error('Admin order update error:', error);
      res.status(500).json({ message: "Failed to update order" });
    }
  });
  app.get("/api/admin/stats", async (req, res) => {
    try {
      // Mock data for now - replace with actual database queries
      const stats = {
        totalProducts: 45,
        totalOrders: 128,
        totalRevenue: 45600,
        totalCustomers: 89,
        recentOrders: [
          { id: 1, customer: "Jane Doe", amount: 1200, status: "completed" },
          { id: 2, customer: "Mary Smith", amount: 800, status: "pending" },
          { id: 3, customer: "Alice Johnson", amount: 1500, status: "processing" },
        ],
        topProducts: [
          { name: "Silk Lace Bra Set", sales: 25, revenue: 7500 },
          { name: "Cotton Comfort Set", sales: 18, revenue: 3600 },
          { name: "Luxury Nightwear", sales: 15, revenue: 9000 },
        ]
      };
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch admin stats" });
    }
  });

  // Settings routes
  app.get("/api/admin/settings", requireAdmin, async (req, res) => {
    try {
      const settings = await settingsService.getSettings();
      res.json(settings);
    } catch (error) {
      console.error('Failed to get settings:', error);
      res.status(500).json({ message: 'Failed to retrieve settings' });
    }
  });

  app.post("/api/admin/settings", requireAdmin, async (req, res) => {
    try {
      const settingsData = req.body;
      console.log('[API] Received settings update request:', settingsData);

      // Map frontend data to backend structure
      const mappedSettings = {
        store: {
          name: settingsData.companyInfo?.name,
          description: settingsData.companyInfo?.description,
          contactEmail: settingsData.companyInfo?.email,
          contactPhone: settingsData.companyInfo?.phone,
          // You might need to add other fields here if they exist in your schema
        },
        mpesa: settingsData.mpesa,
        deliveryFee: settingsData.deliveryFee,
        // Assuming socialLinks and whatsappNumber are to be stored as their own keys
        socialLinks: settingsData.socialLinks,
        whatsappNumber: settingsData.whatsappNumber,
        manualPayment: settingsData.manualPayment,
        companyInfo: settingsData.companyInfo,
      };

      console.log('[API] Mapped settings for saving:', mappedSettings);
      const savedSettings = await settingsService.saveSettings(mappedSettings);
      res.json(savedSettings);
    } catch (error) {
      console.error('Failed to save settings:', error);
      res.status(500).json({ message: 'Failed to save settings' });
    }
  });

  // Profile creation route (server-side, bypasses RLS)
  app.post("/api/profile/create", async (req, res) => {
    try {
      const { userId, username, phone, allowMarketingUpdates } = req.body;
      
      if (!userId) {
        return res.status(400).json({ message: "User ID is required" });
      }
      
      // Use server-side Supabase client to bypass RLS
      const { data, error } = await supabase
        .from('user_profiles')
        .insert({
          id: userId,
          username: username || null,
          phone: phone || null,
          allow_marketing_updates: allowMarketingUpdates || false,
        })
        .select()
        .single();
      
      if (error) {
        console.error('Server-side profile creation error:', error);
        return res.status(500).json({ message: "Failed to create profile", error: error.message });
      }
      
      res.status(201).json(data);
    } catch (error) {
      console.error('Profile creation route error:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Auth callback route for email verification
  app.get("/auth/callback", async (req, res) => {
    try {
      const { access_token, refresh_token, type } = req.query;
      
      if (type === 'signup') {
        // Handle email verification success
        res.send(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>Email Verified - Lady Beauty</title>
            <style>
              body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
              .success { color: #10b981; font-size: 24px; margin-bottom: 20px; }
              .message { color: #374151; margin-bottom: 30px; }
              .button { background: #8b5cf6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; }
            </style>
          </head>
          <body>
            <div class="success">✅ Email Verified Successfully!</div>
            <div class="message">Your account has been activated. You can now sign in to your account.</div>
            <a href="/" class="button">Go to Homepage</a>
            <script>
              setTimeout(() => {
                window.location.href = '/';
              }, 3000);
            </script>
          </body>
          </html>
        `);
      } else {
        res.redirect('/');
      }
    } catch (error) {
      console.error('Auth callback error:', error);
      res.redirect('/');
    }
  });

  // Add after other admin routes
  app.get("/api/admin/openai-key", requireAdmin, async (req, res) => {
    try {
      const { settingsService } = await import('./services/settings');
      const aiSettings = await settingsService.getAISettings();
      res.json({
        apiKey: aiSettings.apiKey ? `****${aiSettings.apiKey.slice(-4)}` : "",
        provider: aiSettings.provider,
        model: aiSettings.model,
      });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch AI key" });
    }
  });

  app.post("/api/admin/openai-key", requireAdmin, async (req, res) => {
    try {
      const { newKey, provider, model } = req.body;
      if (newKey && typeof newKey !== "string") {
        return res.status(400).json({ message: "API key must be a string" });
      }
      if (provider && typeof provider !== "string") {
        return res.status(400).json({ message: "Provider must be a string" });
      }
      if (model && typeof model !== "string") {
        return res.status(400).json({ message: "Model must be a string" });
      }
      const { settingsService } = await import('./services/settings');
      await settingsService.updateAISettings({
        apiKey: newKey,
        provider,
        model,
      });
      res.json({ message: "AI settings updated successfully" });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to update AI settings" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}