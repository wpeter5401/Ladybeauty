import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { WishlistItem, Product } from "@shared/schema";

type WishlistItemWithProduct = WishlistItem & { product: Product };

export function useWishlist() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check authentication status
  useEffect(() => {
    // This would typically check if user is logged in
    // For now, we'll assume user can be authenticated via phone number
    const checkAuth = async () => {
      try {
        const response = await fetch("/api/auth/me", { credentials: "include" });
        setIsAuthenticated(response.ok);
      } catch {
        setIsAuthenticated(false);
      }
    };
    checkAuth();
  }, []);

  // Get wishlist items
  const { data: wishlistItems = [], isLoading } = useQuery<WishlistItemWithProduct[]>({
    queryKey: ["/api/wishlist"],
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Add to wishlist mutation
  const addToWishlistMutation = useMutation({
    mutationFn: async (productId: number) => {
      const response = await apiRequest("POST", "/api/wishlist", { productId });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wishlist"] });
    },
  });

  // Remove from wishlist mutation
  const removeFromWishlistMutation = useMutation({
    mutationFn: async (productId: number) => {
      await apiRequest("DELETE", `/api/wishlist/${productId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wishlist"] });
    },
  });

  // Helper functions
  const addToWishlist = async (productId: number) => {
    if (!isAuthenticated) {
      throw new Error("Authentication required");
    }
    return addToWishlistMutation.mutateAsync(productId);
  };

  const removeFromWishlist = async (productId: number) => {
    if (!isAuthenticated) {
      throw new Error("Authentication required");
    }
    return removeFromWishlistMutation.mutateAsync(productId);
  };

  const isInWishlist = (productId: number): boolean => {
    return wishlistItems.some(item => item.productId === productId);
  };

  const toggleWishlist = async (productId: number) => {
    if (isInWishlist(productId)) {
      await removeFromWishlist(productId);
    } else {
      await addToWishlist(productId);
    }
  };

  const wishlistCount = wishlistItems.length;

  const wishlistProducts = wishlistItems.map(item => item.product);

  return {
    wishlistItems: wishlistItems || [],
    wishlistProducts: wishlistItems?.map(item => item.product) || [],
    wishlistCount: wishlistItems?.length || 0,
    isLoading,
    isAuthenticated,
    addToWishlist,
    removeFromWishlist,
    toggleWishlist,
    isInWishlist,
    isAddingToWishlist: addToWishlistMutation.isPending,
    isRemovingFromWishlist: removeFromWishlistMutation.isPending,
  };
}

// Hook for quick authentication via phone number (M-Pesa style)
export function usePhoneAuth() {
  const loginMutation = useMutation({
    mutationFn: async (phone: string) => {
      const response = await apiRequest("POST", "/api/auth/login", { phone });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      queryClient.invalidateQueries({ queryKey: ["/api/wishlist"] });
    },
  });

  const login = async (phone: string) => {
    if (!phone.trim()) {
      throw new Error("Phone number is required");
    }
    
    // Ensure phone number starts with +254 for Kenya
    const formattedPhone = phone.startsWith("+254") 
      ? phone 
      : phone.startsWith("254") 
        ? `+${phone}` 
        : phone.startsWith("0") 
          ? `+254${phone.slice(1)}`
          : `+254${phone}`;
    
    return loginMutation.mutateAsync(formattedPhone);
  };

  return {
    login,
    isLoading: loginMutation.isPending,
    error: loginMutation.error,
  };
}
