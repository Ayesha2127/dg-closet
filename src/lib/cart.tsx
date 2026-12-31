"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  addToCart,
  cartTotals,
  parseStored,
  removeItem,
  setQty as setQtyPure,
  STORAGE_KEY,
  updateItem as updateItemPure,
  type CartItem,
} from "@/lib/cart-logic";

export type { CartItem };

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  add: (item: Omit<CartItem, "key" | "qty">, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  updateItem: (
    key: string,
    updates: {
      size?: string;
      color?: string;
      qty?: number;
      customRequest?: string;
    },
  ) => void;
  remove: (key: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function readStored(): CartItem[] {
  try {
    return parseStored(localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    setItems(readStored());
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Storage unavailable — cart stays in memory for this session.
    }
  }, [items]);

  const add = useCallback((item: Omit<CartItem, "key" | "qty">, qty = 1) => {
    setItems((prev) => addToCart(prev, item, qty));
  }, []);

  const setQty = useCallback((key: string, qty: number) => {
    setItems((prev) => setQtyPure(prev, key, qty));
  }, []);

  const updateItem = useCallback(
    (
      key: string,
      updates: {
        size?: string;
        color?: string;
        qty?: number;
        customRequest?: string;
      },
    ) => {
      setItems((prev) => updateItemPure(prev, key, updates));
    },
    [],
  );

  const remove = useCallback((key: string) => {
    setItems((prev) => removeItem(prev, key));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(() => {
    const { count, subtotal } = cartTotals(items);
    return { items, count, subtotal, add, setQty, updateItem, remove, clear };
  }, [items, add, setQty, updateItem, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
