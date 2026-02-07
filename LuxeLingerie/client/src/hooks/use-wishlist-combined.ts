import { useState, useEffect } from "react";
import { formatKenyanPhone } from "@/lib/phone-utils";

/**
 * Guest-first wishlist source of truth (localStorage only)
 */

const GUEST_WISHLIST_KEY = "lb_guest_wishlist";
const GUEST_ID_KEY = "lb_guest_id";
const CONTACT_PHONE_KEY = "lb_contact_phone";

function generateGuestId(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 9);
  return `guest-${timestamp}-${random}`;
}

function getOrCreateGuestId(): string {
  if (typeof window === "undefined") return "";
  const existing = localStorage.getItem(GUEST_ID_KEY);
  if (existing) return existing;
  const newId = generateGuestId();
  localStorage.setItem(GUEST_ID_KEY, newId);
  return newId;
}

function getGuestWishlist(): number[] {
  if (typeof window === "undefined") return [];
  try {
    const data = localStorage.getItem(GUEST_WISHLIST_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function setGuestWishlist(productIds: number[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(Array.from(new Set(productIds))));
  } catch {
    console.warn("Failed to save guest wishlist to localStorage");
  }
}

export function useWishlist() {
  const [guestId, setGuestId] = useState<string>("");
  const [guestWishlist, setGuestWishlistState] = useState<number[]>([]);

  useEffect(() => {
    setGuestWishlistState(getGuestWishlist());
    setGuestId(getOrCreateGuestId());
  }, []);

  const addToWishlist = async (productId: number) => {
    const current = getGuestWishlist();
    if (!current.includes(productId)) {
      const updated = [...current, productId];
      setGuestWishlist(updated);
      setGuestWishlistState(updated);
    }
  };

  const removeFromWishlist = async (productId: number) => {
    const current = getGuestWishlist();
    const updated = current.filter((id) => id !== productId);
    setGuestWishlist(updated);
    setGuestWishlistState(updated);
  };

  const isInWishlist = (productId: number) => guestWishlist.includes(productId);

  const toggleWishlist = async (productId: number) => {
    if (isInWishlist(productId)) {
      await removeFromWishlist(productId);
    } else {
      await addToWishlist(productId);
    }
  };

  return {
    wishlistItems: guestWishlist.map((id) => ({ product_id: id })),
    wishlistProducts: [],
    wishlistCount: guestWishlist.length,
    guestWishlist,
    guestWishlistCount: guestWishlist.length,
    guestId,
    isAuthenticated: false,
    userId: null,
    isLoading: false,
    addToWishlist,
    removeFromWishlist,
    toggleWishlist,
    isInWishlist,
    getGuestWishlistForMerge: () => guestWishlist,
    mergeGuestWishlistAfterSignup: async () => ({ merged: guestWishlist.length, duplicates: 0 }),
    isMerging: false,
    isAddingToWishlist: false,
    isRemovingFromWishlist: false,
  };
}

export function usePhoneAuth() {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const authenticate = async (phone: string, _password?: string, allowMarketing = false) => {
    setIsPending(true);
    setError(null);
    try {
      const formattedPhone = formatKenyanPhone(phone);
      if (typeof window !== "undefined") {
        localStorage.setItem(CONTACT_PHONE_KEY, formattedPhone);
      }
      return {
        success: true,
        phone: formattedPhone,
        allowMarketingUpdates: allowMarketing,
      };
    } catch (err: any) {
      setError(err instanceof Error ? err : new Error("Failed to save contact"));
      throw err;
    } finally {
      setIsPending(false);
    }
  };

  return {
    authenticate,
    isPending,
    error,
  };
}
