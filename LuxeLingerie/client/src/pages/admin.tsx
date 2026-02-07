import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { type Banner, type Order, type Product } from "@shared/schema";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Edit, Plus, Upload, FileText, Eye, EyeOff } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { CardDescription } from "@/components/ui/card";
import { supabase } from "@/lib/supabaseClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLocation } from "wouter";
import { ProductsTab } from "@/components/admin/products-tab";
import { adminSettingsService } from "@/services/admin.service";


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
  }),
  manualPayment: z.object({
    enabled: z.boolean().default(true),
    bankName: z.string().optional(),
    accountName: z.string().optional(),
    mpesaAccountName: z.string().optional(),
    accountNumber: z.string().optional(),
    mpesaPaybill: z.string().optional(),
    mpesaTill: z.string().optional(),
    mpesaPhone: z.string().optional(),
    bankDetails: z.string().optional(),
  }).optional(),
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
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  useEffect(() => {
    if (selectedOrder) {
      setReconStatus((selectedOrder as any).payment_status || "");
      setReconReceipt((selectedOrder as any).mpesa_receipt_number || "");
    } else {
      setReconStatus("");
      setReconReceipt("");
    }
  }, [selectedOrder]);
  // AI key state
  const [openAIKey, setOpenAIKey] = useState("");
  const [maskedOpenAIKey, setMaskedOpenAIKey] = useState("");
  const [aiProvider, setAiProvider] = useState("huggingface");
  const [aiModel, setAiModel] = useState("mistralai/Mistral-7B-Instruct-v0.2");
  const [openAIKeyStatus, setOpenAIKeyStatus] = useState<string | null>(null);
  const [openAIKeyError, setOpenAIKeyError] = useState<string | null>(null);
  const [openAIKeyLoading, setOpenAIKeyLoading] = useState(false);
  const [showOpenAIKey, setShowOpenAIKey] = useState(false);
  const [bannerCropX, setBannerCropX] = useState(50);
  const [bannerCropY, setBannerCropY] = useState(50);
  const [location, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState(() => {
    const [, search = ""] = location.split("?");
    const params = new URLSearchParams(search);
    return params.get("tab") || "products";
  });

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
        const data = await adminSettingsService.fetchAISettings();
        setMaskedOpenAIKey(data.apiKey || "");
        setAiProvider(data.provider || "huggingface");
        setAiModel(
          data.model || (data.provider === "openai" ? "gpt-4o" : "mistralai/Mistral-7B-Instruct-v0.2")
        );
      } catch (err) {
        setMaskedOpenAIKey("");
        setAiProvider("huggingface");
        setAiModel("mistralai/Mistral-7B-Instruct-v0.2");
      }
    }
    fetchOpenAIKey();
  }, []);

  // Keep tab state in sync with URL so reloads preserve selection
  useEffect(() => {
    const [, search = ""] = location.split("?");
    const params = new URLSearchParams(search);
    const tab = params.get("tab") || "products";
    setActiveTab(tab);
  }, [location]);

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
      },
      manualPayment: {
        enabled: true,
        bankName: "",
        accountName: "",
        mpesaAccountName: "",
        accountNumber: "",
        mpesaPaybill: "",
        mpesaTill: "",
        mpesaPhone: "",
        bankDetails: "",
      }
    },
  });

  // Fetch current settings
  const { data: currentSettings } = useQuery<any>({
    queryKey: ["/api/admin/settings"],
    queryFn: () => adminSettingsService.fetchAdminSettings(),
    enabled: isAuthenticated && isAdmin,
  });

  // After fetching currentSettings, sync form values
  useEffect(() => {
    if (currentSettings) {
      const storeInfo = (currentSettings as any).store || (currentSettings as any).companyInfo || {};
      const mpesaSettings = (currentSettings as any).mpesa || storeInfo.mpesa || {};
      const deliveryFeeSettings = (currentSettings as any).deliveryFee || storeInfo.deliveryFee || {};
      const manualPaymentSettings = (currentSettings as any).manualPayment || storeInfo.manualPayment || {};

      settingsForm.reset({
        whatsappNumber: (currentSettings as any).whatsappNumber || "",
        socialLinks: {
          instagram: (currentSettings as any).socialLinks?.instagram || "",
          facebook: (currentSettings as any).socialLinks?.facebook || "",
          twitter: (currentSettings as any).socialLinks?.twitter || "",
        },
        companyInfo: {
          name: storeInfo.name ?? "Lady Beauty",
          tagline: storeInfo.tagline ?? "Unveiling Confidence & Elegance",
          description: storeInfo.description ?? "",
          email: storeInfo.contactEmail ?? storeInfo.email ?? "",
          phone: storeInfo.contactPhone ?? storeInfo.phone ?? "",
          address: storeInfo.address ?? "",
        },
        deliveryFee: {
          nairobi: deliveryFeeSettings.nairobi ?? 300,
          other: deliveryFeeSettings.other ?? 450,
        },
        mpesa: {
          consumerKey: mpesaSettings.consumerKey ?? "",
          consumerSecret: mpesaSettings.consumerSecret ?? "",
          businessShortCode: mpesaSettings.businessShortCode ?? "",
          passkey: mpesaSettings.passkey ?? "",
          callbackUrl: mpesaSettings.callbackUrl ?? "",
          enabled: mpesaSettings.enabled ?? false,
          environment: mpesaSettings.environment ?? "sandbox",
        },
        manualPayment: {
          enabled: manualPaymentSettings.enabled ?? true,
          bankName: manualPaymentSettings.bankName ?? "",
          accountName: manualPaymentSettings.accountName ?? "",
          mpesaAccountName: manualPaymentSettings.mpesaAccountName ?? manualPaymentSettings.accountName ?? "",
          accountNumber: manualPaymentSettings.accountNumber ?? "",
          mpesaPaybill: manualPaymentSettings.mpesaPaybill ?? "",
          mpesaTill: manualPaymentSettings.mpesaTill ?? "",
          mpesaPhone: manualPaymentSettings.mpesaPhone ?? "",
          bankDetails: manualPaymentSettings.bankDetails ?? "",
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

  const { data: rawBanners = [], refetch: refetchBanners } = useQuery<Banner[]>({
    queryKey: ["/api/banners"],
    enabled: isAuthenticated && isAdmin,
  });
  const banners = rawBanners.map(mapBannerFromApi);

  const { data: productsForLinks = [] } = useQuery<Product[]>({
    queryKey: ["/api/products", "banner-links"],
    queryFn: async () => {
      const response = await fetch("/api/products");
      if (!response.ok) throw new Error("Failed to fetch products");
      return response.json();
    },
  });

  // Add orders query for admin
  const { data: orders = [], refetch: refetchOrders } = useQuery<Order[]>({
    queryKey: ["/api/admin/orders"],
    enabled: isAuthenticated && isAdmin,
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/admin/orders", undefined, true);
      if (!response.ok) throw new Error("Failed to fetch orders");
      const raw = await response.json();
      return (raw || []).map((o: any) => ({
        id: o.id,
        orderNumber: o.order_number || o.orderNumber,
        status: o.status || "pending",
        payment_status: o.payment_status || o.paymentStatus || "pending",
        mpesa_receipt_number: o.mpesa_receipt_number || o.mpesaReceiptNumber || null,
        totalAmount: o.totalAmount ?? o.total_amount ?? 0,
        phone: o.customer_phone || o.guest_phone || o.phone,
        userId: o.user_id || o.userId,
        customerName: o.customer_name || o.customerName || o.username || o.user_profiles?.username,
        customerPhone: o.customer_phone || o.guest_phone || o.phone || o.user_profiles?.phone,
        customerEmail: o.customer_email || o.customerEmail || o.user_profiles?.email,
        createdAt: o.createdAt || o.created_at,
        shippingAddress: o.shipping_address || o.shippingAddress,
        deliveryAddress: o.delivery_address || o.deliveryAddress,
        items: o.items,
        notes: o.notes,
        payment_method: o.payment_method || o.paymentMethod,
      }));
    },
  });

  const newOrdersCount = orders.filter((order: any) => (order.status || "pending") === "pending").length;
  const uncompletedOrdersCount = orders.filter((order: any) => !["delivered", "cancelled"].includes(order.status || "pending")).length;
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");

  const filteredOrders = orders.filter((order: any) => {
    const statusMatch = orderStatusFilter === "all" || (order.status || "pending") === orderStatusFilter;
    const paymentStatus = (order as any).payment_status || (order as any).paymentStatus || "pending";
    const paymentMatch = paymentStatusFilter === "all" || paymentStatus === paymentStatusFilter;
    return statusMatch && paymentMatch;
  });

  const formatAddress = (address: any) => {
    if (!address) return "—";
    if (typeof address === "string") return address;
    if (typeof address !== "object") return String(address);
    const entries = Object.entries(address).filter(([, value]) => value !== undefined && value !== "");
    if (!entries.length) return "—";
    return entries.map(([key, value]) => `${key}: ${value}`).join(" · ");
  };

  const [reconStatus, setReconStatus] = useState<string>("");
  const [reconReceipt, setReconReceipt] = useState<string>("");

  // Mutations
  const createProductMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/products", data, true);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({ title: "Product created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create product", variant: "destructive" });
    },
  });

  const mapBannerFormToApi = (data: any) => {
    const payload: any = {
      title: data.title,
      subtitle: data.subtitle,
      image_url: data.imageUrl,
      button_text: data.buttonText,
      button_link: data.buttonLink,
      order: data.order,
    };

    if (typeof data.isActive === "boolean") {
      payload.is_active = data.isActive;
    }

    return payload;
  };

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
  };

  const handleUpdateOrderStatus = async (orderId: number, status: string) => {
    try {
      const response = await apiRequest("PUT", `/api/admin/orders/${orderId}`, { status }, true);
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

  const handleReconcilePayment = async (orderId: number) => {
    try {
      const payload: any = {};
      if (reconStatus) payload.payment_status = reconStatus;
      if (reconReceipt) payload.mpesa_receipt_number = reconReceipt;

      const response = await apiRequest("PUT", `/api/admin/orders/${orderId}`, payload, true);
      if (response.ok) {
        refetchOrders();
        toast({ title: "Payment updated" });
      } else {
        toast({ title: "Failed to update payment", variant: "destructive" });
      }
    } catch (error) {
      console.error('Failed to reconcile payment:', error);
      toast({ title: "Failed to update payment", variant: "destructive" });
    }
  };

  const handleOpenAIKeyUpdate = async () => {
    setOpenAIKeyStatus(null);
    setOpenAIKeyError(null);
    setOpenAIKeyLoading(true);

    try {
      await adminSettingsService.updateAISettings({
        newKey: openAIKey || undefined,
        provider: aiProvider,
        model: aiModel,
      });

      // Success
      setOpenAIKeyStatus("AI settings updated successfully.");
      toast({
        title: "AI settings updated",
        description: `Provider: ${aiProvider}, Model: ${aiModel.substring(0, 40)}...`,
        variant: "default"
      });
      setOpenAIKey("");
      
      // Re-fetch the settings to confirm update
      try {
        const data = await adminSettingsService.fetchAISettings();
        setMaskedOpenAIKey(data.apiKey || "");
        setAiProvider(data.provider || "huggingface");
        setAiModel(
          data.model || (data.provider === "openai" ? "gpt-4o" : "mistralai/Mistral-7B-Instruct-v0.2")
        );
      } catch {
        // fallback: mask locally
        setMaskedOpenAIKey(`****${openAIKey.slice(-4)}`);
      }
    } catch (err: any) {
      setOpenAIKeyError(err.message || "Failed to update settings");
      toast({
        title: "Failed to update AI settings",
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
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setLocation('/')} className="ml-4">
            Back to Store
          </Button>
          <Button variant="outline" onClick={handleLogout} className="ml-2">
            Logout
          </Button>
        </div>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          setActiveTab(value);
          setLocation(`/admin?tab=${value}`);
        }}
        className="space-y-4"
      >
          <TabsList>
            <TabsTrigger value="products">Products</TabsTrigger>
            <TabsTrigger value="banners">Banners</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="orders" className="flex items-center gap-2">
              Orders
              <Badge variant="secondary" className="h-5 px-2 text-[10px]">New {newOrdersCount}</Badge>
              <Badge variant="outline" className="h-5 px-2 text-[10px]">Active {uncompletedOrdersCount}</Badge>
            </TabsTrigger>
          </TabsList>

        <TabsContent value="products" className="space-y-6">
          <ProductsTab />

          {/* CSV Import */}
          <Card className="p-6 gap-6 rounded-xl shadow-sm border">
            <CardHeader className="mb-2 text-lg font-bold">
              <CardTitle>Bulk Import Products</CardTitle>
              <CardDescription>
                Import multiple products from a CSV file
              </CardDescription>
            </CardHeader>
            <CardContent className="gap-4 p-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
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
        </TabsContent>

        <TabsContent value="banners" className="space-y-6">
          <div className="flex flex-col gap-2">
            <h3 className="text-xl font-semibold">Banners</h3>
            <p className="text-sm text-muted-foreground">Create and manage hero banners for the homepage.</p>
          </div>

          <Card className="p-6 gap-6 rounded-xl shadow-sm border">
            <CardHeader className="mb-2 text-lg font-bold">
              <CardTitle>All Banners</CardTitle>
            </CardHeader>
            <CardContent className="gap-4 p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {banners.map((banner: Banner) => (
                  <div key={banner.id} className="border rounded-xl overflow-hidden bg-background">
                    <div
                      className="h-32 bg-cover bg-center"
                      style={{ backgroundImage: `url(${(banner as any).imageUrl || banner.image_url || ""})` }}
                    />
                    <div className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-semibold text-sm truncate">{banner.title}</h3>
                          <p className="text-xs text-muted-foreground truncate">{banner.subtitle}</p>
                        </div>
                        <div className="flex gap-1">
                          <Button size="sm" variant="outline" onClick={() => handleEditBanner(banner)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => deleteBannerMutation.mutate(banner.id)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <Badge variant={banner.is_active ? "default" : "secondary"}>
                          {banner.is_active ? "Active" : "Inactive"}
                        </Badge>
                        <span className="text-xs text-muted-foreground">Order {banner.order}</span>
                      </div>
                      {banner.button_link && (
                        <p className="text-xs text-muted-foreground">
                          Link: {banner.button_link}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
            <Card className="p-6 gap-6 rounded-xl shadow-sm border">
              <CardHeader className="mb-2 text-lg font-bold">
                <CardTitle>{editingBanner ? "Edit Banner" : "Add New Banner"}</CardTitle>
                <CardDescription>Set titles, call-to-actions, and visuals.</CardDescription>
              </CardHeader>
              <CardContent className="gap-4 p-4">
                <Form {...bannerForm}>
                  <form onSubmit={bannerForm.handleSubmit(editingBanner ? handleUpdateBanner : handleCreateBanner)} className="space-y-5">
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
                                <img src={field.value} alt="Banner Preview" className="w-full max-w-md mb-3 rounded-xl shadow-sm" />
                              )}
                              <Input
                                type="file"
                                accept="image/*"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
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
                            <FormLabel>Button Link (Product)</FormLabel>
                            <FormControl>
                              <Select
                                value={field.value ?? "none"}
                                onValueChange={(value) =>
                                  field.onChange(value === "none" ? undefined : value)
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Select product" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="none">No link</SelectItem>
                                  <SelectItem value="#products">All products</SelectItem>
                                  {productsForLinks.map((product) => (
                                    <SelectItem key={product.id} value={`product:${product.id}`}>
                                      {product.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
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

                    <div className="flex flex-wrap gap-3">
                      <Button type="submit" disabled={createBannerMutation.isPending || updateBannerMutation.isPending}>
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

            <Card className="p-6 rounded-xl shadow-sm border">
              <CardHeader className="mb-2 text-lg font-bold">
                <CardTitle>Preview</CardTitle>
                <CardDescription>Matches the homepage hero layout.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {(bannerForm.watch("imageUrl") || editingBanner?.image_url) ? (
                  <div className="rounded-xl overflow-hidden border">
                    <div
                      className="relative h-56 sm:h-64 bg-cover bg-center"
                      style={{
                        backgroundImage: `url(${bannerForm.watch("imageUrl") || editingBanner?.image_url})`,
                        backgroundPosition: `${bannerCropX}% ${bannerCropY}%`
                      }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-black/80" />
                      <div className="relative h-full flex flex-col items-center justify-center text-center px-6">
                        <h4 className="text-white text-2xl font-semibold drop-shadow-lg">
                          {bannerForm.watch("title") || editingBanner?.title || "Banner title"}
                        </h4>
                        <p className="text-white/90 text-sm mt-2 max-w-md drop-shadow">
                          {bannerForm.watch("subtitle") || editingBanner?.subtitle || "Short supporting text"}
                        </p>
                        {bannerForm.watch("buttonText") && (
                          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-xs font-semibold text-black">
                            {bannerForm.watch("buttonText")}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="p-4 space-y-3">
                      <div className="space-y-2">
                        <div>
                          <label className="text-xs text-muted-foreground">Horizontal crop</label>
                          <Input
                            type="range"
                            min={0}
                            max={100}
                            value={bannerCropX}
                            onChange={(e) => setBannerCropX(Number(e.target.value))}
                          />
                        </div>
                        <div>
                          <label className="text-xs text-muted-foreground">Vertical crop</label>
                          <Input
                            type="range"
                            min={0}
                            max={100}
                            value={bannerCropY}
                            onChange={(e) => setBannerCropY(Number(e.target.value))}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <Badge variant={bannerForm.watch("isActive") ? "default" : "secondary"}>
                          {bannerForm.watch("isActive") ? "Active" : "Inactive"}
                        </Badge>
                        <span className="text-xs text-muted-foreground">Order {bannerForm.watch("order") || 0}</span>
                        {bannerForm.watch("buttonLink") && (
                          <span className="text-xs text-muted-foreground">
                            Link: {bannerForm.watch("buttonLink")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="border border-dashed rounded-xl p-6 text-sm text-muted-foreground">
                    Select an image to preview the banner.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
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
                          <PhoneInput
                            value={field.value || ""}
                            onChange={field.onChange}
                            id="admin-whatsapp"
                            label=""
                          />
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
                            <PhoneInput
                              value={field.value || ""}
                              onChange={field.onChange}
                              id="admin-company-phone"
                              label=""
                            />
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
                      <CardTitle>Manual Payment Settings</CardTitle>
                      <CardDescription>Configure payment information for manual/offline payments</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={settingsForm.control}
                        name="manualPayment.enabled"
                        render={({ field }) => (
                          <FormItem className="flex items-center space-x-2">
                            <FormControl>
                              <Switch checked={field.value} onCheckedChange={field.onChange} />
                            </FormControl>
                            <FormLabel>Enable Manual Payment Option</FormLabel>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="border-t pt-4 space-y-4">
                        <h4 className="font-semibold text-sm">M-Pesa Manual Payment Details</h4>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField
                            control={settingsForm.control}
                            name="manualPayment.mpesaPaybill"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>M-Pesa Paybill Number</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="e.g., 522533" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={settingsForm.control}
                            name="manualPayment.mpesaTill"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>M-Pesa Till Number (Optional)</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="e.g., 5225330" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={settingsForm.control}
                            name="manualPayment.mpesaPhone"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>M-Pesa Registered Phone</FormLabel>
                                <FormControl>
                                  <PhoneInput
                                    value={field.value || ""}
                                    onChange={field.onChange}
                                    id="admin-mpesa-phone"
                                    label=""
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={settingsForm.control}
                            name="manualPayment.mpesaAccountName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>M-Pesa Account Name</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="e.g., Lady Beauty" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>

                      <div className="border-t pt-4 space-y-4">
                        <h4 className="font-semibold text-sm">Bank Transfer Details</h4>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField
                            control={settingsForm.control}
                            name="manualPayment.bankName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Bank Name</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="e.g., Equity Bank" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={settingsForm.control}
                            name="manualPayment.accountName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Account Name</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="e.g., Lady Beauty Ltd" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={settingsForm.control}
                            name="manualPayment.accountNumber"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Account Number</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="e.g., 0123456789" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <FormField
                          control={settingsForm.control}
                          name="manualPayment.bankDetails"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Additional Bank Details</FormLabel>
                              <FormControl>
                                <Textarea {...field} rows={3} placeholder="e.g., Branch code, Swift code, etc." />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="mt-6">
                    <CardHeader className="mb-2 text-lg font-bold">
                      <CardTitle>AI Configuration</CardTitle>
                      <CardDescription>Configure your AI provider and model for Mrs.L</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Current Settings Display */}
                      <div className="bg-muted p-4 rounded-lg space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground uppercase">Current Provider</p>
                            <p className="text-lg font-mono font-bold mt-1">{aiProvider === "openai" ? "OpenAI" : "Hugging Face"}</p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground uppercase">API Key Status</p>
                            <p className="text-lg font-mono font-bold mt-1">{maskedOpenAIKey || "Not set"}</p>
                          </div>
                          <div className="md:col-span-2">
                            <p className="text-xs font-semibold text-muted-foreground uppercase">Current Model</p>
                            <p className="text-sm font-mono mt-1 break-all">{aiModel}</p>
                          </div>
                        </div>
                      </div>

                      {/* Configuration Form */}
                      <div className="space-y-4 border-t pt-4">
                        <div>
                          <label className="text-sm font-medium">AI Provider</label>
                          <select
                            value={aiProvider}
                            onChange={e => setAiProvider(e.target.value)}
                            className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-secondary"
                          >
                            <option value="huggingface">🤗 Hugging Face</option>
                            <option value="openai">🚀 OpenAI</option>
                          </select>
                          <p className="text-xs text-muted-foreground mt-1">
                            {aiProvider === "openai"
                              ? "Uses OpenAI models (GPT-4, GPT-3.5, etc)"
                              : "Uses Hugging Face models (Mistral, LLama, etc)"}
                          </p>
                        </div>

                        <div>
                          <label className="text-sm font-medium">Model Name</label>
                          <input
                            type="text"
                            value={aiModel}
                            onChange={e => setAiModel(e.target.value)}
                            placeholder={aiProvider === "openai" ? "e.g., gpt-4o" : "e.g., mistralai/Mistral-7B-Instruct-v0.2"}
                            className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-secondary font-mono text-sm"
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            {aiProvider === "openai"
                              ? "Visit https://platform.openai.com/docs/models to see available models"
                              : "Visit https://huggingface.co/models to find available models"}
                          </p>
                        </div>

                        <div>
                          <label className="text-sm font-medium">API Key</label>
                          <div className="relative">
                            <input
                              type={showOpenAIKey ? "text" : "password"}
                              placeholder={aiProvider === "openai" ? "sk-..." : "hf_..."}
                              value={openAIKey}
                              onChange={e => setOpenAIKey(e.target.value)}
                              className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-secondary font-mono pr-10"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setShowOpenAIKey(v => !v)}
                              className="absolute inset-y-0 right-1 my-auto h-8 w-8"
                              aria-label={showOpenAIKey ? "Hide API key" : "Show API key"}
                            >
                              {showOpenAIKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </Button>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            Leave empty to keep current key. Only the last 4 characters are shown for security.
                          </p>
                        </div>

                        <Button
                          onClick={handleOpenAIKeyUpdate}
                          className="w-full"
                          disabled={openAIKeyLoading}
                          variant="default"
                        >
                          {openAIKeyLoading ? "Updating..." : "Update AI Settings"}
                        </Button>
                      </div>

                      {/* Status Messages */}
                      {openAIKeyStatus && (
                        <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                          <p className="text-green-800 text-sm font-medium">✓ {openAIKeyStatus}</p>
                        </div>
                      )}
                      {openAIKeyError && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                          <p className="text-red-800 text-sm font-medium">✗ {openAIKeyError}</p>
                        </div>
                      )}

                      {/* Info Box */}
                      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <p className="text-sm text-blue-900">
                          <strong>ℹ️ Tip:</strong> Mrs.L uses this configuration to generate responses. Change the provider or model anytime without redeploying. API keys are encrypted and never shown to customers.
                        </p>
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
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="p-4 rounded-xl border shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">New Orders</p>
                  <p className="text-2xl font-semibold text-secondary">{newOrdersCount}</p>
                </div>
                <Badge variant="secondary">Pending</Badge>
              </div>
            </Card>
            <Card className="p-4 rounded-xl border shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Uncompleted Orders</p>
                  <p className="text-2xl font-semibold text-secondary">{uncompletedOrdersCount}</p>
                </div>
                <Badge variant="outline">Active</Badge>
              </div>
            </Card>
          </div>
          <Card className="p-4 rounded-xl border shadow-sm">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-semibold">Filters</p>
                <p className="text-xs text-muted-foreground">Filter by order and payment status.</p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="w-full sm:w-48">
                  <Select value={orderStatusFilter} onValueChange={setOrderStatusFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Order status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All statuses</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="confirmed">Confirmed</SelectItem>
                      <SelectItem value="shipped">Shipped</SelectItem>
                      <SelectItem value="delivered">Delivered</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="w-full sm:w-56">
                  <Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Payment status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All payments</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="awaiting_confirmation">Awaiting Confirmation</SelectItem>
                      <SelectItem value="confirmed">Confirmed</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                      <SelectItem value="failed">Failed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  variant="outline"
                  onClick={() => {
                    setOrderStatusFilter("all");
                    setPaymentStatusFilter("all");
                  }}
                >
                  Reset
                </Button>
              </div>
            </div>
          </Card>
          <Card className="p-6 gap-6 rounded-xl shadow-lg">
            <CardHeader className="mb-2 text-lg font-bold">
              <CardTitle>All Orders</CardTitle>
            </CardHeader>
            <CardContent className="gap-4 p-4">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="bg-muted">
                      <th className="p-2 text-left">Order</th>
                      <th className="p-2 text-left">Customer</th>
                      <th className="p-2 text-left">Status</th>
                      <th className="p-2 text-left">Total</th>
                      <th className="p-2 text-left">Created</th>
                      <th className="p-2 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order: Order) => (
                      <tr key={order.id} className="border-b">
                        <td className="p-2">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-md border border-border overflow-hidden bg-muted flex items-center justify-center">
                              {Array.isArray(order.items) && order.items[0]?.images?.[0] ? (
                                <img
                                  src={order.items[0].images[0]}
                                  alt={order.orderNumber || String(order.id)}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <span className="text-[10px] text-muted-foreground">No image</span>
                              )}
                            </div>
                            <div>
                              <p className="font-semibold">{order.orderNumber || order.id}</p>
                              <p className="text-xs text-muted-foreground">{Array.isArray(order.items) ? order.items.length : 0} items</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-2">{order.customerName || order.customerPhone || order.phone || order.userId}</td>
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
                  <DialogContent className="max-w-2xl w-full">
                    <DialogHeader>
                      <DialogTitle>Order #{selectedOrder.orderNumber || selectedOrder.id}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-6">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="rounded-lg border p-4">
                          <p className="text-xs text-muted-foreground">Status</p>
                          <p className="text-lg font-semibold">{selectedOrder.status}</p>
                          <p className="mt-2 text-xs text-muted-foreground">Payment</p>
                          <p className="text-sm font-medium">{(selectedOrder as any).payment_status || "pending"}</p>
                          <p className="mt-2 text-xs text-muted-foreground">M-Pesa Receipt</p>
                          <p className="text-sm">{(selectedOrder as any).mpesa_receipt_number || "—"}</p>
                        </div>
                        <div className="rounded-lg border p-4">
                          <p className="text-xs text-muted-foreground">Customer</p>
                          <p className="text-lg font-semibold">{selectedOrder.customerName || "Guest"}</p>
                          <p className="mt-2 text-xs text-muted-foreground">Phone</p>
                          <p className="text-sm">{selectedOrder.customerPhone || selectedOrder.phone || "—"}</p>
                          <p className="mt-2 text-xs text-muted-foreground">Email</p>
                          <p className="text-sm">{(selectedOrder as any).customerEmail || "—"}</p>
                        </div>
                      </div>

                      <div className="rounded-lg border p-4">
                        <p className="text-xs text-muted-foreground">Total</p>
                        <p className="text-2xl font-semibold text-secondary">
                          KSh {(selectedOrder as any).totalAmount?.toLocaleString?.() || (selectedOrder as any).total_amount?.toLocaleString?.() || ""}
                        </p>
                        <p className="mt-2 text-xs text-muted-foreground">Created</p>
                        <p className="text-sm">
                          {selectedOrder.createdAt ? new Date(selectedOrder.createdAt).toLocaleString() : (selectedOrder as any).created_at ? new Date((selectedOrder as any).created_at).toLocaleString() : ""}
                        </p>
                        <p className="mt-2 text-xs text-muted-foreground">Delivery Address</p>
                        <p className="text-sm">{formatAddress((selectedOrder as any).deliveryAddress || selectedOrder.shippingAddress)}</p>
                      </div>

                      <div className="rounded-lg border p-4">
                        <p className="text-xs text-muted-foreground">Items</p>
                        <div className="mt-2 space-y-2">
                          {(!Array.isArray(selectedOrder.items) || selectedOrder.items.length === 0) && (
                            <p className="text-sm text-muted-foreground">No items recorded.</p>
                          )}
                          {(Array.isArray(selectedOrder.items) ? selectedOrder.items : []).map((item: any, index: number) => (
                            <div key={`${item?.id || item?.name || 'item'}-${index}`} className="flex items-center justify-between gap-3 text-sm">
                              <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-md border border-border overflow-hidden bg-muted flex items-center justify-center">
                                  {item?.images?.[0] ? (
                                    <img
                                      src={item.images[0]}
                                      alt={item?.name || "Item"}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <span className="text-[10px] text-muted-foreground">No image</span>
                                  )}
                                </div>
                                <div>
                                  <p className="font-medium">{item?.name || "Item"}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {item?.selectedSize ? `Size: ${item.selectedSize}` : ""}
                                    {item?.selectedColor ? ` · Color: ${item.selectedColor}` : ""}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p>x{item?.quantity || 1}</p>
                                {item?.price && (
                                  <p className="text-xs text-muted-foreground">KSh {Number(item.price).toLocaleString()}</p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <p className="text-xs font-semibold">Update Status</p>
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

                        <div className="space-y-2">
                          <p className="text-xs font-semibold">Payment Reconciliation</p>
                          <Select value={reconStatus} onValueChange={setReconStatus}>
                            <SelectTrigger>
                              <SelectValue placeholder="Set payment status" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="awaiting_confirmation">Awaiting Confirmation</SelectItem>
                              <SelectItem value="confirmed">Confirmed</SelectItem>
                              <SelectItem value="failed">Failed</SelectItem>
                            </SelectContent>
                          </Select>
                          <Input
                            placeholder="M-Pesa receipt number"
                            value={reconReceipt}
                            onChange={e => setReconReceipt(e.target.value.toUpperCase())}
                          />
                          <Button onClick={() => handleReconcilePayment(selectedOrder.id)} disabled={!reconStatus && !reconReceipt}>
                            Save Payment Update
                          </Button>
                        </div>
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