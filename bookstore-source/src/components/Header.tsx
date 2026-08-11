import { Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BookOpen, ShoppingCart, LogOut, LayoutDashboard, Package } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cartStore, useCart } from "@/lib/cart-store";
import { Button } from "@/components/ui/button";

export function Header() {
  const [userId, setUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const router = useRouter();
  const cart = useCart();
  const cartCount = cart.reduce((s, c) => s + c.quantity, 0);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!mounted) return;
      setUserId(user?.id ?? null);
      if (user) {
        const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
        setIsAdmin(!!roles?.some((r) => r.role === "admin"));
        cartStore.refresh();
      } else {
        setIsAdmin(false);
      }
    };
    load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => load());
    return () => { mounted = false; sub.subscription.unsubscribe(); };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    router.navigate({ to: "/" });
  };

  return (
    <header className="border-b border-border bg-background/80 backdrop-blur sticky top-0 z-40">
      <div className="mx-auto max-w-6xl px-4 h-16 flex items-center gap-6">
        <Link to="/" className="flex items-center gap-2 font-semibold text-lg">
          <BookOpen className="h-5 w-5 text-primary" />
          <span>Paperback</span>
        </Link>
        <nav className="hidden sm:flex gap-4 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-foreground">Browse</Link>
          {userId && <Link to="/orders" className="hover:text-foreground">Orders</Link>}
          {isAdmin && <Link to="/admin" className="hover:text-foreground">Admin</Link>}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link to="/cart" className="relative inline-flex items-center justify-center rounded-md h-9 w-9 hover:bg-secondary">
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 h-5 min-w-5 px-1 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>
          {userId ? (
            <Button variant="ghost" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4 mr-1" /> Sign out
            </Button>
          ) : (
            <Link to="/auth">
              <Button size="sm">Sign in</Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
