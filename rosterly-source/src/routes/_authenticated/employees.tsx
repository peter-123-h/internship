import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  DEPARTMENTS, STATUSES, STATUS_LABEL, formatSalary, initials,
  type Employee, type EmploymentStatus,
} from "@/lib/employees";

export const Route = createFileRoute("/_authenticated/employees")({
  component: EmployeesPage,
  head: () => ({
    meta: [
      { title: "Employee directory — Rosterly" },
      { name: "description", content: "Search, add, update and remove employee records with role-based access." },
      { property: "og:title", content: "Employee directory — Rosterly" },
      { property: "og:description", content: "Manage every employee record from one workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

type FormState = {
  full_name: string; email: string; phone: string; job_title: string;
  department: string; status: EmploymentStatus; hire_date: string;
  salary: string; notes: string;
};

const EMPTY: FormState = {
  full_name: "", email: "", phone: "", job_title: "",
  department: DEPARTMENTS[0]!, status: "active",
  hire_date: new Date().toISOString().slice(0, 10),
  salary: "", notes: "",
};

const STATUS_VARIANT: Record<EmploymentStatus, "default" | "secondary" | "destructive"> = {
  active: "default", on_leave: "secondary", terminated: "destructive",
};

function EmployeesPage() {
  const { isAdmin } = useSession();
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("all");
  const [status, setStatus] = useState("all");
  const [editing, setEditing] = useState<Employee | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [deleting, setDeleting] = useState<Employee | null>(null);

  const { data: employees = [], isLoading } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("employees").select("*").order("full_name");
      if (error) throw error;
      return data;
    },
  });

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return employees.filter((e) => {
      if (dept !== "all" && e.department !== dept) return false;
      if (status !== "all" && e.status !== status) return false;
      if (!term) return true;
      return [e.full_name, e.email, e.job_title, e.department]
        .some((v) => v.toLowerCase().includes(term));
    });
  }, [employees, q, dept, status]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["employees"] });

  const save = useMutation({
    mutationFn: async (values: FormState) => {
      const payload = {
        full_name: values.full_name.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone.trim() || null,
        job_title: values.job_title.trim(),
        department: values.department,
        status: values.status,
        hire_date: values.hire_date,
        salary_cents: Math.round((Number(values.salary) || 0) * 100),
        notes: values.notes.trim() || null,
      };
      if (editing) {
        const { error } = await supabase.from("employees").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("employees").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(editing ? "Employee updated" : "Employee added");
      setOpen(false);
      setEditing(null);
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (employee: Employee) => {
      const { error } = await supabase.from("employees").delete().eq("id", employee.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Employee deleted"); setDeleting(null); invalidate(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const openCreate = () => { setEditing(null); setForm(EMPTY); setOpen(true); };
  const openEdit = (e: Employee) => {
    setEditing(e);
    setForm({
      full_name: e.full_name, email: e.email, phone: e.phone ?? "",
      job_title: e.job_title, department: e.department, status: e.status,
      hire_date: e.hire_date, salary: String(e.salary_cents / 100),
      notes: e.notes ?? "",
    });
    setOpen(true);
  };

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const activeCount = employees.filter((e) => e.status === "active").length;
  const deptCount = new Set(employees.map((e) => e.department)).size;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Employee directory</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {employees.length} records · {activeCount} active · {deptCount} departments
          </p>
        </div>
        {isAdmin ? (
          <Button onClick={openCreate}><Plus className="h-4 w-4 mr-1" /> Add employee</Button>
        ) : (
          <span className="text-sm text-muted-foreground">Read-only access</span>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-56">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search name, email, title…" value={q}
            onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select value={dept} onValueChange={setDept}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Department" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All departments</SelectItem>
            {DEPARTMENTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-6 rounded-lg border border-border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead className="hidden md:table-cell">Department</TableHead>
              <TableHead className="hidden lg:table-cell">Hired</TableHead>
              <TableHead className="hidden sm:table-cell">Salary</TableHead>
              <TableHead>Status</TableHead>
              {isAdmin && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">Loading…</TableCell></TableRow>
            )}
            {!isLoading && filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-14 text-center">
                  <Users className="mx-auto h-6 w-6 text-muted-foreground" />
                  <p className="mt-2 text-sm text-muted-foreground">No employees match your filters.</p>
                </TableCell>
              </TableRow>
            )}
            {filtered.map((e) => (
              <TableRow key={e.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <span className="h-9 w-9 shrink-0 rounded-full bg-secondary text-secondary-foreground grid place-items-center text-xs font-semibold">
                      {initials(e.full_name)}
                    </span>
                    <div className="min-w-0">
                      <div className="font-medium truncate">{e.full_name}</div>
                      <div className="text-xs text-muted-foreground truncate">{e.job_title} · {e.email}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell">{e.department}</TableCell>
                <TableCell className="hidden lg:table-cell">{e.hire_date}</TableCell>
                <TableCell className="hidden sm:table-cell">{formatSalary(e.salary_cents)}</TableCell>
                <TableCell><Badge variant={STATUS_VARIANT[e.status]}>{STATUS_LABEL[e.status]}</Badge></TableCell>
                {isAdmin && (
                  <TableCell className="text-right whitespace-nowrap">
                    <Button variant="ghost" size="icon" aria-label={`Edit ${e.full_name}`} onClick={() => openEdit(e)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label={`Delete ${e.full_name}`} onClick={() => setDeleting(e)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit employee" : "Add employee"}</DialogTitle>
            <DialogDescription>All fields except phone and notes are required.</DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(ev) => { ev.preventDefault(); save.mutate(form); }}
          >
            <div className="sm:col-span-2 grid gap-1.5">
              <Label htmlFor="full_name">Full name</Label>
              <Input id="full_name" required value={form.full_name} onChange={(e) => set("full_name", e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required value={form.email} onChange={(e) => set("email", e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="job_title">Job title</Label>
              <Input id="job_title" required value={form.job_title} onChange={(e) => set("job_title", e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="department">Department</Label>
              <Select value={form.department} onValueChange={(v) => set("department", v)}>
                <SelectTrigger id="department"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DEPARTMENTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="hire_date">Hire date</Label>
              <Input id="hire_date" type="date" required value={form.hire_date} onChange={(e) => set("hire_date", e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="salary">Annual salary (USD)</Label>
              <Input id="salary" type="number" min="0" step="100" value={form.salary} onChange={(e) => set("salary", e.target.value)} />
            </div>
            <div className="sm:col-span-2 grid gap-1.5">
              <Label htmlFor="status">Employment status</Label>
              <Select value={form.status} onValueChange={(v) => set("status", v as EmploymentStatus)}>
                <SelectTrigger id="status"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-2 grid gap-1.5">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" rows={3} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
            </div>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? "Saving…" : editing ? "Save changes" : "Add employee"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.full_name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the employee record. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleting && remove.mutate(deleting)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
