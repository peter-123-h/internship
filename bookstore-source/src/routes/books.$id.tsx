import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { cartStore } from "@/lib/cart-store";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/books/$id")({
  component: BookDetail,
});

function BookDetail() {
  const { id } = Route.useParams();
  const router = useRouter();
  const { data: book, isLoading } = useQuery({
    queryKey: ["book", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("books").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) return <div className="mx-auto max-w-4xl p-8 text-muted-foreground">Loading…</div>;
  if (!book) return <div className="mx-auto max-w-4xl p-8">Not found.</div>;

  const add = async () => {
    try {
      await cartStore.add(book.id, 1);
      toast.success("Added to cart");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Sign in required");
      router.navigate({ to: "/auth" });
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link to="/" className="text-sm text-muted-foreground inline-flex items-center gap-1 mb-6 hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to catalog
      </Link>
      <div className="grid sm:grid-cols-[280px_1fr] gap-8">
        <div className="aspect-[3/4] rounded-lg overflow-hidden bg-muted border border-border">
          {book.cover_url && <img src={book.cover_url} alt={book.title} className="h-full w-full object-cover" />}
        </div>
        <div>
          <p className="text-sm uppercase tracking-wider text-muted-foreground">{book.category}</p>
          <h1 className="text-3xl font-bold mt-1">{book.title}</h1>
          <p className="text-muted-foreground mt-1">by {book.author}</p>
          <p className="text-2xl font-semibold mt-4">${(book.price_cents / 100).toFixed(2)}</p>
          <p className="mt-4 text-foreground/80 leading-relaxed">{book.description}</p>
          <div className="mt-6 flex gap-3">
            <Button onClick={add} disabled={book.stock === 0}>
              {book.stock === 0 ? "Sold out" : "Add to cart"}
            </Button>
            <span className="text-sm text-muted-foreground self-center">{book.stock} in stock</span>
          </div>
        </div>
      </div>
    </div>
  );
}
