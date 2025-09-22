import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertProductSchema, insertBannerSchema, type Product, type Banner, type Order } from "@shared/schema";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Edit, Plus, Upload, FileText } from "lucide-react";
import { SIZE_OPTIONS, COLOR_OPTIONS, MOOD_OPTIONS } from "@/lib/constants";
import { Switch } from "@/components/ui/switch";
import { CardDescription } from "@/components/ui/card";
import { supabase } from "@/lib/supabaseClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLocation } from "wouter";

// Predefined categories
const CATEGORIES = [
  "Bras",
  "Panties", 
  "Chemises",
  "Babydolls",
  "Corsets",
  "Robes",
  "Sets",
  "Accessories"
];

const productFormSchema = z.object({
  name: z.string(),
  description: z.string(),
  price: z.number().or(z.string().transform(val => parseInt(val))),
  salePrice: z.number().optional().or(z.string().optional().transform(val => val ? parseInt(val) : undefined)),
  images: z.array(z.string()),
  sizes: z.array(z.string()),
  colors: z.array(z.string()),
  moods: z.array(z.string()),
  category: z.string(),
  tags: z.array(z.string()),
  in_stock: z.boolean().optional(),
  featured: z.boolean().optional(),
});

const settingsFormSchema = z.object({
  whatsappNumber: z.string().optional(),
  socialLinks: z.object({
    instagram: z.string().optional(),
    facebook: z.string().optional(),
    twitter: z.string().optional(),
  }).optional(),
  companyInfo: z.object({
    name: z.string().optional(),
    tagline: z.string().optional(),
    description: z.string().optional(),
    email: z.string().optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
  }).optional(),
  deliveryFee: z.object({
    nairobi: z.number().or(z.string().transform(val => parseInt(val))).default(300),
    other: z.number().or(z.string().transform(val => parseInt(val))).default(450),
  }),
  mpesa: z.object({
    consumerKey: z.string().optional(),
    consumerSecret: z.string().optional(),
    businessShortCode: z.string().optional(),
    passkey: z.string().optional(),
    callbackUrl: z.string().optional(),
    enabled: z.boolean().default(false),
    environment: z.enum(["sandbox", "live"]).default("sandbox"),
  })
});

const bannerFormSchema = z.object({
  title: z.string(),
  subtitle: z.string().optional(),
  imageUrl: z.string(),
  buttonText: z.string().optional(),
  buttonLink: z.string().optional(),
  isActive: z.boolean().optional(),
  order: z.number().optional(),
});

type ProductWithInStock = Product & { in_stock: boolean };

// Update settingsForm to use correct type
type SettingsFormType = z.infer<typeof settingsFormSchema>;

// Helper to map snake_case banner fields to camelCase
const mapBannerFromApi = (banner: any) => ({
  ...banner,
  imageUrl: banner.image_url,
  buttonText: banner.button_text,
  buttonLink: banner.button_link,
  isActive: banner.is_active,
});

export default function Admin() {
  const { toast } = useToast();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductWithInStock | null>(null);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [customCategory, setCustomCategory] = useState("");
  const [customColor, setCustomColor] = useState("");
  const [customMood, setCustomMood] = useState("");
  const [customTag, setCustomTag] = useState("");
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  // OpenAI key state
  const [openAIKey, setOpenAIKey] = useState("");
  const [maskedOpenAIKey, setMaskedOpenAIKey] = useState("");
  const [openAIKeyStatus, setOpenAIKeyStatus] = useState<string | null>(null);
  const [openAIKeyError, setOpenAIKeyError] = useState<string | null>(null);
  const [openAIKeyLoading, setOpenAIKeyLoading] = useState(false);
  const [, setLocation] = useLocation();

  // Check authentication and admin status
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        setIsAuthenticated(true);
        
        // Check if user is admin
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('is_admin')
          .eq('id', user.id)
          .single();
        
        if (profile?.is_admin) {
          setIsAdmin(true);
        } else {
          // If user is not admin, sign them out and redirect to admin login
          await supabase.auth.signOut();
          setIsAuthenticated(false);
          setIsAdmin(false);
          setLocation('/admin/login');
          toast({ 
            title: "Access Denied", 
            description: "You are not an administrator.",
            variant: "destructive" 
          });
        }
      } else {
        // If no user, redirect to admin login
        setIsAuthenticated(false);
        setIsAdmin(false);
        setLocation('/admin/login');
      }
    };

    checkAuth();
  }, [setLocation, toast]);

  useEffect(() => {
    async function fetchOpenAIKey() {
      try {
        const res = await fetch("/api/admin/openai-key", { credentials: "include" });
        const data = await res.json();
        setMaskedOpenAIKey(data.apiKey || "");
      } catch (err) {
        setMaskedOpenAIKey("");
      }
    }
    fetchOpenAIKey();
  }, []);

  // Product form
  const productForm = useForm<z.infer<typeof productFormSchema>>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: "",
      description: "",
      price: 0,
      salePrice: undefined,
      images: [],
      sizes: [],
      colors: [],
      moods: [],
      category: "",
      tags: [],
      in_stock: true,
      featured: false,
    },
  });

  // Settings form
  const settingsForm = useForm<SettingsFormType>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: {
      whatsappNumber: "",
      socialLinks: {
        instagram: "",
        facebook: "",
        twitter: "",
      },
      companyInfo: {
        name: "Lady Beauty",
        tagline: "Unveiling Confidence & Elegance",
        description: "",
        email: "",
        phone: "",
        address: "",
      },
      deliveryFee: {
        nairobi: 300,
        other: 450,
      },
      mpesa: {
        consumerKey: "",
        consumerSecret: "",
        businessShortCode: "",
        passkey: "",
        callbackUrl: "",
        enabled: false,
        environment: "sandbox",
      }
    },
  });

  // Fetch current settings
  const { data: currentSettings } = useQuery<SettingsFormType>({
    queryKey: ["/api/admin/settings"],
    enabled: isAuthenticated && isAdmin,
  });

  // After fetching currentSettings, sync form values
  useEffect(() => {
    if (currentSettings) {
      // Map backend structure to form structure
      settingsForm.reset({
        whatsappNumber: currentSettings.whatsappNumber || "",
        socialLinks: {
          instagram: currentSettings.socialLinks?.instagram || "",
          facebook: currentSettings.socialLinks?.facebook || "",
          twitter: currentSettings.socialLinks?.twitter || "",
        },
        companyInfo: {
          name: currentSettings.store?.name || "Lady Beauty",
          tagline: currentSettings.store?.tagline || "Unveiling Confidence & Elegance",
          description: currentSettings.store?.description || "",
          email: currentSettings.store?.contactEmail || "",
          phone: currentSettings.store?.contactPhone || "",
          address: currentSettings.store?.address || "",
        },
        deliveryFee: {
          nairobi: currentSettings.deliveryFee?.nairobi ?? 300,
          other: currentSettings.deliveryFee?.other ?? 450,
        },
        mpesa: {
          consumerKey: currentSettings.mpesa?.consumerKey || "",
          consumerSecret: currentSettings.mpesa?.consumerSecret || "",
          businessShortCode: currentSettings.mpesa?.businessShortCode || "",
          passkey: currentSettings.mpesa?.passkey || "",
          callbackUrl: currentSettings.mpesa?.callbackUrl || "",
          enabled: currentSettings.mpesa?.enabled ?? false,
          environment: currentSettings.mpesa?.environment || "sandbox",
        }
      });
    }
  }, [currentSettings, settingsForm]);

  // Settings update mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (data: SettingsFormType) => {
      console.log('[Settings] Submitting update:', data);
      const response = await apiRequest("POST", "/api/admin/settings", data, true);
      const json = await response.json();
      console.log('[Settings] Server response:', json);
      return json;
    },
    onSuccess: (data) => {
      console.log('[Settings] Update success, new settings:', data);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] });
      toast({ title: "Settings updated successfully" });
    },
    onError: (error) => {
      console.error('[Settings] Update error:', error);
      toast({ title: "Failed to update settings", variant: "destructive" });
    },
  });

  // Banner form
  const bannerForm = useForm<z.infer<typeof bannerFormSchema>>({
    resolver: zodResolver(bannerFormSchema),
    defaultValues: {
      title: "",
      subtitle: "",
      imageUrl: "",
      buttonText: "",
      buttonLink: "",
      isActive: true,
      order: 0,
    },
  });

  // Queries
  const { data: products = [], refetch: refetchProducts } = useQuery<ProductWithInStock[]>({
    queryKey: ["/api/products"],
    enabled: isAuthenticated && isAdmin,
  });

  const { data: rawBanners = [], refetch: refetchBanners } = useQuery<Banner[]>({
    queryKey: ["/api/banners"],
    enabled: isAuthenticated && isAdmin,
  });
  const banners = rawBanners.map(mapBannerFromApi);

  // Add orders query for admin
  const { data: orders = [], refetch: refetchOrders } = useQuery<Order[]>({
    queryKey: ["/api/admin/orders"],
    enabled: isAuthenticated && isAdmin,
  });

  // Mutations
  const createProductMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/products", data, true);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      productForm.reset();
      setUploadedImages([]);
      toast({ title: "Product created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create product", variant: "destructive" });
    },
  });

  const updateProductMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("PUT", `/api/products/${editingProduct?.id}`, data, true);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setEditingProduct(null);
      productForm.reset();
      setUploadedImages([]);
      toast({ title: "Product updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update product", variant: "destructive" });
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (productId: number) => {
      const response = await apiRequest("DELETE", `/api/products/${productId}`, undefined, true);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({ title: "Product deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete product", variant: "destructive" });
    },
  });

  const mapBannerFormToApi = (data: any) => ({
    title: data.title,
    subtitle: data.subtitle,
    image_url: data.imageUrl,
    button_text: data.buttonText,
    button_link: data.buttonLink,
    is_active: data.isActive,
    order: data.order,
  });

  const uploadToCloudinary = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', 'LADYBEAUTYKENYA');
    formData.append('folder', 'STORE');
    // Use a unique public_id for cache busting
    const publicId = `banner_${Date.now()}_${file.name.replace(/\s/g, '_')}`;
    formData.append('public_id', publicId);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/dl1inhoku/image/upload`,
      { method: 'POST', body: formData }
    );
    if (!response.ok) throw new Error('Upload failed');
    const data = await response.json();
    // Add cache-busting param
    return `${data.secure_url}?t=${Date.now()}`;
  };

  // Helper to extract public_id from Cloudinary URL
  const extractCloudinaryPublicId = (url: string) => {
    // Example: https://res.cloudinary.com/dl1inhoku/image/upload/v1234567890/STORE/banner_123456_filename.jpg
    const match = url.match(/\/STORE\/([^.?/]+)/);
    return match ? `STORE/${match[1]}` : null;
  };

  // Delete image from Cloudinary
  const deleteFromCloudinary = async (publicId: string) => {
    // You need a backend endpoint or signed request for secure deletion.
    // This is a placeholder for a backend call:
    await fetch(`/api/cloudinary/delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ publicId }),
    });
  };

  const createBannerMutation = useMutation({
    mutationFn: async (data: any) => {
      const mapped = mapBannerFormToApi(data);
      const response = await apiRequest("POST", "/api/banners", mapped, true);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/banners"] });
      queryClient.refetchQueries({ queryKey: ["/api/banners"] });
      bannerForm.reset();
      toast({ title: "Banner created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create banner", variant: "destructive" });
    },
  });

  const updateBannerMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const mapped = mapBannerFormToApi(data);
      const response = await apiRequest("PUT", `/api/banners/${id}`, mapped, true);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/banners"] });
      queryClient.refetchQueries({ queryKey: ["/api/banners"] });
      setEditingBanner(null);
      bannerForm.reset();
      toast({ title: "Banner updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update banner", variant: "destructive" });
    },
  });

  const deleteBannerMutation = useMutation({
    mutationFn: async (id: number) => {
      // Find the banner to delete
      const banner = banners.find(b => b.id === id);
      if (banner && banner.imageUrl) {
        const publicId = extractCloudinaryPublicId(banner.imageUrl);
        if (publicId) {
          await deleteFromCloudinary(publicId);
        }
      }
      await apiRequest("DELETE", `/api/banners/${id}`, undefined, true);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/banners"] });
      queryClient.refetchQueries({ queryKey: ["/api/banners"] });
      toast({ title: "Banner deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete banner", variant: "destructive" });
    },
  });

  // File upload handler
  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    const maxSize = 5 * 1024 * 1024; // 5MB

    const uploadPromises = Array.from(files).map(async (file) => {
      if (!validTypes.includes(file.type) || file.size > maxSize) {
        toast({ title: 'Invalid file type or size (max 5MB, JPG/PNG/WEBP)', variant: 'destructive' });
        return null;
      }

      try {
        const url = await uploadToCloudinary(file);
        return url;
      } catch (error) {
        toast({ title: 'Upload failed', description: 'Failed to upload image', variant: 'destructive' });
        return null;
      }
    });

    const urls = await Promise.all(uploadPromises);
    const validUrls = urls.filter(url => url !== null) as string[];
    setUploadedImages(prev => [...prev, ...validUrls]);
    const currentImages = productForm.getValues('images') || [];
    productForm.setValue('images', [...currentImages, ...validUrls]);
  };

  // CSV import handler
  const handleCsvImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    const lines = text.split('\n');
    const headers = lines[0].split(',').map(h => h.trim());

    const products = lines.slice(1).map(line => {
      const values = line.split(',');
      const product: any = {};
      headers.forEach((header, index) => {
        product[header] = values[index]?.trim();
      });
      return product;
    }).filter(p => p.name); // Filter out empty rows

    // Process each product
    for (const product of products) {
      try {
        const productData = {
          name: product.name,
          description: product.description || "",
          price: parseInt(product.price),
          salePrice: product.salePrice ? parseInt(product.salePrice) : undefined,
          images: product.images ? product.images.split(';') : [],
          sizes: product.sizes ? product.sizes.split(';') : [],
          colors: product.colors ? product.colors.split(';') : [],
          moods: product.moods ? product.moods.split(';') : [],
          category: product.category || "",
          tags: product.tags ? product.tags.split(';') : [],
          in_stock: product.in_stock !== 'false',
          featured: product.featured === 'true',
        };

        await createProductMutation.mutateAsync(productData);
      } catch (error) {
        console.error('Failed to import product:', product.name, error);
      }
    }

    toast({ title: `Imported ${products.length} products from CSV` });
  };

  // Handlers
  const handleCreateProduct = (data: any) => {
    const processedData = {
      ...data,
      price: typeof data.price === 'string' ? parseInt(data.price) : data.price,
      salePrice: data.salePrice ? (typeof data.salePrice === 'string' ? parseInt(data.salePrice) : data.salePrice) : undefined,
      images: uploadedImages,
      sizes: data.sizes || [],
      colors: data.colors || [],
      moods: data.moods || [],
      tags: data.tags || [],
      in_stock: data.in_stock || false,
      featured: data.featured || false,
    };
    createProductMutation.mutate(processedData);
  };

  const handleUpdateProduct = (data: any) => {
    if (!editingProduct) return;
    const processedData = {
      ...data,
      price: typeof data.price === 'string' ? parseInt(data.price) : data.price,
      salePrice: data.salePrice ? (typeof data.salePrice === 'string' ? parseInt(data.salePrice) : data.salePrice) : undefined,
      images: uploadedImages,
      sizes: data.sizes || [],
      colors: data.colors || [],
      moods: data.moods || [],
      tags: data.tags || [],
      in_stock: data.in_stock || false,
      featured: data.featured || false,
    };
    updateProductMutation.mutate(processedData);
  };

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  const handleEditProduct = (product: Product) => {
    // Always map to ProductWithInStock
    const productWithInStock = { ...product, in_stock: (product as any).in_stock ?? (product as any).inStock ?? false };
    setEditingProduct(productWithInStock);
    setUploadedImages(productWithInStock.images as string[] || []);
    productForm.reset({
      name: productWithInStock.name,
      description: productWithInStock.description,
      price: productWithInStock.price,
      salePrice: productWithInStock.salePrice ?? undefined,
      images: (productWithInStock.images as string[]) || [],
      sizes: (productWithInStock.sizes as string[]) || [],
      colors: (productWithInStock.colors as string[]) || [],
      moods: (productWithInStock.moods as string[]) || [],
      category: productWithInStock.category,
      tags: (productWithInStock.tags as string[]) || [],
      in_stock: productWithInStock.in_stock,
      featured: productWithInStock.featured ?? undefined,
    });
    scrollToTop();
  };

  const handleCreateBanner = (data: any) => {
    createBannerMutation.mutate(data);
  };

  const handleUpdateBanner = (data: any) => {
    if (!editingBanner) return;
      updateBannerMutation.mutate({ id: editingBanner.id, data });
  };

  const handleEditBanner = (banner: Banner) => {
    setEditingBanner(banner);
    bannerForm.reset({
      title: banner.title ?? "",
      subtitle: banner.subtitle ?? "",
      imageUrl: banner.image_url ?? "",
      buttonText: banner.button_text ?? "",
      buttonLink: banner.button_link ?? "",
      isActive: banner.is_active ?? undefined,
      order: banner.order ?? undefined,
    });
    scrollToTop();
  };

  const handleUpdateOrderStatus = async (orderId: number, status: string) => {
    try {
      const response = await apiRequest("PUT", `/api/admin/orders/${orderId}/status`, { status }, true);
      if (response.ok) {
        refetchOrders();
        toast({ title: "Order status updated successfully" });
      } else {
        toast({ title: "Failed to update order status", variant: "destructive" });
      }
    } catch (error) {
      console.error('Failed to update order status:', error);
      toast({ title: "Failed to update order status", variant: "destructive" });
    }
  };

  const handleOpenAIKeyUpdate = async () => {
    setOpenAIKeyStatus(null);
    setOpenAIKeyError(null);
    setOpenAIKeyLoading(true);

    try {
      const res = await fetch("/api/admin/openai-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ newKey: openAIKey })
      });

      const data = await res.json();

      if (res.status === 401 || res.status === 403) {
        setOpenAIKeyError("Session expired, please log in again.");
        toast({
          title: "Session expired",
          description: "Please log in again to update the OpenAI API key.",
          variant: "destructive",
          action: (
            <Button onClick={() => window.location.href = '/admin'}>Log In</Button>
          )
        });
        setOpenAIKeyLoading(false);
        return;
      }

      if (!res.ok) {
        setOpenAIKeyError(data.message || "Failed to update key");
        toast({
          title: "Failed to update OpenAI key",
          description: data.message || "Unknown error",
          variant: "destructive"
        });
        setOpenAIKeyLoading(false);
        return;
      }

      // Success
      setOpenAIKeyStatus("OpenAI API key updated successfully.");
      toast({
        title: "OpenAI API key updated",
        description: "The new key is now active.",
        variant: "default"
      });
      setOpenAIKey("");
      // Re-fetch the masked key to confirm update
      try {
        const res2 = await fetch("/api/admin/openai-key", { credentials: "include" });
        const data2 = await res2.json();
        setMaskedOpenAIKey(data2.apiKey || "");
      } catch {
        // fallback: mask locally
        setMaskedOpenAIKey(`****${openAIKey.slice(-4)}`);
      }
    } catch (err: any) {
      setOpenAIKeyError(err.message || "Failed to update key");
      toast({
        title: "Failed to update OpenAI key",
        description: err.message || "Unknown error",
        variant: "destructive"
      });
    } finally {
      setOpenAIKeyLoading(false);
    }
  };

  // Logout handler
  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      setIsAuthenticated(false);
      setIsAdmin(false);
      toast({ title: "Logged out successfully" });
      setLocation("/admin/login");
    } catch (err) {
      toast({ title: "Logout failed", variant: "destructive" });
    }
  };

  // Map products to ensure in_stock is present for type safety
  const productsWithInStock = products.map((p: any) => ({ ...p, in_stock: p.in_stock ?? p.inStock ?? false }));

  if (!isAuthenticated || !isAdmin) {
    return (
      <div className="container mx-auto p-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Loading...</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <div>
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground">Manage your products, banners, and store settings</p>
        </div>
        <Button variant="outline" onClick={handleLogout} className="ml-4">Logout</Button>
      </div>

      <Tabs defaultValue="products" className="space-y-4">
          <TabsList>
            <TabsTrigger value="products">Products</TabsTrigger>
            <TabsTrigger value="banners">Banners</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="orders">Orders</TabsTrigger>
          </TabsList>

        <TabsContent value="products" className="space-y-4">
            <Card className="p-6 gap-6 rounded-xl shadow-lg">
              <CardHeader className="mb-2 text-lg font-bold">
              <CardTitle>{editingProduct ? "Edit Product" : "Add New Product"}</CardTitle>
              <CardDescription>
                Create or edit products with images, sizes, colors, and moods
              </CardDescription>
              </CardHeader>
              <CardContent className="gap-4 p-4">
                <Form {...productForm}>
                <form onSubmit={productForm.handleSubmit(editingProduct ? handleUpdateProduct : handleCreateProduct)} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={productForm.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                          <FormLabel>Product Name</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={productForm.control}
                        name="category"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Category</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select category" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {CATEGORIES.map(category => (
                                <SelectItem key={category} value={category}>
                                    {category}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                  </div>

                      <FormField
                        control={productForm.control}
                    name="description"
                        render={({ field }) => (
                          <FormItem>
                        <FormLabel>Description</FormLabel>
                            <FormControl>
                          <Textarea {...field} rows={3} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={productForm.control}
                      name="price"
                        render={({ field }) => (
                          <FormItem>
                          <FormLabel>Price (KSh)</FormLabel>
                            <FormControl>
                            <Input 
                              type="number" 
                              {...field} 
                              onChange={(e) => field.onChange(e.target.value)}
                            />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                    <FormField
                      control={productForm.control}
                      name="salePrice"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Sale Price (KSh) - Optional</FormLabel>
                          <FormControl>
                        <Input
                              type="number" 
                              {...field} 
                              onChange={(e) => field.onChange(e.target.value)}
                            />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Sizes */}
                    <FormField
                      control={productForm.control}
                      name="sizes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Sizes</FormLabel>
                          <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                            {SIZE_OPTIONS.map(size => (
                              <div key={size} className="flex items-center space-x-2">
                                <Checkbox
                                  id={`size-${size}`}
                                  checked={field.value?.includes(size)}
                                  onCheckedChange={(checked) => {
                                    const current = field.value || [];
                                    if (checked) {
                                      field.onChange([...current, size]);
                                    } else {
                                      field.onChange(current.filter(s => s !== size));
                                    }
                                  }}
                                />
                                <Label htmlFor={`size-${size}`} className="text-sm">{size}</Label>
                              </div>
                            ))}
                          </div>
                          <div className="flex gap-2 mt-2">
                            <Input
                              placeholder="Add custom size"
                              value={customCategory}
                              onChange={(e) => setCustomCategory(e.target.value)}
                            />
                            <Button
                              type="button"
                              onClick={() => {
                                if (customCategory) {
                                  const current = field.value || [];
                                  field.onChange([...current, customCategory]);
                                  setCustomCategory("");
                                }
                              }}
                            >
                              Add
                            </Button>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Colors */}
                    <FormField
                      control={productForm.control}
                      name="colors"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Colors</FormLabel>
                          <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                            {COLOR_OPTIONS.map(color => (
                              <div key={color.value} className="flex items-center space-x-2">
                                <Checkbox
                                  id={`color-${color.value}`}
                                  checked={field.value?.includes(color.value)}
                                  onCheckedChange={(checked) => {
                                    const current = field.value || [];
                                    if (checked) {
                                      field.onChange([...current, color.value]);
                                    } else {
                                      field.onChange(current.filter(c => c !== color.value));
                                    }
                                  }}
                                />
                                <Label htmlFor={`color-${color.value}`} className="text-sm flex items-center gap-2">
                                  <span className="w-4 h-4 rounded-full" style={{ backgroundColor: color.hex }}></span>
                                  {color.name}
                                </Label>
                              </div>
                            ))}
                          </div>
                          <div className="flex gap-2 mt-2">
                            <Input
                              placeholder="Add custom color"
                              value={customColor}
                              onChange={(e) => setCustomColor(e.target.value)}
                            />
                            <Button
                              type="button"
                              onClick={() => {
                                if (customColor) {
                                  const current = field.value || [];
                                  field.onChange([...current, customColor]);
                                  setCustomColor("");
                                }
                              }}
                            >
                              Add
                            </Button>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Moods */}
                    <FormField
                      control={productForm.control}
                      name="moods"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Moods</FormLabel>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                            {MOOD_OPTIONS.map(mood => (
                              <div key={mood.value} className="flex items-center space-x-2">
                                <Checkbox
                                  id={`mood-${mood.value}`}
                                  checked={field.value?.includes(mood.value)}
                                  onCheckedChange={(checked) => {
                                    const current = field.value || [];
                                    if (checked) {
                                      field.onChange([...current, mood.value]);
                                    } else {
                                      field.onChange(current.filter(m => m !== mood.value));
                                    }
                                  }}
                                />
                                <Label htmlFor={`mood-${mood.value}`} className="text-sm">
                                  {mood.emoji} {mood.label}
                                </Label>
                              </div>
                            ))}
                          </div>
                          <div className="flex gap-2 mt-2">
                            <Input
                              placeholder="Add custom mood"
                              value={customMood}
                              onChange={(e) => setCustomMood(e.target.value)}
                            />
                            <Button
                              type="button"
                              onClick={() => {
                                if (customMood) {
                                  const current = field.value || [];
                                  field.onChange([...current, customMood]);
                                  setCustomMood("");
                                }
                              }}
                            >
                              Add
                            </Button>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Tags */}
                    <FormField
                      control={productForm.control}
                      name="tags"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tags</FormLabel>
                          <div className="flex gap-2">
                            <Input
                              placeholder="Add tags"
                              value={customTag}
                              onChange={(e) => setCustomTag(e.target.value)}
                              onKeyPress={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  if (customTag) {
                                    const current = field.value || [];
                                    field.onChange([...current, customTag]);
                                    setCustomTag("");
                                  }
                                }
                              }}
                            />
                            <Button
                              type="button"
                              onClick={() => {
                                if (customTag) {
                                  const current = field.value || [];
                                  field.onChange([...current, customTag]);
                                  setCustomTag("");
                                }
                              }}
                            >
                              Add Tag
                            </Button>
                          </div>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {field.value?.map((tag, index) => (
                              <Badge key={index} variant="secondary" className="cursor-pointer" onClick={() => {
                                const current = field.value || [];
                                field.onChange(current.filter((_, i) => i !== index));
                              }}>
                                {tag} ×
                              </Badge>
                            ))}
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                  <div>
                    <Label>Product Images</Label>
                    <div className="mt-2">
                      <Input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="mb-2"
                      />
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        {uploadedImages.map((url, index) => (
                          <div key={index} className="relative">
                            <img src={url} alt={`Product ${index + 1}`} className="w-full h-24 object-cover rounded" />
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              className="absolute top-1 right-1"
                              onClick={() => setUploadedImages(prev => prev.filter((_, i) => i !== index))}
                            >
                              ×
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                    <div className="flex items-center space-x-4">
                      <FormField
                        control={productForm.control}
                        name="in_stock"
                        render={({ field }) => (
                          <FormItem className="flex items-center space-x-2">
                            <FormControl>
                              <Checkbox
                                checked={!!field.value}
                                onCheckedChange={(checked) => field.onChange(!!checked)}
                              />
                            </FormControl>
                            <FormLabel>In Stock</FormLabel>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={productForm.control}
                        name="featured"
                        render={({ field }) => (
                          <FormItem className="flex items-center space-x-2">
                            <FormControl>
                              <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                            </FormControl>
                            <FormLabel>Featured</FormLabel>
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="flex gap-4">
                      <Button 
                        type="submit" 
                        className="btn-secondary"
                        disabled={createProductMutation.isPending || updateProductMutation.isPending}
                      >
                        {editingProduct ? "Update Product" : "Create Product"}
                      </Button>
                      {editingProduct && (
                        <Button 
                          type="button" 
                          variant="outline"
                          onClick={() => {
                            setEditingProduct(null);
                            productForm.reset();
                            setUploadedImages([]);
                          }}
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>

          {/* CSV Import */}
            <Card className="p-6 gap-6 rounded-xl shadow-lg">
              <CardHeader className="mb-2 text-lg font-bold">
              <CardTitle>Bulk Import Products</CardTitle>
              <CardDescription>
                Import multiple products from a CSV file
              </CardDescription>
              </CardHeader>
              <CardContent className="gap-4 p-4">
              <div className="flex items-center gap-4">
                <Input
                  type="file"
                  accept=".csv"
                  onChange={handleCsvImport}
                  className="flex-1"
                />
                <Button variant="outline" onClick={() => window.open('/sample-products.csv', '_blank')}>
                  <FileText className="w-4 h-4 mr-2" />
                  Download Sample CSV
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="p-6 gap-6 rounded-xl shadow-lg">
            <CardHeader className="mb-2 text-lg font-bold">
              <CardTitle>All Products ({products.length})</CardTitle>
            </CardHeader>
            <CardContent className="gap-4 p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {productsWithInStock.map((product: ProductWithInStock) => (
                  <div key={product.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold">{product.name}</h3>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEditProduct(product)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deleteProductMutation.mutate(product.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">{product.description}</p>
                    <div className="flex justify-between items-center">
                      <span className="font-semibold">KSh {product.price}</span>
                      <Badge variant={product.in_stock ? "default" : "secondary"}>
                        {product.in_stock ? "In Stock" : "Out of Stock"}
                      </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

        <TabsContent value="banners" className="space-y-4">
            <Card className="p-6 gap-6 rounded-xl shadow-lg">
              <CardHeader className="mb-2 text-lg font-bold">
              <CardTitle>{editingBanner ? "Edit Banner" : "Add New Banner"}</CardTitle>
              </CardHeader>
              <CardContent className="gap-4 p-4">
                <Form {...bannerForm}>
                <form onSubmit={bannerForm.handleSubmit(editingBanner ? handleUpdateBanner : handleCreateBanner)} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={bannerForm.control}
                        name="title"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Title</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={bannerForm.control}
                        name="subtitle"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Subtitle</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                  </div>

                  <FormField
                    control={bannerForm.control}
                    name="imageUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Banner Image</FormLabel>
                        <FormControl>
                          <>
                            {field.value && (
                              <img src={field.value} alt="Banner Preview" className="w-full max-w-xs mb-2 rounded-lg shadow transition-all duration-500 ease-in-out" />
                            )}
                            <Input
                              type="file"
                              accept="image/*"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                // Use the same uploadToCloudinary logic as products
                                const url = await uploadToCloudinary(file);
                                field.onChange(url);
                              }}
                            />
                          </>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={bannerForm.control}
                        name="buttonText"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Button Text</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={bannerForm.control}
                        name="buttonLink"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Button Link</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                  </div>

                  <div className="flex items-center space-x-4">
                      <FormField
                        control={bannerForm.control}
                      name="isActive"
                        render={({ field }) => (
                        <FormItem className="flex items-center space-x-2">
                            <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                            </FormControl>
                          <FormLabel>Active</FormLabel>
                          </FormItem>
                        )}
                      />

                    <FormField
                      control={bannerForm.control}
                      name="order"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Order</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                    <div className="flex gap-4">
                      <Button 
                        type="submit" 
                        disabled={createBannerMutation.isPending || updateBannerMutation.isPending}
                      >
                        {editingBanner ? "Update Banner" : "Create Banner"}
                      </Button>
                      {editingBanner && (
                        <Button 
                          type="button" 
                          variant="outline"
                          onClick={() => {
                            setEditingBanner(null);
                            bannerForm.reset();
                          }}
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>

            <Card className="p-6 gap-6 rounded-xl shadow-lg">
              <CardHeader className="mb-2 text-lg font-bold">
              <CardTitle>All Banners</CardTitle>
              </CardHeader>
              <CardContent className="gap-4 p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {banners.map((banner: Banner) => (
                  <div key={banner.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold text-primary" style={{ color: 'var(--primary)' }}>{banner.title}</h3>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEditBanner(banner)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deleteBannerMutation.mutate(banner.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">{banner.subtitle}</p>
                    <div className="flex justify-between items-center">
                      <Badge variant={banner.is_active ? "default" : "secondary"}>
                        {banner.is_active ? "Active" : "Inactive"}
                      </Badge>
                      <span className="text-sm">Order: {banner.order}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

        <TabsContent value="settings" className="space-y-4">
            <Card className="p-6 gap-6 rounded-xl shadow-lg">
              <CardHeader className="mb-2 text-lg font-bold">
                <CardTitle>Store Settings</CardTitle>
              </CardHeader>
            <CardContent className="gap-4 p-4">
              <Form {...settingsForm}>
                <form onSubmit={e => {
                  e.preventDefault();
                  const data = settingsForm.getValues();
                  console.log('[Settings] Form submit:', data);
                  updateSettingsMutation.mutate(data);
                }} className="space-y-4">
                  <FormField
                    control={settingsForm.control}
                    name="whatsappNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>WhatsApp Number</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="+2547XXXXXXXX" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField
                      control={settingsForm.control}
                      name="socialLinks.instagram"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Instagram</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="https://instagram.com/..." />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={settingsForm.control}
                      name="socialLinks.facebook"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Facebook</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="https://facebook.com/..." />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={settingsForm.control}
                      name="socialLinks.twitter"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>X (formerly Twitter)</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="https://x.com/..." />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                  />
                </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={settingsForm.control}
                      name="companyInfo.name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Name</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={settingsForm.control}
                      name="companyInfo.tagline"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tagline</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                  />
                </div>

                  <FormField
                    control={settingsForm.control}
                    name="companyInfo.description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Description</FormLabel>
                        <FormControl>
                          <Textarea {...field} rows={3} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={settingsForm.control}
                      name="companyInfo.email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input {...field} type="email" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={settingsForm.control}
                      name="companyInfo.phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                  />
                </div>

                  <FormField
                    control={settingsForm.control}
                    name="companyInfo.address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Address</FormLabel>
                        <FormControl>
                          <Textarea {...field} rows={2} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={settingsForm.control}
                      name="deliveryFee.nairobi"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Delivery Fee (Nairobi)</FormLabel>
                          <FormControl>
                            <Input {...field} type="number" min={0} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={settingsForm.control}
                      name="deliveryFee.other"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Delivery Fee (Other Counties)</FormLabel>
                          <FormControl>
                            <Input {...field} type="number" min={0} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <Card className="mt-6">
                    <CardHeader className="mb-2 text-lg font-bold">
                      <CardTitle>M-Pesa (Daraja) API Settings</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={settingsForm.control}
                          name="mpesa.consumerKey"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Consumer Key</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={settingsForm.control}
                          name="mpesa.consumerSecret"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Consumer Secret</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={settingsForm.control}
                          name="mpesa.businessShortCode"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Business Short Code</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={settingsForm.control}
                          name="mpesa.passkey"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Passkey</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={settingsForm.control}
                          name="mpesa.callbackUrl"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Callback URL</FormLabel>
                              <FormControl>
                                <Input {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={settingsForm.control}
                          name="mpesa.environment"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Environment</FormLabel>
                              <FormControl>
                                <Select value={field.value} onValueChange={field.onChange}>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select environment" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="sandbox">Sandbox</SelectItem>
                                    <SelectItem value="live">Live</SelectItem>
                                  </SelectContent>
                                </Select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={settingsForm.control}
                          name="mpesa.enabled"
                          render={({ field }) => (
                            <FormItem className="flex items-center space-x-2 mt-2">
                              <FormControl>
                                <Switch checked={field.value} onCheckedChange={field.onChange} />
                              </FormControl>
                              <FormLabel>Enable M-Pesa Payments</FormLabel>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="mt-6">
                    <CardHeader className="mb-2 text-lg font-bold">
                      <CardTitle>OpenAI API Key</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="mb-2">Current Key: <span className="font-mono">{maskedOpenAIKey || "Not set"}</span></div>
                      <div className="flex flex-col gap-2">
                        <input
                          type="text"
                          placeholder="Enter new OpenAI API key"
                          value={openAIKey}
                          onChange={e => setOpenAIKey(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-secondary font-mono"
                        />
                        <Button onClick={handleOpenAIKeyUpdate} className="w-fit" disabled={openAIKeyLoading || !openAIKey}>
                          {openAIKeyLoading ? "Updating..." : "Update Key"}
                        </Button>
                      </div>
                      {openAIKeyStatus && <div className="text-green-600 text-sm">{openAIKeyStatus}</div>}
                      {openAIKeyError && <div className="text-red-600 text-sm">{openAIKeyError}</div>}
                      <div className="text-xs text-muted-foreground mt-2">
                        The OpenAI API key is used for Mrs.L and AI features. If you see errors like "invalid API key" or "authentication error", please check the key and try again. The key is never shown to customers.
                      </div>
                    </CardContent>
                  </Card>

                    <Button 
                      type="submit" 
                      disabled={updateSettingsMutation.isPending}
                    >
                    Update Settings
                    </Button>
                  </form>
              </Form>
              </CardContent>
            </Card>
          </TabsContent>

        <TabsContent value="orders" className="space-y-4">
          <Card className="p-6 gap-6 rounded-xl shadow-lg">
            <CardHeader className="mb-2 text-lg font-bold">
              <CardTitle>All Orders</CardTitle>
            </CardHeader>
            <CardContent className="gap-4 p-4">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="bg-muted">
                      <th className="p-2 text-left">Order #</th>
                      <th className="p-2 text-left">Customer</th>
                      <th className="p-2 text-left">Status</th>
                      <th className="p-2 text-left">Total</th>
                      <th className="p-2 text-left">Created</th>
                      <th className="p-2 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order: Order) => (
                      <tr key={order.id} className="border-b">
                        <td className="p-2 font-semibold">{order.orderNumber || order.id}</td>
                        <td className="p-2">{order.phone || order.userId}</td>
                        <td className="p-2">
                          <Badge variant={order.status === "delivered" ? "default" : order.status === "pending" ? "secondary" : "outline"}>
                            {order.status}
                          </Badge>
                        </td>
                        <td className="p-2">KSh {order.totalAmount?.toLocaleString()}</td>
                        <td className="p-2">{order.createdAt ? new Date(order.createdAt).toLocaleString() : ""}</td>
                        <td className="p-2">
                          <Button size="sm" variant="outline" onClick={() => setSelectedOrder(order)}>
                            View
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Order details modal/section */}
              {selectedOrder && (
                <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
                  <DialogContent className="max-w-lg w-full">
                    <DialogHeader>
                      <DialogTitle>Order #{selectedOrder.orderNumber || selectedOrder.id}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-2">
                      <div><b>Status:</b> {selectedOrder.status}</div>
                      <div><b>Total:</b> KSh {selectedOrder.totalAmount?.toLocaleString()}</div>
                      <div><b>Created:</b> {selectedOrder.createdAt ? new Date(selectedOrder.createdAt).toLocaleString() : ""}</div>
                      <div><b>Customer Phone:</b> {selectedOrder.phone}</div>
                      <div><b>Shipping Details:</b>
                        <pre className="bg-muted rounded p-2 text-xs mt-1">{JSON.stringify(selectedOrder.shippingAddress, null, 2)}</pre>
                      </div>
                      <div><b>Items:</b>
                        <pre className="bg-muted rounded p-2 text-xs mt-1">{JSON.stringify(selectedOrder.items, null, 2)}</pre>
                      </div>
                      <div className="mt-4">
                        <FormLabel>Update Status</FormLabel>
                        <Select value={selectedOrder.status} onValueChange={status => handleUpdateOrderStatus(selectedOrder.id, status)}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="confirmed">Confirmed</SelectItem>
                            <SelectItem value="shipped">Shipped</SelectItem>
                            <SelectItem value="delivered">Delivered</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
    </div>
  );
}