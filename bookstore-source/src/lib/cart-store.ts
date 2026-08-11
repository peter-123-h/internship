import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";

type CartRow = { id: string; book_id: string; quantity: number; books: { id: string; title: string; author: string; price_cents: number; cover_url: string | null; stock: number } };

let cartCache: CartRow[] = [];
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export const cartStore = {
  get: () => cartCache,
  subscribe: (cb: () => void) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
  async refresh() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { cartCache = []; notify(); return; }
    const { data } = await supabase
      .from("cart_items")
      .select("id, book_id, quantity, books ( id, title, author, price_cents, cover_url, stock )")
      .eq("user_id", user.id);
    cartCache = (data as unknown as CartRow[]) ?? [];
    notify();
  },
  async add(bookId: string, qty = 1) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Sign in to add to cart");
    const existing = cartCache.find((c) => c.book_id === bookId);
    if (existing) {
      await supabase.from("cart_items").update({ quantity: existing.quantity + qty }).eq("id", existing.id);
    } else {
      await supabase.from("cart_items").insert({ user_id: user.id, book_id: bookId, quantity: qty });
    }
    await this.refresh();
  },
  async setQty(id: string, qty: number) {
    if (qty <= 0) return this.remove(id);
    await supabase.from("cart_items").update({ quantity: qty }).eq("id", id);
    await this.refresh();
  },
  async remove(id: string) {
    await supabase.from("cart_items").delete().eq("id", id);
    await this.refresh();
  },
  async clear() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("cart_items").delete().eq("user_id", user.id);
    await this.refresh();
  },
};

export function useCart() {
  return useSyncExternalStore(
    (cb) => cartStore.subscribe(cb),
    () => cartStore.get(),
    () => cartStore.get(),
  );
}
