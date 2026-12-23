
"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export interface CartLine { productId: string; slug: string; nameAr: string; nameEn: string; image: string; priceCents: number; quantity: number; }
interface CartState {
  lines: CartLine[]; count: number; subtotalCents: number;
  add: (line: Omit<CartLine, "quantity">, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void; clear: () => void;
}
const CartContext = createContext<CartState | null>(null);
const KEY = "mounix_cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  useEffect(() => {
    try { setLines(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch { setLines([]); }
  }, []);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(lines)); }, [lines]);
  const add = useCallback((line: Omit<CartLine, "quantity">, quantity = 1) => {
    setLines((prev) => {
      const found = prev.find((l) => l.productId === line.productId);
      if (found) return prev.map((l) => l.productId === line.productId ? { ...l, quantity: l.quantity + quantity } : l);
      return [...prev, { ...line, quantity }];
    });
  }, []);
  const setQuantity = useCallback((productId: string, quantity: number) => {
    setLines((prev) => quantity < 1
      ? prev.filter((l) => l.productId !== productId)
      : prev.map((l) => l.productId === productId ? { ...l, quantity } : l));
  }, []);
  const remove = useCallback((productId: string) => setLines((prev) => prev.filter((l) => l.productId !== productId)), []);
  const clear = useCallback(() => setLines([]), []);
  const value = useMemo<CartState>(() => ({
    lines, count: lines.reduce((s, l) => s + l.quantity, 0),
    subtotalCents: lines.reduce((s, l) => s + l.priceCents * l.quantity, 0),
    add, setQuantity, remove, clear,
  }), [lines, add, setQuantity, remove, clear]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
export function useCart(): CartState {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart outside CartProvider");
  return ctx;
}
