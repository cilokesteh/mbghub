-- Students Table
CREATE TABLE IF NOT EXISTS public.students (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  nisn TEXT UNIQUE,
  name TEXT NOT NULL,
  class TEXT,
  gender TEXT,
  food_allergies TEXT,
  information TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Student Health Checks Table
CREATE TABLE IF NOT EXISTS public.student_health_checks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
  check_date TIMESTAMPTZ NOT NULL,
  height_cm NUMERIC,
  weight_kg NUMERIC,
  snellen_chart_m TEXT,
  blood_pressure TEXT,
  smoking BOOLEAN,
  blood_sugar NUMERIC,
  tuberculosis BOOLEAN,
  hepatitis BOOLEAN,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Row Level Security (RLS)
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_health_checks ENABLE ROW LEVEL SECURITY;

-- Students Policies
CREATE POLICY "Admins and Schools have full access to students" ON public.students
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'school')
    )
  );

CREATE POLICY "Supervisors have read-only access to students" ON public.students
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
      AND role IN ('central_supervisor', 'regional_supervisor')
    )
  );

-- Policies for student_health_checks
CREATE POLICY "Admins and Schools have full access to student_health_checks" ON public.student_health_checks
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'school')
    )
  );

CREATE POLICY "Supervisors have read-only access to student_health_checks" ON public.student_health_checks
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
      AND role IN ('central_supervisor', 'regional_supervisor')
    )
  );

-- Add updated_at triggers
CREATE OR REPLACE FUNCTION custom_update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_students_updated_at ON public.students;
CREATE TRIGGER update_students_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW
  EXECUTE FUNCTION custom_update_updated_at();

DROP TRIGGER IF EXISTS update_student_health_checks_updated_at ON public.student_health_checks;
CREATE TRIGGER update_student_health_checks_updated_at
  BEFORE UPDATE ON public.student_health_checks
  FOR EACH ROW
  EXECUTE FUNCTION custom_update_updated_at();
