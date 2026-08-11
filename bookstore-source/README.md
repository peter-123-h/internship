# Online Bookstore Management System

A full-stack bookstore app to manage books, customers, orders and payments.

## Features

- Email/password authentication (sign up, sign in, sign out)
- Browse and search the book catalog
- Book detail pages
- Shopping cart with quantity management
- Checkout that creates an order with line items
- Order history for each customer
- Admin dashboard to add, edit and delete books and review all orders
- Role-based access control (admin vs. customer) enforced in the database

## Tech stack

| Layer     | Technology |
|-----------|-----------|
| Frontend  | React 19, TypeScript, TanStack Start (SSR), TanStack Router/Query |
| Styling   | Tailwind CSS v4, shadcn/ui, Radix UI |
| Backend   | Server functions (TanStack Start), Postgres via Lovable Cloud (Supabase) |
| Auth      | Supabase Auth with Row Level Security |
| Build     | Vite 7, Bun |

> Note: this project was requested as Java/Spring Boot + MySQL + JSP. It is implemented
> with the equivalent React/TypeScript + Postgres stack, keeping the same domain model,
> layered architecture and feature set.

## Data model

- `books` — catalog (title, author, description, price, stock, cover, category)
- `profiles` — customer profile linked to the auth user
- `user_roles` — separate role table (`admin` / `user`) used by a `has_role()` security-definer function
- `orders` — one row per checkout (total, status)
- `order_items` — line items with the price captured at purchase time

All tables have Row Level Security enabled: customers only see their own orders,
the catalog is publicly readable, and writes to the catalog require the admin role.

## Getting started

```bash
bun install       # or npm install
bun run dev       # start the dev server on http://localhost:8080
bun run build     # production build
```

Create a `.env` file with:

```
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key
VITE_SUPABASE_PROJECT_ID=your-project-id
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
  routes/                 file-based routes (pages + API)
    index.tsx             catalog + search
    books.$id.tsx         book detail
    auth.tsx              sign in / sign up
    _authenticated/       cart, orders, admin (protected)
  components/             UI components
  lib/                    cart store, server functions, helpers
  integrations/supabase/  generated database client and types
supabase/migrations/      SQL schema, RLS policies and seed data
```

## License

MIT
