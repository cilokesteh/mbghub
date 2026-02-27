-- Migration: Payroll and Attendance
-- Creates employee_profiles and attendances tables, sets up Row Level Security

-- 1. Create employee_profiles table
CREATE TABLE IF NOT EXISTS public.employee_profiles (
  profile_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  daily_salary NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.employee_profiles ENABLE ROW LEVEL SECURITY;

-- Employee profiles policies
CREATE POLICY "Users can view their own salary profile"
  ON public.employee_profiles
  FOR SELECT
  USING (auth.uid() = profile_id);

CREATE POLICY "Branch owners/managers can view their employees salaries"
  ON public.employee_profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.branch_users bu
      WHERE bu.user_id = auth.uid()
      AND bu.role IN ('owner', 'manager')
    )
  );
  
CREATE POLICY "Branch owners/managers can manage salaries"
  ON public.employee_profiles
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.branch_users bu
      WHERE bu.user_id = auth.uid()
      AND bu.role IN ('owner', 'manager')
    )
  );

-- 2. Create attendances table
CREATE TABLE IF NOT EXISTS public.attendances (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  check_in_time TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  check_in_location GEOGRAPHY(POINT, 4326),
  check_in_photo TEXT,
  check_out_time TIMESTAMPTZ,
  check_out_location GEOGRAPHY(POINT, 4326),
  check_out_photo TEXT,
  work_hours NUMERIC,
  status TEXT NOT NULL DEFAULT 'present',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.attendances ENABLE ROW LEVEL SECURITY;

-- Attendances policies
CREATE POLICY "Users can view their own attendances"
  ON public.attendances
  FOR SELECT
  USING (auth.uid() = profile_id);

CREATE POLICY "Users can insert their own attendances"
  ON public.attendances
  FOR INSERT
  WITH CHECK (auth.uid() = profile_id);

CREATE POLICY "Users can update their own attendances"
  ON public.attendances
  FOR UPDATE
  USING (auth.uid() = profile_id);

CREATE POLICY "Branch owners/managers can view their branch attendances"
  ON public.attendances
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.branch_users bu
      WHERE bu.user_id = auth.uid()
      AND bu.branch_id = attendances.branch_id
    )
  );

CREATE POLICY "Branch owners/managers can manage branch attendances"
  ON public.attendances
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.branch_users bu
      WHERE bu.user_id = auth.uid()
      AND bu.role IN ('owner', 'manager')
      AND bu.branch_id = attendances.branch_id
    )
  );

-- Function to automatically update 'updated_at' columns
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
DROP TRIGGER IF EXISTS set_employee_profiles_updated_at ON public.employee_profiles;
CREATE TRIGGER set_employee_profiles_updated_at
  BEFORE UPDATE ON public.employee_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_attendances_updated_at ON public.attendances;
CREATE TRIGGER set_attendances_updated_at
  BEFORE UPDATE ON public.attendances
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();
