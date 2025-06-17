import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { getMrsLResponse, getProductSearchSuggestions } from "./services/openai";
import { 
  insertProductSchema, 
  insertWishlistItemSchema, 
  insertChatMessageSchema,
  insertBannerSchema 

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), 'uploads');
const upload = multer({
  storage: multer.diskStorage({
    destination: async (req, file, cb) => {
      try {
        await fs.mkdir(uploadDir, { recursive: true });
        cb(null, uploadDir);
      } catch (error) {
        cb(error, uploadDir);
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


} from "@shared/schema";
import multer from 'multer';
import path from 'path';
import { promises as fs } from 'fs';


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
    if (!req.session.userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) {
      return res.status(403).json({ message: "Admin access required" });
    }
    next();
  };

  // Auth routes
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

    res.json({ user: { id: user.id, username: user.username, isAdmin: user.isAdmin } });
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

      const products = await storage.getProducts(filters);
      res.json(products);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.get("/api/products/:id", async (req, res) => {
    try {
      const product = await storage.getProduct(parseInt(req.params.id));
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  app.post("/api/products", requireAdmin, async (req, res) => {
    try {
      const productData = insertProductSchema.parse(req.body);
      const product = await storage.createProduct(productData);
      res.status(201).json(product);
    } catch (error) {
      res.status(400).json({ message: "Invalid product data" });
    }
  });

  app.put("/api/products/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = insertProductSchema.partial().parse(req.body);
      const product = await storage.updateProduct(id, updates);

      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      res.json(product);
    } catch (error) {
      res.status(400).json({ message: "Invalid update data" });
    }
  });

  app.delete("/api/products/:id", requireAdmin, async (req, res) => {
    try {
      const success = await storage.deleteProduct(parseInt(req.params.id));
      if (!success) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json({ message: "Product deleted successfully" });
    } catch (error) {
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
      if (!process.env.OPENAI_API_KEY) {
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
      const products = await storage.getProducts({ featured: true });

      // Get AI response
      const aiResponse = await getMrsLResponse(message, history, { currentProducts: products });
      console.log("Mrs.L response:", aiResponse);

      // Save chat message
      await storage.saveChatMessage({
        sessionId,
        message,
        response: aiResponse.message,
      });

      res.json(aiResponse);
    } catch (error) {
      console.error("Chat error:", error);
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


      res.status(500).json({ message: "Failed to get search suggestions" });
    }
  });

  // Banner routes
  app.get("/api/banners", async (req, res) => {
    try {
      const banners = await storage.getBanners();
      res.json(banners);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch banners" });
    }
  });

  app.post("/api/banners", requireAdmin, async (req, res) => {
    try {
      const bannerData = insertBannerSchema.parse(req.body);
      const banner = await storage.createBanner(bannerData);
      res.status(201).json(banner);
    } catch (error) {
      res.status(400).json({ message: "Invalid banner data" });
    }
  });

  app.put("/api/banners/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = insertBannerSchema.partial().parse(req.body);
      const banner = await storage.updateBanner(id, updates);

      if (!banner) {
        return res.status(404).json({ message: "Banner not found" });
      }

      res.json(banner);
    } catch (error) {
      res.status(400).json({ message: "Invalid update data" });
    }
  });

  app.delete("/api/banners/:id", requireAdmin, async (req, res) => {
    try {
      const success = await storage.deleteBanner(parseInt(req.params.id));
      if (!success) {
        return res.status(404).json({ message: "Banner not found" });
      }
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
  app.get("/api/admin/settings", async (req, res) => {
    try {
      const { settingsService } = await import('./services/settings');
      const settings = await settingsService.getSettings();

      // Mask sensitive data
      const safeSettings = {
        ...settings,
        mpesa: {
          ...settings.mpesa,
          consumerKey: settings.mpesa.consumerKey ? "****" + settings.mpesa.consumerKey.slice(-4) : "",
          consumerSecret: settings.mpesa.consumerSecret ? "****" + settings.mpesa.consumerSecret.slice(-4) : "",
          passkey: settings.mpesa.passkey ? "****" + settings.mpesa.passkey.slice(-4) : "",
        }
      };

      res.json(safeSettings);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch settings" });
    }
  });

  app.post("/api/admin/settings", requireAdmin, async (req, res) => {
    try {
      const { settingsService } = await import('./services/settings');
      const updatedSettings = await settingsService.saveSettings(req.body);

      res.json({ 
        message: "Settings updated successfully",
        settings: updatedSettings
      });
    } catch (error) {
      console.error('Settings update error:', error);
      res.status(500).json({ message: "Failed to update settings" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}