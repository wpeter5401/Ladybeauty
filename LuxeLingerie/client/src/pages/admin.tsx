import { useState } from "react";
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
import { insertProductSchema, insertBannerSchema, type Product, type Banner } from "@shared/schema";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Edit, Plus, Upload, FileText } from "lucide-react";
import { SIZE_OPTIONS, COLOR_OPTIONS, MOOD_OPTIONS } from "@/lib/constants";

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

const productFormSchema = insertProductSchema.extend({
  images: z.array(z.string()).or(z.string().transform(val => val.split(',').map(url => url.trim()))),
  sizes: z.array(z.string()),
  colors: z.array(z.string()),
  moods: z.array(z.string()),
  tags: z.array(z.string()),
  price: z.number().or(z.string().transform(val => parseInt(val) * 100)),
  salePrice: z.number().optional().or(z.string().optional().transform(val => val ? parseInt(val) * 100 : undefined)),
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
});

const bannerFormSchema = insertBannerSchema;

export default function Admin() {
  const { toast } = useToast();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [customCategory, setCustomCategory] = useState("");
  const [customColor, setCustomColor] = useState("");
  const [customMood, setCustomMood] = useState("");
  const [customTag, setCustomTag] = useState("");
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);

  // Login form
  const loginForm = useForm({
    resolver: zodResolver(z.object({
      username: z.string(),
      password: z.string(),
    })),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  // Product form
  const productForm = useForm({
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
      inStock: true,
      featured: false,
    },
  });

  // Settings form
  const settingsForm = useForm({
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
    },
  });

  // Fetch current settings
  const { data: currentSettings } = useQuery({
    queryKey: ["/api/admin/settings"],
    enabled: isAuthenticated,
  });

  // Settings update mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/admin/settings", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] });
      toast({ title: "Settings updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update settings", variant: "destructive" });
    },
  });

  // Banner form
  const bannerForm = useForm({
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
  const { data: products = [], refetch: refetchProducts } = useQuery({
    queryKey: ["/api/products"],
    enabled: isAuthenticated,
  });

  const { data: banners = [], refetch: refetchBanners } = useQuery({
    queryKey: ["/api/banners"],
    enabled: isAuthenticated,
  });

  // Mutations
  const loginMutation = useMutation({
    mutationFn: async (data: { username: string; password: string }) => {
      const response = await apiRequest("POST", "/api/auth/login", data);
      return response.json();
    },
    onSuccess: () => {
      setIsAuthenticated(true);
      toast({ title: "Logged in successfully" });
    },
    onError: () => {
      toast({ title: "Login failed", variant: "destructive" });
    },
  });

  const createProductMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/products", data);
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
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const response = await apiRequest("PUT", `/api/products/${id}`, data);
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
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/products/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({ title: "Product deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete product", variant: "destructive" });
    },
  });

  const createBannerMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/banners", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/banners"] });
      bannerForm.reset();
      toast({ title: "Banner created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create banner", variant: "destructive" });
    },
  });

  const updateBannerMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const response = await apiRequest("PUT", `/api/banners/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/banners"] });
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
      await apiRequest("DELETE", `/api/banners/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/banners"] });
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

    const uploadPromises = Array.from(files).map(async (file) => {
      const formData = new FormData();
      formData.append('image', file);

      try {
        // Upload to server endpoint that handles Replit Object Storage
        const response = await fetch('/api/upload/image', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          throw new Error('Upload failed');
        }

        const data = await response.json();
        return data.url;
      } catch (error) {
        console.error('Upload failed:', error);
        toast({ title: "Image upload failed", variant: "destructive" });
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
          price: parseInt(product.price) * 100,
          salePrice: product.salePrice ? parseInt(product.salePrice) * 100 : undefined,
          images: product.images ? product.images.split(';') : [],
          sizes: product.sizes ? product.sizes.split(';') : [],
          colors: product.colors ? product.colors.split(';') : [],
          moods: product.moods ? product.moods.split(';') : [],
          category: product.category || "",
          tags: product.tags ? product.tags.split(';') : [],
          inStock: product.inStock !== 'false',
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
  const handleLogin = (data: { username: string; password: string }) => {
    loginMutation.mutate(data);
  };

  const handleCreateProduct = (data: any) => {
    const processedData = {
      ...data,
      images: uploadedImages.length > 0 ? uploadedImages : data.images,
    };
    createProductMutation.mutate(processedData);
  };

  const handleUpdateProduct = (data: any) => {
    if (editingProduct) {
      const processedData = {
        ...data,
        images: uploadedImages.length > 0 ? uploadedImages : data.images,
      };
      updateProductMutation.mutate({ id: editingProduct.id, data: processedData });
    }
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setUploadedImages(product.images || []);
    productForm.reset({
      name: product.name,
      description: product.description,
      price: product.price / 100,
      salePrice: product.salePrice ? product.salePrice / 100 : undefined,
      images: product.images || [],
      sizes: product.sizes || [],
      colors: product.colors || [],
      moods: product.moods || [],
      category: product.category,
      tags: product.tags || [],
      inStock: product.inStock,
      featured: product.featured,
    });
  };

  const handleCreateBanner = (data: any) => {
    createBannerMutation.mutate(data);
  };

  const handleUpdateBanner = (data: any) => {
    if (editingBanner) {
      updateBannerMutation.mutate({ id: editingBanner.id, data });
    }
  };

  const handleEditBanner = (banner: Banner) => {
    setEditingBanner(banner);
    bannerForm.reset(banner);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-display text-2xl">Admin Login</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...loginForm}>
              <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-4">
                <FormField
                  control={loginForm.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={loginForm.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input type="password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button 
                  type="submit" 
                  className="w-full btn-secondary"
                  disabled={loginMutation.isPending}
                >
                  {loginMutation.isPending ? "Logging in..." : "Login"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8">
          <h1 className="text-display text-4xl font-bold text-foreground mb-2">
            Lady Beauty Admin
          </h1>
          <p className="text-muted-foreground">Manage your luxury lingerie store</p>
        </header>

        <Tabs defaultValue="products" className="space-y-6">
          <TabsList>
            <TabsTrigger value="products">Products</TabsTrigger>
            <TabsTrigger value="banners">Banners</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="import">Import</TabsTrigger>
          </TabsList>

          <TabsContent value="import" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-display">Import Products from CSV</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Upload a CSV file with columns: name, description, price, salePrice, images (semicolon-separated), 
                    sizes (semicolon-separated), colors (semicolon-separated), moods (semicolon-separated), 
                    category, tags (semicolon-separated), inStock, featured
                  </p>
                  <div className="flex items-center gap-4">
                    <Input
                      type="file"
                      accept=".csv"
                      onChange={handleCsvImport}
                      className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold"
                    />
                    <FileText className="h-5 w-5 text-muted-foreground" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="products" className="space-y-6">
            {/* Product Form */}
            <Card>
              <CardHeader>
                <CardTitle className="text-display">
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...productForm}>
                  <form 
                    onSubmit={productForm.handleSubmit(editingProduct ? handleUpdateProduct : handleCreateProduct)} 
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={productForm.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Name</FormLabel>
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
                                  <SelectItem key={category} value={category.toLowerCase()}>
                                    {category}
                                  </SelectItem>
                                ))}
                                <SelectItem value="custom">Custom Category</SelectItem>
                              </SelectContent>
                            </Select>
                            {field.value === "custom" && (
                              <Input
                                placeholder="Enter custom category"
                                value={customCategory}
                                onChange={(e) => {
                                  setCustomCategory(e.target.value);
                                  field.onChange(e.target.value);
                                }}
                              />
                            )}
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={productForm.control}
                        name="price"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Price (KSh)</FormLabel>
                            <FormControl>
                              <Input type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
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
                              <Input type="number" {...field} onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)} />
                            </FormControl>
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
                            <Textarea {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Image Upload */}
                    <div className="space-y-4">
                      <Label>Product Images</Label>
                      <div className="flex items-center gap-4">
                        <Input
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0"
                        />
                        <Upload className="h-5 w-5" />
                      </div>
                      {uploadedImages.length > 0 && (
                        <div className="grid grid-cols-4 gap-2">
                          {uploadedImages.map((url, index) => (
                            <img key={index} src={url} alt="Product" className="w-20 h-20 object-cover rounded" />
                          ))}
                        </div>
                      )}
                      <FormField
                        control={productForm.control}
                        name="images"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Or enter image URLs (comma-separated)</FormLabel>
                            <FormControl>
                              <Textarea {...field} value={Array.isArray(field.value) ? field.value.join(', ') : field.value} onChange={(e) => field.onChange(e.target.value)} placeholder="https://..., https://..." />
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
                          <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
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



                    <div className="flex items-center space-x-4">
                      <FormField
                        control={productForm.control}
                        name="inStock"
                        render={({ field }) => (
                          <FormItem className="flex items-center space-x-2">
                            <FormControl>
                              <Checkbox checked={field.value} onCheckedChange={field.onChange} />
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

            {/* Products List */}
            <Card>
              <CardHeader>
                <CardTitle className="text-display">Products</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {products.map((product: Product) => (
                    <div key={product.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <h3 className="font-semibold">{product.name}</h3>
                        <p className="text-sm text-muted-foreground">{product.description}</p>
                        <div className="flex gap-2 mt-2">
                          {product.moods.map(mood => (
                            <Badge key={mood} variant="secondary" className="mood-tag">
                              {mood}
                            </Badge>
                          ))}
                        </div>
                        <div className="flex items-center gap-4 mt-2">
                          <span className="font-semibold">KSh {(product.salePrice || product.price) / 100}</span>
                          {product.salePrice && (
                            <span className="text-sm line-through text-muted-foreground">
                              KSh {product.price / 100}
                            </span>
                          )}
                          {product.featured && <Badge>Featured</Badge>}
                          {!product.inStock && <Badge variant="destructive">Out of Stock</Badge>}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEditProduct(product)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deleteProductMutation.mutate(product.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="banners" className="space-y-6">
            {/* Banner Form */}
            <Card>
              <CardHeader>
                <CardTitle className="text-display">
                  {editingBanner ? "Edit Banner" : "Add New Banner"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...bannerForm}>
                  <form 
                    onSubmit={bannerForm.handleSubmit(editingBanner ? handleUpdateBanner : handleCreateBanner)} 
                    className="space-y-4"
                  >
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
                      <FormField
                        control={bannerForm.control}
                        name="order"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Order</FormLabel>
                            <FormControl>
                              <Input type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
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
                          <FormLabel>Image URL</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex gap-4">
                      <Button 
                        type="submit" 
                        className="btn-secondary"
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

            {/* Banners List */}
            <Card>
              <CardHeader>
                <CardTitle className="text-display">Banners</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {banners.map((banner: Banner) => (
                    <div key={banner.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <h3 className="font-semibold">{banner.title}</h3>
                        {banner.subtitle && (
                          <p className="text-sm text-muted-foreground">{banner.subtitle}</p>
                        )}
                        <div className="flex items-center gap-4 mt-2">
                          <span className="text-sm">Order: {banner.order}</span>
                          {banner.isActive ? (
                            <Badge>Active</Badge>
                          ) : (
                            <Badge variant="secondary">Inactive</Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEditBanner(banner)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deleteBannerMutation.mutate(banner.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            {/* Settings Form */}
            <Card>
              <CardHeader>
                <CardTitle className="text-display">Global Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.target as HTMLFormElement);
                  const settings = {
                    store: {
                      name: formData.get('storeName') as string,
                      description: formData.get('storeDescription') as string,
                      contactEmail: formData.get('contactEmail') as string,
                      contactPhone: formData.get('contactPhone') as string,
                    },
                    mpesa: {
                      consumerKey: formData.get('mpesaConsumerKey') as string,
                      consumerSecret: formData.get('mpesaConsumerSecret') as string,
                      businessShortCode: formData.get('mpesaBusinessShortCode') as string,
                      passkey: formData.get('mpesaPasskey') as string,
                      callbackUrl: formData.get('mpesaCallbackUrl') as string,
                      enabled: formData.get('mpesaEnabled') === 'on',
                      environment: formData.get('mpesaEnvironment') as 'sandbox' | 'live',
                    },
                    assistant: {
                      name: formData.get('assistantName') as string,
                      personality: formData.get('assistantPersonality') as string,
                      enabled: formData.get('assistantEnabled') === 'on',
                    }
                  };
                  updateSettingsMutation.mutate(settings);
                }}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Store Settings</CardTitle>
                <CardDescription>Configure your store information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="storeName">Store Name</Label>
                  <Input
                    id="storeName"
                    name="storeName"
                    placeholder="Lady Beauty"
                    defaultValue={currentSettings?.store?.name || "Lady Beauty"}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="storeDescription">Store Description</Label>
                  <Textarea
                    id="storeDescription"
                    name="storeDescription"
                    placeholder="Luxury lingerie collection..."
                    defaultValue={currentSettings?.store?.description || "Premium luxury lingerie collection for the modern woman"}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contactEmail">Contact Email</Label>
                  <Input
                    id="contactEmail"
                    name="contactEmail"
                    type="email"
                    placeholder="hello@ladybeauty.com"
                    defaultValue={currentSettings?.store?.contactEmail || "hello@ladybeauty.com"}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contactPhone">Contact Phone</Label>
                  <Input
                    id="contactPhone"
                    name="contactPhone"
                    placeholder="+254 XXX XXX XXX"
                    defaultValue={currentSettings?.store?.contactPhone || "+254 700 000 000"}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>M-Pesa Configuration</CardTitle>
                <CardDescription>Configure M-Pesa payment settings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="mpesaConsumerKey">Consumer Key</Label>
                  <Input
                    id="mpesaConsumerKey"
                    name="mpesaConsumerKey"
                    type="password"
                    placeholder="Enter M-Pesa Consumer Key"
                    defaultValue={currentSettings?.mpesa?.consumerKey || ""}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mpesaConsumerSecret">Consumer Secret</Label>
                  <Input
                    id="mpesaConsumerSecret"
                    name="mpesaConsumerSecret"
                    type="password"
                    placeholder="Enter M-Pesa Consumer Secret"
                    defaultValue={currentSettings?.mpesa?.consumerSecret || ""}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mpesaBusinessShortCode">Business Short Code</Label>
                  <Input
                    id="mpesaBusinessShortCode"
                    name="mpesaBusinessShortCode"
                    placeholder="174379"
                    defaultValue={currentSettings?.mpesa?.businessShortCode || "174379"}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mpesaPasskey">Passkey</Label>
                  <Input
                    id="mpesaPasskey"
                    name="mpesaPasskey"
                    type="password"
                    placeholder="Enter M-Pesa Passkey"
                    defaultValue={currentSettings?.mpesa?.passkey || ""}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mpesaCallbackUrl">Callback URL</Label>
                  <Input
                    id="mpesaCallbackUrl"
                    name="mpesaCallbackUrl"
                    placeholder="https://your-domain.com/api/mpesa/callback"
                    defaultValue={currentSettings?.mpesa?.callbackUrl || ""}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mpesaEnvironment">Environment</Label>
                  <Select name="mpesaEnvironment" defaultValue={currentSettings?.mpesa?.environment || "sandbox"}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select environment" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sandbox">Sandbox</SelectItem>
                      <SelectItem value="live">Live</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch id="mpesaEnabled" name="mpesaEnabled" defaultChecked={currentSettings?.mpesa?.enabled || false} />
                  <Label htmlFor="mpesaEnabled">Enable M-Pesa Payments</Label>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>AI Assistant</CardTitle>
                <CardDescription>Configure Mrs.L AI assistant</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="assistantName">Assistant Name</Label>
                  <Input
                    id="assistantName"
                    name="assistantName"
                    placeholder="Mrs.L"
                    defaultValue={currentSettings?.assistant?.name || "Mrs.L"}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="assistantPersonality">Personality</Label>
                  <Textarea
                    id="assistantPersonality"
                    name="assistantPersonality"
                    placeholder="Describe the AI assistant's personality..."
                    defaultValue={currentSettings?.assistant?.personality || "Sophisticated, helpful, and knowledgeable about luxury lingerie"}
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Switch id="assistantEnabled" name="assistantEnabled" defaultChecked={currentSettings?.assistant?.enabled || false} />
                  <Label htmlFor="assistantEnabled">Enable AI Assistant</Label>
                </div>
              </CardContent>
            </Card>
          </div>

                    <Button 
                      type="submit" 
                      className="btn-secondary"
                      disabled={updateSettingsMutation.isPending}
                    >
                      {updateSettingsMutation.isPending ? "Updating..." : "Update Settings"}
                    </Button>
                  </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
import { Switch } from "@/components/ui/switch"
import { CardDescription } from "@/components/ui/card"