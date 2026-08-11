import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminPage,
});

function AdminPage() {
  const qc = useQueryClient();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [form, setForm] = useState({ title: "", author: "", description: "", cover_url: "", price: "", stock: "10", category: "" });

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return setIsAdmin(false);
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin");
      setIsAdmin(!!data && data.length > 0);
    })();
  }, []);

  const { data: books = [] } = useQuery({
    queryKey: ["admin-books"],
    queryFn: async () => {
      const { data, error } = await supabase.from("books").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: isAdmin === true,
  });

  if (isAdmin === null) return <div className="p-8 text-muted-foreground">…</div>;
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Admin only</h1>
        <p className="text-muted-foreground mt-2">You need admin access to manage the catalog. See the setup note below.</p>
        <pre className="text-xs bg-muted p-3 rounded mt-4 text-left overflow-auto">
{`-- Grant yourself admin (run in the backend SQL editor):
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin' FROM auth.users WHERE email = 'your@email.com';`}
        </pre>
      </div>
    );
  }

  const addBook = async (e: React.FormEvent) => {
    e.preventDefault();
    const price_cents = Math.round(parseFloat(form.price) * 100);
    const { error } = await supabase.from("books").insert({
      title: form.title, author: form.author, description: form.description || null,
      cover_url: form.cover_url || null, price_cents, stock: parseInt(form.stock || "0"), category: form.category || null,
    });
    if (error) return toast.error(error.message);
    toast.success("Book added");
    setForm({ title: "", author: "", description: "", cover_url: "", price: "", stock: "10", category: "" });
    qc.invalidateQueries({ queryKey: ["admin-books"] });
    qc.invalidateQueries({ queryKey: ["books"] });
  };

  const del = async (id: string) => {
    if (!confirm("Delete this book?")) return;
    const { error } = await supabase.from("books").delete().eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["admin-books"] });
    qc.invalidateQueries({ queryKey: ["books"] });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 grid lg:grid-cols-[380px_1fr] gap-8">
      <div className="rounded-lg border border-border bg-card p-4 h-fit">
        <h2 className="font-semibold mb-4">Add a book</h2>
        <form onSubmit={addBook} className="space-y-3">
          <div><Label>Title</Label><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div><Label>Author</Label><Input required value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} /></div>
          <div><Label>Category</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Price ($)</Label><Input required type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
            <div><Label>Stock</Label><Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></div>
          </div>
          <div><Label>Cover URL</Label><Input value={form.cover_url} onChange={(e) => setForm({ ...form, cover_url: e.target.value })} /></div>
          <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <Button type="submit" className="w-full">Add book</Button>
        </form>
      </div>

      <div>
        <h2 className="font-semibold mb-4">Catalog ({books.length})</h2>
        <ul className="space-y-2">
          {books.map((b) => (
            <li key={b.id} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
              <div className="h-14 w-10 rounded bg-muted overflow-hidden flex-shrink-0">
                {b.cover_url && <img src={b.cover_url} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{b.title}</p>
                <p className="text-xs text-muted-foreground">{b.author} · {b.stock} in stock</p>
              </div>
              <p className="text-sm font-semibold">${(b.price_cents / 100).toFixed(2)}</p>
              <Button size="icon" variant="ghost" onClick={() => del(b.id)}><Trash2 className="h-4 w-4" /></Button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
