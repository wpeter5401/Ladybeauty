// Mood options for filtering
export const MOOD_OPTIONS = [
  { value: "sassy", label: "Sassy", emoji: "✨" },
  { value: "sexy", label: "Sexy", emoji: "🔥" },
  { value: "romantic", label: "Romantic", emoji: "💕" },
  { value: "elegant", label: "Elegant", emoji: "👑" },
];

// Size options for products
export const SIZE_OPTIONS = [
  "XS", "S", "M", "L", "XL", "XXL",
  "32A", "32B", "32C", "32D",
  "34A", "34B", "34C", "34D", "34DD",
  "36A", "36B", "36C", "36D", "36DD",
  "38A", "38B", "38C", "38D", "38DD",
  "40B", "40C", "40D", "40DD",
];

// Color options with hex values for display
export const COLOR_OPTIONS = [
  { name: "Black", value: "black", hex: "#000000" },
  { name: "White", value: "white", hex: "#FFFFFF" },
  { name: "Nude", value: "nude", hex: "#F5E6D3" },
  { name: "Blush", value: "blush", hex: "#F4C2A1" },
  { name: "Burgundy", value: "burgundy", hex: "#800020" },
  { name: "Red", value: "red", hex: "#DC2626" },
  { name: "Pink", value: "pink", hex: "#EC4899" },
  { name: "Purple", value: "purple", hex: "#9333EA" },
  { name: "Blue", value: "blue", hex: "#3B82F6" },
  { name: "Green", value: "green", hex: "#10B981" },
  { name: "Gold", value: "gold", hex: "#F59E0B" },
  { name: "Silver", value: "silver", hex: "#9CA3AF" },
];

// Price range in cents (KSh)
export const PRICE_RANGE: [number, number] = [200000, 1500000]; // KSh 2,000 - KSh 15,000

// Product categories
export const PRODUCT_CATEGORIES = [
  "bras",
  "chemises",
  "bodysuits",
  "sleepwear",
  "sets",
  "panties",
  "corsets",
  "robes",
  "accessories",
];

// Sort options for product grid
export const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "price-low", label: "Price: Low to High" },
  { value: "price-high", label: "Price: High to Low" },
  { value: "newest", label: "Newest First" },
  { value: "popular", label: "Most Popular" },
  { value: "rating", label: "Highest Rated" },
];

// M-Pesa phone number validation regex
export const MPESA_PHONE_REGEX = /^(\+254|254|0)([17]\d{8})$/;

// WhatsApp business number for Kenya
export const WHATSAPP_BUSINESS_NUMBER = "+254700000000";

// Company information
export const COMPANY_INFO = {
  name: "Lady Beauty",
  tagline: "Unveiling Confidence & Elegance",
  description: "Celebrating confidence and elegance through luxurious lingerie that makes every woman feel beautiful and empowered.",
  email: "hello@ladybeauty.co.ke",
  phone: "+254700000000",
  address: "Nairobi, Kenya",
  socialMedia: {
    instagram: "https://instagram.com/ladybeautyke",
    facebook: "https://facebook.com/ladybeautyke",
    twitter: "https://twitter.com/ladybeautyke",
    whatsapp: `https://wa.me/${WHATSAPP_BUSINESS_NUMBER.replace("+", "")}`,
  },
};

// AI Assistant configuration
export const AI_ASSISTANT_CONFIG = {
  name: "Mrs.L",
  title: "Your Personal Stylist",
  welcomeMessage: "Hi! I'm Mrs.L, your personal lingerie stylist. How can I help you find something beautiful today? 💕",
  quickQuestions: [
    "Find my size",
    "Style advice", 
    "Gift ideas",
    "Romantic sets",
    "Everyday comfort",
    "Special occasions",
    "Color matching",
    "Care instructions",
  ],
  maxChatHistory: 10,
};

// Payment methods
export const PAYMENT_METHODS = [
  {
    id: "mpesa",
    name: "M-Pesa",
    description: "Pay securely with your mobile money",
    icon: "mobile",
    enabled: true,
  },
  {
    id: "card",
    name: "Credit/Debit Card",
    description: "Visa, Mastercard accepted",
    icon: "credit-card",
    enabled: false, // Disabled for MVP
  },
  {
    id: "bank",
    name: "Bank Transfer",
    description: "Direct bank transfer",
    icon: "building",
    enabled: false, // Disabled for MVP
  },
];

// Shipping options
export const SHIPPING_OPTIONS = [
  {
    id: "standard",
    name: "Standard Delivery",
    description: "3-5 business days",
    price: 0, // Free shipping
    estimatedDays: "3-5",
  },
  {
    id: "express",
    name: "Express Delivery",
    description: "1-2 business days",
    price: 50000, // KSh 500
    estimatedDays: "1-2",
  },
  {
    id: "same-day",
    name: "Same Day Delivery",
    description: "Within Nairobi CBD",
    price: 100000, // KSh 1,000
    estimatedDays: "Same day",
    restricted: true, // Only for certain areas
  },
];

// Feature flags for MVP
export const FEATURE_FLAGS = {
  aiAssistant: true,
  wishlist: true,
  quickView: true,
  socialSharing: true,
  mobileApp: false,
  multiCurrency: false,
  subscriptions: false,
  reviews: false, // Disabled for MVP
  rewards: false, // Disabled for MVP
};

// API endpoints
export const API_ENDPOINTS = {
  products: "/api/products",
  wishlist: "/api/wishlist",
  chat: "/api/chat",
  auth: "/api/auth",
  banners: "/api/banners",
  search: "/api/search",
} as const;

// Local storage keys
export const STORAGE_KEYS = {
  chatSession: "lady_beauty_chat_session",
  recentSearches: "lady_beauty_recent_searches",
  userPreferences: "lady_beauty_user_preferences",
  cartItems: "lady_beauty_cart",
} as const;

// Animation durations (in milliseconds)
export const ANIMATION_DURATIONS = {
  fast: 150,
  normal: 300,
  slow: 500,
  pageTransition: 200,
} as const;

// Breakpoints (matching Tailwind CSS)
export const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
} as const;
