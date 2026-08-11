import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { cartStore, useCart } from "@/lib/cart-store";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Trash2, Minus, Plus } from "lucide-react";

export const Route = createFileRoute("/_authenticated/cart")({
  component: CartPage,
});

function CartPage() {
  const cart = useCart();
  const router = useRouter();
  const [checkingOut, setCheckingOut] = useState(false);

  useEffect(() => { cartStore.refresh(); }, []);

  const total = cart.reduce((s, c) => s + c.quantity * c.books.price_cents, 0);

  const checkout = async () => {
    if (cart.length === 0) return;
    setCheckingOut(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not signed in");
      const { data: order, error } = await supabase.from("orders").insert({
        user_id: user.id, total_cents: total, status: "paid",
      }).select().single();
      if (error) throw error;
      const items = cart.map((c) => ({
        order_id: order.id, book_id: c.book_id, title: c.books.title,
        price_cents: c.books.price_cents, quantity: c.quantity,
      }));
      const { error: iErr } = await supabase.from("order_items").insert(items);
      if (iErr) throw iErr;
      await cartStore.clear();
      toast.success("Order placed!");
      router.navigate({ to: "/orders" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Checkout failed");
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-bold mb-6">Your cart</h1>
      {cart.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground mb-4">Your cart is empty.</p>
          <Link to="/"><Button>Browse books</Button></Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[1fr_300px] gap-6">
          <ul className="space-y-3">
            {cart.map((c) => (
              <li key={c.id} className="flex gap-4 rounded-lg border border-border bg-card p-3">
                <div className="h-24 w-16 rounded bg-muted overflow-hidden flex-shrink-0">
                  {c.books.cover_url && <img src={c.books.cover_url} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="flex-1">
                  <p className="font-medium">{c.books.title}</p>
                  <p className="text-sm text-muted-foreground">{c.books.author}</p>
                  <p className="text-sm font-semibold mt-1">${(c.books.price_cents / 100).toFixed(2)}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => cartStore.setQty(c.id, c.quantity - 1)}><Minus className="h-3 w-3" /></Button>
                    <span className="w-6 text-center text-sm">{c.quantity}</span>
                    <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => cartStore.setQty(c.id, c.quantity + 1)}><Plus className="h-3 w-3" /></Button>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => cartStore.remove(c.id)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </li>
            ))}
          </ul>
          <div className="rounded-lg border border-border bg-card p-4 h-fit">
            <div className="flex justify-between text-sm"><span>Subtotal</span><span>${(total / 100).toFixed(2)}</span></div>
            <div className="flex justify-between text-sm text-muted-foreground mt-1"><span>Shipping</span><span>Free</span></div>
            <div className="border-t border-border my-3" />
            <div className="flex justify-between font-semibold"><span>Total</span><span>${(total / 100).toFixed(2)}</span></div>
            <Button className="w-full mt-4" onClick={checkout} disabled={checkingOut}>
              {checkingOut ? "…" : "Checkout"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
