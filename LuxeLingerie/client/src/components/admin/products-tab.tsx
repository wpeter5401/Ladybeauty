import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProductForm } from "./product-form";
import { ProductsList } from "./products-list";
import { useToast } from "@/hooks/use-toast";
import { productService } from "@/services/admin.service";
import type { Product } from "@shared/schema";

interface ProductsTabProps {
  onBack?: () => void;
}

export function ProductsTab({ onBack }: ProductsTabProps) {
  const { toast } = useToast();
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);

  // Fetch products
  const { data: products = [], isLoading: isLoadingProducts, refetch } = useQuery({
    queryKey: ["/api/products"],
    queryFn: productService.fetchProducts
  });

  // Create product mutation
  const createMutation = useMutation({
    mutationFn: productService.createProduct,
    onSuccess: () => {
      toast({
        title: "Product created",
        description: "Your product has been added successfully"
      });
      setShowForm(false);
      refetch();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create product",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Update product mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      productService.updateProduct(id, data),
    onSuccess: () => {
      toast({
        title: "Product updated",
        description: "Your product has been updated successfully"
      });
      setEditingProduct(null);
      setShowForm(false);
      refetch();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to update product",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Delete product mutation
  const deleteMutation = useMutation({
    mutationFn: productService.deleteProduct,
    onSuccess: () => {
      toast({
        title: "Product deleted",
        description: "Your product has been removed"
      });
      refetch();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to delete product",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const handleSubmit = async (data: any) => {
    if (editingProduct) {
      await updateMutation.mutateAsync({
        id: editingProduct.id,
        data
      });
    } else {
      await createMutation.mutateAsync(data);
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setShowForm(true);
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingProduct(null);
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          {onBack && (
            <Button variant="ghost" size="sm" onClick={onBack} className="h-9 w-9 p-0">
              <ChevronLeft className="h-4 w-4" />
            </Button>
          )}
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Products</h2>
            <p className="text-sm text-muted-foreground">
              Manage your product catalog, pricing, and availability
            </p>
          </div>
        </div>
        {!showForm && (
          <Button
            onClick={() => {
              setEditingProduct(null);
              setShowForm(true);
            }}
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </Button>
        )}
      </div>

      {/* Form or List */}
      {showForm ? (
        <Card className="p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold">
                {editingProduct ? "Edit Product" : "Create New Product"}
              </h3>
              <p className="text-sm text-muted-foreground">
                Add clear details and rich visuals to help customers decide faster.
              </p>
            </div>
            {!createMutation.isPending && !updateMutation.isPending && (
              <Button variant="ghost" size="sm" onClick={handleCancel}>
                Cancel
              </Button>
            )}
          </div>
          <ProductForm
            initialProduct={editingProduct || undefined}
            onSubmit={handleSubmit}
            isLoading={createMutation.isPending || updateMutation.isPending}
          />
        </Card>
      ) : (
        <ProductsList
          products={products}
          isLoading={isLoadingProducts}
          onEdit={handleEdit}
          onDelete={(id) => deleteMutation.mutate(id)}
          isDeleting={deleteMutation.isPending}
        />
      )}
    </div>
  );
}
