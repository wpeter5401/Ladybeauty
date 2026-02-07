import { useWishlist as useCombinedWishlist, usePhoneAuth as useCombinedPhoneAuth } from "./use-wishlist-combined";

export function useWishlist() {
  return useCombinedWishlist();
}

export function usePhoneAuth() {
  return useCombinedPhoneAuth();
}
