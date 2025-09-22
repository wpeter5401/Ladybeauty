import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Product } from '@shared/schema';

interface CartItem extends Product {
  in_stock: boolean;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
}

interface CartStore {
  items: CartItem[];
  cartItems: CartItem[];
  isOpen: boolean;
  addItem: (product: Product, selectedSize?: string, selectedColor?: string) => void;
  addToCart: (product: Product, selectedSize?: string, selectedColor?: string) => void;
  removeItem: (productId: number) => void;
  removeFromCart: (productId: number, selectedSize?: string, selectedColor?: string) => void;
  updateQuantity: (productId: number, quantity: number, selectedSize?: string, selectedColor?: string) => void;
  clearCart: () => void;
  toggleCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  getTotalPrice: () => number;
  getTotalItems: () => number;
}

export const useCart = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      cartItems: [],
      isOpen: false,

      addItem: (product: Product, selectedSize?: string, selectedColor?: string) => {
        const items = get().items;
        const existingItem = items.find(
          item => item.id === product.id && 
                  item.selectedSize === selectedSize && 
                  item.selectedColor === selectedColor
        );

        if (existingItem) {
          set({
            items: items.map(item =>
              item.id === product.id && 
              item.selectedSize === selectedSize && 
              item.selectedColor === selectedColor
                ? { ...item, quantity: item.quantity + 1 }
                : item
            ),
          });
        } else {
          const cartItem: CartItem = {
            ...product,
            quantity: 1,
            selectedSize,
            selectedColor,
            in_stock: !!product.in_stock,
          };
          const newItems = [...items, cartItem];
          set({ items: newItems, cartItems: newItems });
        }
      },

      addToCart: (product: Product, selectedSize?: string, selectedColor?: string) => {
        get().addItem(product, selectedSize, selectedColor);
      },

      removeItem: (productId: number) => {
        const newItems = get().items.filter(item => item.id !== productId);
        set({ items: newItems, cartItems: newItems });
      },

      removeFromCart: (productId: number, selectedSize?: string, selectedColor?: string) => {
        const newItems = get().items.filter(item => 
          !(item.id === productId && 
            item.selectedSize === selectedSize && 
            item.selectedColor === selectedColor)
        );
        set({ items: newItems, cartItems: newItems });
      },

      updateQuantity: (productId: number, quantity: number, selectedSize?: string, selectedColor?: string) => {
        if (quantity <= 0) {
          get().removeFromCart(productId, selectedSize, selectedColor);
          return;
        }

        const newItems = get().items.map(item =>
          item.id === productId && 
          item.selectedSize === selectedSize && 
          item.selectedColor === selectedColor
            ? { ...item, quantity } 
            : item
        );
        set({ items: newItems, cartItems: newItems });
      },

      clearCart: () => set({ items: [], cartItems: [] }),

      toggleCart: () => set({ isOpen: !get().isOpen }),

      openCart: () => set({ isOpen: true }),

      closeCart: () => set({ isOpen: false }),

      getTotalPrice: () => {
        return get().items.reduce((total, item) => {
          const price = item.salePrice || item.price;
          return total + (price * item.quantity);
        }, 0);
      },

      getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0);
      },
    }),
    {
      name: 'cart-storage',
    }
  )
);