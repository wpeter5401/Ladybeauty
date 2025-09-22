import type { Express, Request } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { supabaseProductService } from "./services/supabase";
import { getMrsLResponse, getProductSearchSuggestions } from "./services/openai";
import { 
  insertProductSchema, 
  insertWishlistItemSchema, 
  insertChatMessageSchema,
  insertBannerSchema 
} from "@shared/schema";
import multer from 'multer';
import path from 'path';
import { promises as fs } from 'fs';
import { supabase } from "./services/supabase";
import * as supabaseBanners from "./services/supabase-banners";
import { settingsService } from './services/settings';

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
  // Authentication middleware
  const requireAuth = (req: Request & { session: { userId?: number } }, res: any, next: any) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    next();
  };

  const requireAdmin = async (req: any, res: any, next: any) => {
    try {
      // Get the authorization header
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const token = authHeader.substring(7);
      
      // Verify the JWT token with Supabase
      const { data: { user }, error } = await supabase.auth.getUser(token);
      
      if (error || !user) {
        return res.status(401).json({ message: "Invalid token" });
      }

      // Check if user is admin by looking up in user_profiles table
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('is_admin')
        .eq('id', user.id)
        .single();

      if (profileError || !profile?.is_admin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      // Add user info to request for later use
      req.user = user;
      req.isAdmin = true;
      next();
    } catch (error) {
      console.error('Admin check error:', error);
      return res.status(500).json({ message: "Authentication error" });
    }
  };

  // Auth routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { username, password, phone } = req.body;

      if (!username || !password) {
        return res.status(400).json({ message: "Username and password are required" });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        return res.status(409).json({ message: "Username already exists" });
      }

      // Create new user
      const user = await storage.createUser({ username, password, phone });
      req.session.userId = user.id;

      res.status(201).json({ 
        user: { id: user.id, username: user.username, isAdmin: user.isAdmin } 
      });
    } catch (error) {
      res.status(500).json({ message: "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password, phone } = req.body;

      let user;
      if (phone) {
        // M-Pesa phone number login
        user = await storage.getUserByPhone(phone);
        if (!user) {
          // Create new user with phone number
          user = await storage.createUser({ 
            username: phone, 
            password: "temp", 
            phone 
          });
        }
      } else {
        // Traditional login
        user = await storage.getUserByUsername(username);
        if (!user || user.password !== password) {
          return res.status(401).json({ message: "Invalid credentials" });
        }
      }

      req.session.userId = user.id;
      res.json({ user: { id: user.id, username: user.username, isAdmin: user.isAdmin } });
    } catch (error) {
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ message: "Logged out successfully" });
    });
  });

  app.get("/api/auth/me", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ 
      user: { 
        id: user.id, 
        username: user.username, 
        phone: user.phone,
        isAdmin: user.isAdmin,
        allowMarketingUpdates: user.allowMarketingUpdates
      } 
    });
  });

  // Profile routes
  app.put("/api/profile", requireAuth, async (req: any, res) => {
    try {
      const { username, phone, allowMarketingUpdates } = req.body;
      const updates: any = {};
      
      if (username !== undefined) updates.username = username;
      if (phone !== undefined) updates.phone = phone;
      if (allowMarketingUpdates !== undefined) updates.allowMarketingUpdates = allowMarketingUpdates;

      const updatedUser = await storage.updateUser(req.session.userId!, updates);
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json({ 
        user: { 
          id: updatedUser.id, 
          username: updatedUser.username, 
          phone: updatedUser.phone,
          isAdmin: updatedUser.isAdmin,
          allowMarketingUpdates: updatedUser.allowMarketingUpdates
        } 
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Phone verification routes
  app.post("/api/auth/send-otp", async (req, res) => {
    try {
      const { phone } = req.body;
      
      if (!phone) {
        return res.status(400).json({ message: "Phone number is required" });
      }

      // Validate phone format (07XXXXXXXX or +2547XXXXXXXX)
      const phoneRegex = /^(07\d{8}|\+2547\d{8})$/;
      if (!phoneRegex.test(phone)) {
        return res.status(400).json({ 
          message: "Invalid phone format. Use 07XXXXXXXX or +2547XXXXXXXX" 
        });
      }

      // In a real app, you would send OTP via WhatsApp/SMS here
      // For demo purposes, we'll just return success
      res.json({ 
        message: "OTP sent successfully",
        // In production, don't return the OTP in response
        otp: "123456" // Demo OTP
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to send OTP" });
    }
  });

  app.post("/api/auth/verify-otp", async (req, res) => {
    try {
      const { phone, otp } = req.body;
      
      if (!phone || !otp) {
        return res.status(400).json({ message: "Phone and OTP are required" });
      }

      // In a real app, you would verify the OTP here
      // For demo purposes, we'll accept "123456" as valid
      if (otp !== "123456") {
        return res.status(400).json({ message: "Invalid OTP" });
      }

      // Find or create user
      let user = await storage.getUserByPhone(phone);
      if (!user) {
        user = await storage.createUser({ 
          username: phone, 
          password: "temp", 
          phone,
          allowMarketingUpdates: false
        });
      }

      req.session.userId = user.id;
      res.json({ 
        user: { 
          id: user.id, 
          username: user.username, 
          phone: user.phone,
          isAdmin: user.isAdmin,
          allowMarketingUpdates: user.allowMarketingUpdates
        } 
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to verify OTP" });
    }
  });

  // Order routes
  app.get("/api/orders", requireAuth, async (req: any, res) => {
    try {
      const orders = await storage.getOrders(req.session.userId!);
      res.json(orders);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  app.get("/api/orders/:id", requireAuth, async (req: any, res) => {
    try {
      const order = await storage.getOrder(parseInt(req.params.id));
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      
      // Ensure user can only access their own orders
      if (order.userId !== req.session.userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      res.json(order);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch order" });
    }
  });

  app.post("/api/orders", requireAuth, async (req: any, res) => {
    try {
      const { items, totalAmount, shippingAddress, paymentMethod, phone, notes } = req.body;
      
      if (!items || !totalAmount || !paymentMethod) {
        return res.status(400).json({ message: "Missing required order information" });
      }

      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      const order = await storage.createOrder({
        userId: req.session.userId!,
        orderNumber,
        status: "pending",
        totalAmount,
        items,
        shippingAddress,
        paymentMethod,
        paymentStatus: "pending",
        phone,
        notes
      });

      res.status(201).json(order);
    } catch (error) {
      res.status(500).json({ message: "Failed to create order" });
    }
  });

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
      };

      const products = await supabaseProductService.getProducts(filters);
      res.json(products);
    } catch (error) {
      console.error('Error fetching products:', error);
      res.status(500).json({ message: "Failed to fetch products" });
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

  // Wishlist routes
  app.get("/api/wishlist", requireAuth, async (req: any, res) => {
    try {
      const items = await storage.getWishlistItems(req.session.userId!);
      res.json(items);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch wishlist" });
    }
  });

  app.post("/api/wishlist", requireAuth, async (req: any, res) => {
    try {
      const itemData = insertWishlistItemSchema.parse({
        ...req.body,
        userId: req.session.userId
      });
      const item = await storage.addToWishlist(itemData);
      res.status(201).json(item);
    } catch (error) {
      res.status(400).json({ message: "Failed to add to wishlist" });
    }
  });

  app.delete("/api/wishlist/:productId", requireAuth, async (req: any, res) => {
    try {
      const success = await storage.removeFromWishlist(
        req.session.userId!, 
        parseInt(req.params.productId)
      );
      if (!success) {
        return res.status(404).json({ message: "Wishlist item not found" });
      }
      res.json({ message: "Removed from wishlist" });
    } catch (error) {
      res.status(500).json({ message: "Failed to remove from wishlist" });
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

      // Check if OpenAI API key is configured
      const { settingsService } = await import('./services/settings');
      const openaiKey = await settingsService.getOpenAIKey();
      if (!openaiKey) {
        console.error("OpenAI API key not configured");
        return res.json({
          message: "Mrs.L is temporarily unavailable. Please check with admin that the OpenAI API key is configured.",
          suggestions: ["Contact admin", "Try again later"],
          shouldHandoffToWhatsApp: true,
        });
      }

      // Get chat history
      const history = await storage.getChatHistory(sessionId);

      // Get current products for context
      const products = await supabaseProductService.getProducts({ featured: true });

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

      // Get AI response with admin context
      const aiResponse = await getMrsLResponse(message, history, { 
        currentProducts: products,
        isAdmin: isAdmin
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
      res.status(500).json({ 
        message: "Mrs.L is having trouble right now. Please try again in a moment.",
        suggestions: ["Try again", "Contact WhatsApp support"],
        shouldHandoffToWhatsApp: true,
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
        whatsappNumber: settingsData.whatsappNumber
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
      const key = await settingsService.getOpenAIKey();
      res.json({ apiKey: key ? `****${key.slice(-4)}` : "" });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch OpenAI key" });
    }
  });

  app.post("/api/admin/openai-key", requireAdmin, async (req, res) => {
    try {
      const { newKey } = req.body;
      if (!newKey || typeof newKey !== "string") {
        return res.status(400).json({ message: "API key is required" });
      }
      const { settingsService } = await import('./services/settings');
      await settingsService.updateOpenAIKey(newKey);
      res.json({ message: "OpenAI API key updated successfully" });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to update OpenAI key" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}