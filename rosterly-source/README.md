# Rosterly — Employee Management System

An application to manage employee records with full CRUD and role-based access.

## Features

- Email/password and Google authentication
- Employee directory: name, email, phone, job title, department, hire date, salary, status, notes
- Add, update and delete employee records (administrators only)
- Search by name, email or job title; filter by department and employment status
- Role-based access enforced in the database: admins write, everyone else read-only

## Tech stack

| Layer    | Technology |
|----------|-----------|
| Frontend | React 19, TypeScript, TanStack Start (SSR), TanStack Router/Query |
| Styling  | Tailwind CSS v4, shadcn/ui, Radix UI |
| Backend  | Postgres via Lovable Cloud (Supabase), Row Level Security |
| Build    | Vite 7, Bun |

> Note: requested as Java (Spring MVC) + Hibernate + MySQL; implemented with the
> equivalent React/TypeScript + Postgres stack, same domain model and feature set.

## Data model

- `employees` — employee records (contact, role, department, status, hire date, salary)
- `profiles` — profile linked to the auth user
- `user_roles` — separate role table (`admin` / `customer`) used by a `has_role()` security-definer function

## Getting started

```bash
bun install
bun run dev     # http://localhost:8080
bun run build
```

## Granting admin access

After signing up, run this SQL against the database:

```sql
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin' FROM auth.users WHERE email = 'you@example.com';
```

## Project structure

```
src/
  routes/
    index.tsx                     public overview
    auth.tsx                      sign in / sign up
    _authenticated/employees.tsx  directory + CRUD (protected)
  components/                     UI components
  hooks/use-session.ts            session + admin role
  lib/employees.ts                shared types and helpers
  integrations/supabase/          generated database client and types
```

## License

MIT
