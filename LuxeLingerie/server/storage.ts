import { 
  users, 
  products, 
  wishlistItems, 
  chatMessages, 
  banners,
  orders,
  type User, 
  type InsertUser, 
  type Product, 
  type InsertProduct,
  type WishlistItem,
  type InsertWishlistItem,
  type ChatMessage,
  type InsertChatMessage,
  type Banner,
  type InsertBanner,
  type Order,
  type InsertOrder
} from "@shared/schema";

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByPhone(phone: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, updates: Partial<InsertUser>): Promise<User | undefined>;

  // Product operations
  getProducts(filters?: {
    moods?: string[];
    sizes?: string[];
    colors?: string[];
    category?: string;
    priceRange?: [number, number];
    search?: string;
    featured?: boolean;
  }): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: number): Promise<boolean>;

  // Wishlist operations
  getWishlistItems(userId: number): Promise<(WishlistItem & { product: Product })[]>;
  addToWishlist(item: InsertWishlistItem): Promise<WishlistItem>;
  removeFromWishlist(userId: number, productId: number): Promise<boolean>;

  // Order operations
  getOrders(userId: number): Promise<Order[]>;
  createOrder(order: InsertOrder): Promise<Order>;
  getOrder(id: number): Promise<Order | undefined>;

  // Chat operations
  saveChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  getChatHistory(sessionId: string): Promise<ChatMessage[]>;

  // Banner operations
  getBanners(): Promise<Banner[]>;
  createBanner(banner: InsertBanner): Promise<Banner>;
  updateBanner(id: number, banner: Partial<InsertBanner>): Promise<Banner | undefined>;
  deleteBanner(id: number): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private products: Map<number, Product>;
  private wishlistItems: Map<number, WishlistItem>;
  private chatMessages: Map<number, ChatMessage>;
  private banners: Map<number, Banner>;
  private orders: Map<number, Order>;
  private currentId: { users: number; products: number; wishlist: number; chat: number; banners: number; orders: number };

  constructor() {
    this.users = new Map();
    this.products = new Map();
    this.wishlistItems = new Map();
    this.chatMessages = new Map();
    this.banners = new Map();
    this.orders = new Map();
    this.currentId = { users: 1, products: 1, wishlist: 1, chat: 1, banners: 1, orders: 1 };
    this.seedData();
  }

  private seedData() {
    // Create admin user
    const adminUser: User = {
      id: this.currentId.users++,
      username: "mresh",
      password: "wedcvbnm,./", // In production, this should be hashed
      phone: "+254700000000",
      isAdmin: true,
      allowMarketingUpdates: true,
      createdAt: new Date(),
    };
    this.users.set(adminUser.id, adminUser);

    // Create sample user
    const sampleUser: User = {
      id: this.currentId.users++,
      username: "Peter",
      password: "password123",
      phone: "+254711111111",
      isAdmin: false,
      allowMarketingUpdates: false,
      createdAt: new Date(),
    };
    this.users.set(sampleUser.id, sampleUser);

    // Seed sample products
    const sampleProducts: Product[] = [
      {
        id: this.currentId.products++,
        name: "Lace Balconette Bra",
        description: "Delicate lace with push-up support for confidence and elegance",
        price: 4500, // KSh 4,500
        salePrice: null,
        images: [
          "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&h=800",
          "https://images.unsplash.com/photo-1566479179817-b7b2de738b7e?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&h=800"
        ],
        sizes: ["32A", "34B", "36C", "38D"],
        colors: ["Nude", "Black", "White"],
        moods: ["romantic", "elegant"],
        category: "bras",
        in_stock: true,
        featured: true,
        tags: ["lace", "push-up"],
        createdAt: new Date(),
      },
      {
        id: this.currentId.products++,
        name: "Strappy Chemise",
        description: "Sultry burgundy with intricate straps for confidence",
        price: 6000, // KSh 6,000
        salePrice: 5000, // KSh 5,000 sale price
        images: [
          "https://images.unsplash.com/photo-1594549292-fb6e580ea5ba?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&h=800"
        ],
        sizes: ["XS", "S", "M", "L", "XL"],
        colors: ["Burgundy", "Black"],
        moods: ["sexy", "sassy"],
        category: "chemises",
        in_stock: true,
        featured: true,
        tags: ["strappy", "mesh"],
        createdAt: new Date(),
      },
      {
        id: this.currentId.products++,
        name: "Lace Underwire Bra",
        description: "Premium comfort with elegant design",
        price: 4800, // KSh 4,800
        salePrice: null,
        images: [
          "https://images.unsplash.com/photo-1594998893017-36147c634b2b?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&h=700"
        ],
        sizes: ["32B", "34C", "36D", "38DD"],
        colors: ["Blush", "Black", "White"],
        moods: ["elegant", "romantic"],
        category: "bras",
        in_stock: true,
        featured: true,
        tags: ["underwire", "comfort"],
        createdAt: new Date(),
      },
    ];

    sampleProducts.forEach(product => {
      this.products.set(product.id, product);
    });

    // Seed sample banner
    const sampleBanner: Banner = {
      id: this.currentId.banners++,
      title: "Unveiling Confidence & Elegance",
      subtitle: "Discover our curated collection of luxurious lingerie",
      image_url: "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&h=800",
      button_text: "SHOP NOW",
      button_link: "#products",
      is_active: true,
      order: 1,
      createdAt: new Date(),
    };
    this.banners.set(sampleBanner.id, sampleBanner);
  }

  // User operations
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async getUserByPhone(phone: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.phone === phone);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentId.users++;
    const user: User = { 
      ...insertUser, 
      id, 
      phone: insertUser.phone || null,
      isAdmin: false,
      allowMarketingUpdates: false,
      createdAt: new Date() 
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: number, updates: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;

    const updatedUser = { ...user, ...updates };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  // Product operations
  async getProducts(filters?: {
    moods?: string[];
    sizes?: string[];
    colors?: string[];
    category?: string;
    priceRange?: [number, number];
    search?: string;
    featured?: boolean;
  }): Promise<Product[]> {
    let products = Array.from(this.products.values());

    if (filters) {
      if (filters.moods?.length) {
        products = products.filter(p => 
          filters.moods!.some(mood => p.moods.includes(mood))
        );
      }
      if (filters.sizes?.length) {
        products = products.filter(p => 
          filters.sizes!.some(size => p.sizes.includes(size))
        );
      }
      if (filters.colors?.length) {
        products = products.filter(p => 
          filters.colors!.some(color => p.colors.includes(color))
        );
      }
      if (filters.category) {
        products = products.filter(p => p.category === filters.category);
      }
      if (filters.priceRange) {
        const [min, max] = filters.priceRange;
        products = products.filter(p => {
          const price = p.salePrice || p.price;
          return price >= min && price <= max;
        });
      }
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        products = products.filter(p => 
          p.name.toLowerCase().includes(searchLower) ||
          p.description.toLowerCase().includes(searchLower) ||
          (p.tags?.some(tag => tag.toLowerCase().includes(searchLower)) || false)
        );
      }
      if (filters.featured !== undefined) {
        products = products.filter(p => p.featured === filters.featured);
      }
    }

    return products.sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getProduct(id: number): Promise<Product | undefined> {
    return this.products.get(id);
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    const id = this.currentId.products++;
    const product: Product = { 
      ...insertProduct, 
      id, 
      salePrice: insertProduct.salePrice ?? null,
      in_stock: insertProduct.in_stock ?? true,
      featured: insertProduct.featured ?? false,
      tags: insertProduct.tags ?? [],
      createdAt: new Date() 
    };
    this.products.set(id, product);
    return product;
  }

  async updateProduct(id: number, updates: Partial<InsertProduct>): Promise<Product | undefined> {
    const product = this.products.get(id);
    if (!product) return undefined;

    const updatedProduct = { ...product, ...updates };
    this.products.set(id, updatedProduct);
    return updatedProduct;
  }

  async deleteProduct(id: number): Promise<boolean> {
    return this.products.delete(id);
  }

  // Wishlist operations
  async getWishlistItems(userId: number): Promise<(WishlistItem & { product: Product })[]> {
    const items = Array.from(this.wishlistItems.values())
      .filter(item => Number(item.userId) === userId);
    
    return items.map(item => {
      const product = this.products.get(item.productId!);
      return { ...item, product: product! };
    }).filter(item => item.product);
  }

  async addToWishlist(insertItem: InsertWishlistItem): Promise<WishlistItem> {
    const id = this.currentId.wishlist++;
    const item: WishlistItem = { 
      ...insertItem, 
      id, 
      userId: insertItem.userId ?? null,
      productId: insertItem.productId ?? null,
      createdAt: new Date() 
    };
    this.wishlistItems.set(id, item);
    return item;
  }

  async removeFromWishlist(userId: number, productId: number): Promise<boolean> {
    const item = Array.from(this.wishlistItems.entries())
      .find(([, item]) => Number(item.userId) === userId && Number(item.productId) === productId);
    
    if (item) {
      this.wishlistItems.delete(item[0]);
      return true;
    }
    return false;
  }

  // Order operations
  async getOrders(userId: number): Promise<Order[]> {
    return Array.from(this.orders.values())
      .filter(order => order.userId === userId);
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const id = this.currentId.orders++;
    const newOrder: Order = { 
      ...order, 
      id, 
      userId: order.userId ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
      phone: order.phone ?? null,
      status: order.status ?? 'pending',
      shippingAddress: order.shippingAddress ?? {},
      deliveryAddress: order.deliveryAddress ?? order.shippingAddress ?? {},
      paymentStatus: order.paymentStatus ?? 'pending',
      customerName: order.customerName ?? null,
      customerEmail: order.customerEmail ?? null,
      customerPhone: order.customerPhone ?? null,
      guestPhone: order.guestPhone ?? null,
      guestOrderTrackingId: order.guestOrderTrackingId ?? null,
      notes: order.notes ?? null,
      mpesaReceiptNumber: order.mpesaReceiptNumber ?? null,
      adminNotes: order.adminNotes ?? null,
    };
    this.orders.set(id, newOrder);
    return newOrder;
  }

  async getOrder(id: number): Promise<Order | undefined> {
    return this.orders.get(id);
  }

  // Chat operations
  async saveChatMessage(insertMessage: InsertChatMessage): Promise<ChatMessage> {
    const id = this.currentId.chat++;
    const message: ChatMessage = { 
      ...insertMessage, 
      id, 
      createdAt: new Date() 
    };
    this.chatMessages.set(id, message);
    return message;
  }

  async getChatHistory(sessionId: string): Promise<ChatMessage[]> {
    return Array.from(this.chatMessages.values())
      .filter(msg => msg.sessionId === sessionId)
      .sort((a, b) => (a.createdAt?.getTime() || 0) - (b.createdAt?.getTime() || 0));
  }

  // Banner operations
  async getBanners(): Promise<Banner[]> {
    return Array.from(this.banners.values())
      .filter(banner => banner.is_active)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  async createBanner(insertBanner: InsertBanner): Promise<Banner> {
    const id = this.currentId.banners++;
    const banner: Banner = { 
      ...insertBanner, 
      id, 
      subtitle: insertBanner.subtitle ?? null,
      image_url: insertBanner.image_url ?? "",
      button_text: insertBanner.button_text ?? null,
      button_link: insertBanner.button_link ?? null,
      is_active: insertBanner.is_active ?? true,
      order: insertBanner.order ?? 0,
      createdAt: new Date(),
    };
    this.banners.set(id, banner);
    return banner;
  }

  async updateBanner(id: number, updates: Partial<InsertBanner>): Promise<Banner | undefined> {
    const banner = this.banners.get(id);
    if (!banner) return undefined;

    const updatedBanner = { ...banner, ...updates };
    this.banners.set(id, updatedBanner);
    return updatedBanner;
  }

  async deleteBanner(id: number): Promise<boolean> {
    return this.banners.delete(id);
  }
}

export const storage = new MemStorage();
