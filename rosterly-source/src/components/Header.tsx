import { Link, useRouter } from "@tanstack/react-router";
import { Users, LogOut, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";

export function Header() {
  const router = useRouter();
  const { userId, email, isAdmin } = useSession();

  const signOut = async () => {
    await supabase.auth.signOut();
    router.navigate({ to: "/", replace: true });
  };

  return (
    <header className="border-b border-border bg-background/80 backdrop-blur sticky top-0 z-40">
      <div className="mx-auto max-w-6xl px-4 h-16 flex items-center gap-6">
        <Link to="/" className="flex items-center gap-2 font-semibold text-lg">
          <Users className="h-5 w-5 text-primary" />
          <span>Rosterly</span>
        </Link>
        <nav className="hidden sm:flex gap-4 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-foreground">Overview</Link>
          {userId && <Link to="/employees" className="hover:text-foreground">Employees</Link>}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {isAdmin && (
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs text-secondary-foreground">
              <ShieldCheck className="h-3.5 w-3.5" /> Admin
            </span>
          )}
          {userId ? (
            <>
              <span className="hidden md:inline text-sm text-muted-foreground">{email}</span>
              <Button variant="ghost" size="sm" onClick={signOut}>
                <LogOut className="h-4 w-4 mr-1" /> Sign out
              </Button>
            </>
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
