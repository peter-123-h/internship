import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cartStore } from "@/lib/cart-store";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  const [q, setQ] = useState("");
  const { data: books = [], isLoading } = useQuery({
    queryKey: ["books", q],
    queryFn: async () => {
      let query = supabase.from("books").select("*").order("created_at", { ascending: false });
      if (q.trim()) {
        const term = `%${q.trim()}%`;
        query = query.or(`title.ilike.${term},author.ilike.${term},category.ilike.${term}`);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const addToCart = async (id: string) => {
    try {
      await cartStore.add(id, 1);
      toast.success("Added to cart");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };

  return (
    <div>
      <section className="border-b border-border bg-secondary/40">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground max-w-2xl">
            Find your next favorite book.
          </h1>
          <p className="mt-3 text-muted-foreground max-w-xl">
            Fiction, non-fiction, sci-fi, memoirs and more — hand-picked and shipped fast.
          </p>
          <div className="mt-6 relative max-w-lg">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by title, author, or category…"
              className="pl-9 h-11 bg-background"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="text-xl font-semibold mb-6">{q ? `Results for "${q}"` : "Featured"}</h2>
        {isLoading ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : books.length === 0 ? (
          <p className="text-muted-foreground">No books found.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
            {books.map((b) => (
              <div key={b.id} className="group rounded-lg border border-border bg-card overflow-hidden flex flex-col">
                <Link to="/books/$id" params={{ id: b.id }} className="aspect-[3/4] bg-muted overflow-hidden">
                  {b.cover_url && (
                    <img src={b.cover_url} alt={b.title} className="h-full w-full object-cover group-hover:scale-105 transition" />
                  )}
                </Link>
                <div className="p-3 flex flex-col gap-1 flex-1">
                  <Link to="/books/$id" params={{ id: b.id }} className="font-medium leading-snug hover:text-primary line-clamp-2">
                    {b.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">{b.author}</p>
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <span className="font-semibold">${(b.price_cents / 100).toFixed(2)}</span>
                    <Button size="sm" variant="secondary" onClick={() => addToCart(b.id)} disabled={b.stock === 0}>
                      {b.stock === 0 ? "Sold out" : "Add"}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
