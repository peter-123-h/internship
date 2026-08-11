import { createFileRoute, Link } from "@tanstack/react-router";
import { Users, ShieldCheck, PencilLine, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-session";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "Rosterly — Employee Management System" },
      { name: "description", content: "Manage employee records, departments and employment status with secure role-based access." },
      { property: "og:title", content: "Rosterly — Employee Management System" },
      { property: "og:description", content: "Add, update, delete and search employee records with admin-only controls." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const FEATURES = [
  { icon: Users, title: "Full employee directory", body: "Every record in one place: contact details, job title, department, hire date and salary." },
  { icon: PencilLine, title: "Complete CRUD", body: "Create, update and delete employee records from a single, fast admin workspace." },
  { icon: Search, title: "Search and filters", body: "Find people instantly by name, email, job title, department or employment status." },
  { icon: ShieldCheck, title: "Role-based access", body: "Only administrators can change records; everyone else gets read-only access, enforced in the database." },
];

function Index() {
  const { userId } = useSession();

  return (
    <div>
      <section className="mx-auto max-w-6xl px-4 pt-16 pb-12">
        <p className="text-sm font-medium uppercase tracking-widest text-primary">Employee Management System</p>
        <h1 className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight max-w-2xl">
          Your whole team, on one clean roster.
        </h1>
        <p className="mt-4 max-w-xl text-muted-foreground">
          Rosterly keeps employee records accurate and auditable — with administrator-only editing and
          secure access rules applied at the database level.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to={userId ? "/employees" : "/auth"}>
            <Button size="lg">{userId ? "Open the directory" : "Sign in to continue"}</Button>
          </Link>
          {!userId && (
            <Link to="/auth">
              <Button size="lg" variant="outline">Create an account</Button>
            </Link>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 grid gap-4 sm:grid-cols-2">
        {FEATURES.map((f) => (
          <div key={f.title} className="rounded-lg border border-border bg-card p-6">
            <f.icon className="h-5 w-5 text-primary" />
            <h2 className="mt-3 font-semibold">{f.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
