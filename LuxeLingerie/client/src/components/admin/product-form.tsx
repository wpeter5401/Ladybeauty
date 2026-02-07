import { useEffect, useRef, useState } from "react";
import { useForm, type SubmitHandler, type UseFormReturn, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { ImageUploader } from "./image-uploader";
import { ColorPicker } from "./color-picker";
import { ProductColorPreview } from "./product-color-preview";
import { useImageUpload } from "@/hooks/use-image-upload";
import { useProductColors } from "@/hooks/use-product-colors";
import { useToast } from "@/hooks/use-toast";
import { SIZE_OPTIONS, MOOD_OPTIONS, CATEGORIES, validateProductData } from "@/lib/admin-utils";
import type { Product } from "@shared/schema";
import { Loader2, ChevronDown } from "lucide-react";

const productFormSchema = z.object({
  name: z.string().min(1, "Product name is required"),
  description: z.string().min(1, "Description is required"),
  price: z.number().min(1, "Price must be greater than 0"),
  salePrice: z.preprocess(
    (value) => (typeof value === "number" && Number.isNaN(value) ? undefined : value),
    z.number().optional()
  ),
  sizes: z.array(z.string()).min(1, "Select at least one size"),
  colors: z.array(z.string()).min(1, "Select at least one color"),
  moods: z.array(z.string()).min(1, "Select at least one mood"),
  category: z.string().min(1, "Select a category"),
  tags: z.array(z.string()).default([]),
  in_stock: z.boolean().default(true),
  featured: z.boolean().default(false),
});

type ProductFormData = z.infer<typeof productFormSchema>;

interface ProductFormProps {
  initialProduct?: Product;
  onSubmit: (data: ProductFormData & { images: string[] }) => Promise<void>;
  isLoading?: boolean;
}

export function ProductForm({ initialProduct, onSubmit, isLoading = false }: ProductFormProps) {
  const { toast } = useToast();
  const imageUpload = useImageUpload(initialProduct?.images || []);
  const productColors = useProductColors({
    productId: initialProduct?.id || 0,
    initialSelectedColors: initialProduct?.colors || [],
  });
  const [customSize, setCustomSize] = useState("");
  const [customMood, setCustomMood] = useState("");
  const [customTag, setCustomTag] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [showColorPreview, setShowColorPreview] = useState(false);
  const lastExtractedImagesRef = useRef<string[]>([]);

  // Extract colors from all uploaded images (product-specific)
  useEffect(() => {
    if (!initialProduct?.id) return; // Only extract for existing products

    const allImages = [
      ...imageUpload.images.map((img) => img.preview),
      ...imageUpload.existingImages,
    ].filter(Boolean) as string[];

    if (allImages.length === 0 || JSON.stringify(allImages) === JSON.stringify(lastExtractedImagesRef.current)) {
      return;
    }

    // Extract colors from all images
    productColors.extractColorsFromMultiple(allImages).then(() => {
      lastExtractedImagesRef.current = allImages;
    });
  }, [initialProduct?.id, imageUpload.images.length, imageUpload.existingImages.length, productColors.extractColorsFromMultiple]);

  const form: UseFormReturn<ProductFormData> = useForm<ProductFormData>({
    resolver: zodResolver(productFormSchema as z.ZodTypeAny),
    defaultValues: {
      name: initialProduct?.name || "",
      description: initialProduct?.description || "",
      price: initialProduct?.price || 0,
      salePrice: initialProduct?.salePrice == null ? undefined : initialProduct.salePrice,
      sizes: initialProduct?.sizes || [],
      colors: initialProduct?.colors || [],
      moods: initialProduct?.moods || [],
      category: initialProduct?.category || "",
      tags: initialProduct?.tags || [],
      in_stock: initialProduct?.in_stock !== false,
      featured: initialProduct?.featured || false,
    }
  });

  const uploadToCloudinary = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', 'LADYBEAUTYKENYA');
    formData.append('folder', 'STORE');
    const publicId = `product_${Date.now()}_${file.name.replace(/\s/g, '_')}`;
    formData.append('public_id', publicId);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/dl1inhoku/image/upload`,
      { method: 'POST', body: formData }
    );
    if (!response.ok) throw new Error('Upload failed');
    const uploadData = await response.json();
    return `${uploadData.secure_url}?t=${Date.now()}`;
  };

  const handleSubmit: SubmitHandler<ProductFormData> = async (data) => {
    // Validate images
    const totalImages = imageUpload.existingImages.length + imageUpload.images.length;
    if (totalImages === 0) {
      toast({
        title: "No images",
        description: "Please add at least one product image",
        variant: "destructive"
      });
      return;
    }

    // Validate other data
    const validation = validateProductData({
      ...data,
      images: Array(totalImages).fill("placeholder") // Just need length check
    });

    if (!validation.valid) {
      validation.errors.forEach(error => {
        toast({
          title: "Validation Error",
          description: error,
          variant: "destructive"
        });
      });
      return;
    }

    try {
      // Upload new images to Cloudinary
      setIsUploading(true);
      const uploadedUrls = await imageUpload.uploadImages(uploadToCloudinary);
      setIsUploading(false);

      // Combine existing images with newly uploaded ones
      const allImages = [
        ...imageUpload.existingImages,
        ...uploadedUrls
      ];

      await onSubmit({
        ...data,
        images: allImages
      });

      // Save colors to database
      if (initialProduct?.id && productColors.selectedColors.length > 0) {
        try {
          await productColors.saveColors();
        } catch (error) {
          console.error("Failed to save colors:", error);
        }
      }

      imageUpload.reset();
      form.reset();
      productColors.resetColors();
      toast({
        title: "Success",
        description: initialProduct ? "Product updated successfully" : "Product created successfully"
      });
    } catch (error: any) {
      setIsUploading(false);
      toast({
        title: "Error",
        description: error.message || "Failed to save product",
        variant: "destructive"
      });
    }
  };

  const handleInvalidSubmit = (errors: FieldErrors<ProductFormData>) => {
    const firstError = Object.values(errors)[0];
    const description =
      (firstError as { message?: string })?.message ||
      (Array.isArray(firstError) ? firstError[0]?.message : undefined) ||
      "Please fix the highlighted fields and try again.";

    toast({
      title: "Please check the form",
      description,
      variant: "destructive"
    });
  };

  return (
    <form onSubmit={form.handleSubmit(handleSubmit, handleInvalidSubmit)} className="space-y-7">
      {/* Basic Info */}
      <Card className="p-6 space-y-5 shadow-sm">
        <div>
          <h3 className="text-base font-semibold">Basic Information</h3>
          <p className="text-xs text-muted-foreground">Core details shown to customers.</p>
        </div>

        <div className="grid gap-4">
          <div>
            <Label htmlFor="name" className="text-xs">Product Name</Label>
            <Input
              id="name"
              placeholder="e.g., Black Lace Panty"
              {...form.register("name")}
            />
            {form.formState.errors.name && (
              <p className="text-xs text-destructive mt-1">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="description" className="text-xs">Description</Label>
            <Textarea
              id="description"
              placeholder="Describe your product..."
              className="min-h-28"
              {...form.register("description")}
            />
            {form.formState.errors.description && (
              <p className="text-xs text-destructive mt-1">{form.formState.errors.description.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="category" className="text-xs">Category</Label>
              <Select
                value={form.watch("category")}
                onValueChange={(value) => form.setValue("category", value)}
              >
                <SelectTrigger id="category" className="text-xs">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.category && (
                <p className="text-xs text-destructive mt-1">{form.formState.errors.category.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="price" className="text-xs">Price (KSh)</Label>
              <Input
                id="price"
                type="number"
                placeholder="0"
                {...form.register("price", { valueAsNumber: true })}
              />
              {form.formState.errors.price && (
                <p className="text-xs text-destructive mt-1">{form.formState.errors.price.message}</p>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="salePrice" className="text-xs">Sale Price (KSh) - Optional</Label>
            <Input
              id="salePrice"
              type="number"
              placeholder="Leave empty if no sale"
              {...form.register("salePrice", { valueAsNumber: true })}
            />
          </div>
        </div>
      </Card>

      {/* Images */}
      <Card className="p-6 shadow-sm">
        <ImageUploader
          images={imageUpload.images}
          existingImages={imageUpload.existingImages}
          onAddImages={imageUpload.addImages}
          onRemoveImage={imageUpload.removeImage}
          onRemoveExisting={imageUpload.removeExistingImage}
          maxImages={8}
          currentImages={imageUpload.totalImages}
        />
      </Card>

      {/* Colors */}
      <Card className="p-6 space-y-4 shadow-sm">
        <div>
          <h3 className="text-base font-semibold">Product Colors</h3>
          <p className="text-xs text-muted-foreground">Extract colors from product images or select manually.</p>
        </div>

        <div>
          <Label className="text-xs block mb-3">Colors</Label>
          <p className="text-xs text-muted-foreground mb-4">Extract colors from product images or select manually</p>
          
          <ColorPicker
            productId={initialProduct?.id || 0}
            extractedColors={productColors.extractedColors}
            selectedColors={productColors.selectedColors}
            allImages={[
              ...imageUpload.images.map((img) => img.preview),
              ...imageUpload.existingImages,
            ].filter(Boolean) as string[]}
            onExtractImages={async (imageUrls) => {
              const result = await productColors.extractColorsFromMultiple(imageUrls);
              if (result) {
                form.setValue("colors", productColors.selectedColors);
              }
            }}
            onColorSelect={(colors) => {
              productColors.updateSelectedColors(colors);
              form.setValue("colors", colors);
            }}
            onExtractImage={async (imageUrl) => {
              const result = await productColors.extractColors(imageUrl);
              if (result) {
                form.setValue("colors", productColors.selectedColors);
              }
            }}
            previewImage={(imageUpload.images[0]?.preview || imageUpload.existingImages[0]) || ""}
            disabled={isUploading}
            maxColors={8}
          />

          {form.formState.errors.colors && (
            <p className="text-xs text-destructive mt-2">{form.formState.errors.colors.message}</p>
          )}

          {productColors.selectedColors.length > 0 && (
            <div className="mt-4 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full mb-4 flex items-center justify-center gap-2"
                onClick={() => setShowColorPreview(!showColorPreview)}
              >
                {showColorPreview ? "Hide" : "Show"} Live Preview
                <ChevronDown className={`h-4 w-4 transition-transform ${showColorPreview ? "rotate-180" : ""}`} />
              </Button>

              {showColorPreview && (
                <ProductColorPreview
                  colors={productColors.selectedColors}
                  productName={form.watch("name") || "Product Name"}
                  productPrice={form.watch("price") || 0}
                  productImage={(imageUpload.images[0]?.preview || imageUpload.existingImages[0]) || "https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?w=500&h=500&fit=crop"}
                />
              )}
            </div>
          )}
        </div>
      </Card>

      {/* Attributes */}
      <Card className="p-6 space-y-5 shadow-sm">
        <div>
          <h3 className="text-base font-semibold">Attributes</h3>
          <p className="text-xs text-muted-foreground">Help customers find the right fit.</p>
        </div>

        <div>
          <Label className="text-xs block mb-2">Sizes</Label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {SIZE_OPTIONS.map((size) => (
              <label key={size} className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={form.watch("sizes").includes(size)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      form.setValue("sizes", [...form.watch("sizes"), size]);
                    } else {
                      form.setValue("sizes", form.watch("sizes").filter(s => s !== size));
                    }
                  }}
                />
                <span className="text-xs">{size}</span>
              </label>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-2 mt-3">
            <Input
              placeholder="Add custom size"
              value={customSize}
              onChange={(e) => setCustomSize(e.target.value)}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (!customSize.trim()) return;
                const current = Array.from(form.watch("sizes") as Iterable<string>);
                const value = customSize.trim();
                if (!current.includes(value)) {
                  form.setValue("sizes", current.concat(value));
                }
                setCustomSize("");
              }}
            >
              Add
            </Button>
          </div>
          {form.watch("sizes").length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {form.watch("sizes").map((size) => (
                <Button
                  key={size}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => form.setValue("sizes", form.watch("sizes").filter(s => s !== size))}
                >
                  {size} ×
                </Button>
              ))}
            </div>
          )}
          {form.formState.errors.sizes && (
            <p className="text-xs text-destructive mt-2">{form.formState.errors.sizes.message}</p>
          )}
        </div>

        <div>
          <Label className="text-xs block mb-2">Moods</Label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {MOOD_OPTIONS.map((mood) => (
              <label key={mood} className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={form.watch("moods").includes(mood)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      form.setValue("moods", [...form.watch("moods"), mood]);
                    } else {
                      form.setValue("moods", form.watch("moods").filter(m => m !== mood));
                    }
                  }}
                />
                <span className="text-xs">{mood}</span>
              </label>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-2 mt-3">
            <Input
              placeholder="Add custom mood"
              value={customMood}
              onChange={(e) => setCustomMood(e.target.value)}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (!customMood.trim()) return;
                const current = Array.from(form.watch("moods") as Iterable<string>);
                const value = customMood.trim();
                if (!current.includes(value)) {
                  form.setValue("moods", current.concat(value));
                }
                setCustomMood("");
              }}
            >
              Add
            </Button>
          </div>
          {form.watch("moods").length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {form.watch("moods").map((mood) => (
                <Button
                  key={mood}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => form.setValue("moods", form.watch("moods").filter(m => m !== mood))}
                >
                  {mood} ×
                </Button>
              ))}
            </div>
          )}
          {form.formState.errors.moods && (
            <p className="text-xs text-destructive mt-2">{form.formState.errors.moods.message}</p>
          )}
        </div>

        <div>
          <Label className="text-xs block mb-2">Tags</Label>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              placeholder="Add tag"
              value={customTag}
              onChange={(e) => setCustomTag(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (!customTag.trim()) return;
                  const current = Array.from(form.watch("tags") as Iterable<string>);
                  const value = customTag.trim();
                  if (!current.includes(value)) {
                    form.setValue("tags", current.concat(value));
                  }
                  setCustomTag("");
                }
              }}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (!customTag.trim()) return;
                const current = Array.from(form.watch("tags") as Iterable<string>);
                const value = customTag.trim();
                if (!current.includes(value)) {
                  form.setValue("tags", current.concat(value));
                }
                setCustomTag("");
              }}
            >
              Add
            </Button>
          </div>
          {form.watch("tags").length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {form.watch("tags").map((tag) => (
                <Button
                  key={tag}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => form.setValue("tags", form.watch("tags").filter(t => t !== tag))}
                >
                  {tag} ×
                </Button>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Status */}
      <Card className="p-6 space-y-4 shadow-sm">
        <div>
          <h3 className="text-base font-semibold">Status</h3>
          <p className="text-xs text-muted-foreground">Control visibility and availability.</p>
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <Checkbox
            checked={form.watch("in_stock")}
            onCheckedChange={(checked) => form.setValue("in_stock", checked as boolean)}
          />
          <span className="text-xs">In Stock</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <Checkbox
            checked={form.watch("featured")}
            onCheckedChange={(checked) => form.setValue("featured", checked as boolean)}
          />
          <span className="text-xs">Featured Product</span>
        </label>
      </Card>

      {/* Submit */}
      <Button 
        type="submit" 
        disabled={isLoading || isUploading || form.formState.isSubmitting} 
        className="w-full sm:w-auto gap-2"
      >
        {(isUploading || isLoading) && <Loader2 className="h-4 w-4 animate-spin" />}
        {isUploading
          ? "Uploading images..."
          : isLoading
          ? "Saving..."
          : initialProduct
          ? "Update Product"
          : "Create Product"}
      </Button>
    </form>
  );
}
