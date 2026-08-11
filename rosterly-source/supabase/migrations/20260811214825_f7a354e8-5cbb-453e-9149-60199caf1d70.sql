DROP TABLE IF EXISTS public.order_items CASCADE;
DROP TABLE IF EXISTS public.orders CASCADE;
DROP TABLE IF EXISTS public.cart_items CASCADE;
DROP TABLE IF EXISTS public.books CASCADE;
DROP TYPE IF EXISTS public.order_status;

CREATE TYPE public.employment_status AS ENUM ('active', 'on_leave', 'terminated');

CREATE TABLE public.employees (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name text NOT NULL,
  email text NOT NULL UNIQUE,
  phone text,
  job_title text NOT NULL,
  department text NOT NULL,
  status public.employment_status NOT NULL DEFAULT 'active',
  hire_date date NOT NULL DEFAULT CURRENT_DATE,
  salary_cents integer NOT NULL DEFAULT 0,
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.employees TO authenticated;
GRANT ALL ON public.employees TO service_role;

ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "employees readable by signed in users" ON public.employees
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "employees admin insert" ON public.employees
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "employees admin update" ON public.employees
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "employees admin delete" ON public.employees
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER update_employees_updated_at BEFORE UPDATE ON public.employees
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.employees (full_name, email, phone, job_title, department, status, hire_date, salary_cents) VALUES
('Amara Osei','amara.osei@company.com','+1 415 555 0142','Engineering Manager','Engineering','active','2021-03-15',14500000),
('Diego Fernandez','diego.fernandez@company.com','+1 415 555 0188','Senior Backend Engineer','Engineering','active','2022-07-01',12800000),
('Priya Raman','priya.raman@company.com','+1 415 555 0119','Product Designer','Design','active','2023-01-09',9800000),
('Tom Halvorsen','tom.halvorsen@company.com','+1 415 555 0177','Account Executive','Sales','on_leave','2020-11-02',8700000),
('Lena Fischer','lena.fischer@company.com','+1 415 555 0165','People Operations Lead','Human Resources','active','2019-06-24',10400000),
('Марko Petrović','marko.petrovic@company.com','+1 415 555 0133','Financial Analyst','Finance','terminated','2018-02-12',7600000);