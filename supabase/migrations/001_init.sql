CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL,
  avatar_url text,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.progress_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  project_name text NOT NULL CHECK (char_length(btrim(project_name)) BETWEEN 1 AND 100),
  completed_text text CHECK (completed_text IS NULL OR char_length(completed_text) <= 2000),
  working_on text NOT NULL CHECK (char_length(btrim(working_on)) BETWEEN 1 AND 2000),
  blocker_text text CHECK (blocker_text IS NULL OR char_length(blocker_text) <= 2000),
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'blocked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 100),
  description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 1 AND 2000),
  category text NOT NULL CHECK (category IN ('technical', 'resource', 'dependency', 'access', 'other')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE TABLE public.issue_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES public.issues(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_progress_updates_created_at
  ON public.progress_updates (created_at DESC);

CREATE INDEX idx_progress_updates_user_created_at
  ON public.progress_updates (user_id, created_at DESC);

CREATE INDEX idx_issues_status_created_at
  ON public.issues (status, created_at DESC);

CREATE INDEX idx_issues_reporter_created_at
  ON public.issues (reporter_id, created_at DESC);

CREATE INDEX idx_issue_comments_issue_created_at
  ON public.issue_comments (issue_id, created_at);

CREATE OR REPLACE FUNCTION public.is_active_member()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_active = true
      AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, is_active)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(
      NULLIF(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''),
      NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
      'Member'
    ),
    'member',
    true
  );
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.guard_profile_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND (
    NEW.role IS DISTINCT FROM OLD.role
    OR NEW.is_active IS DISTINCT FROM OLD.is_active
    OR NEW.id IS DISTINCT FROM OLD.id
    OR NEW.email IS DISTINCT FROM OLD.email
  ) THEN
    RAISE EXCEPTION 'Cannot modify protected profile columns';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.guard_update_owner()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Cannot modify progress update owner';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.guard_issue_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND (
    NEW.reporter_id IS DISTINCT FROM OLD.reporter_id
    OR NEW.created_at IS DISTINCT FROM OLD.created_at
  ) THEN
    RAISE EXCEPTION 'Cannot modify protected issue columns';
  END IF;

  IF NEW.status = 'resolved' AND OLD.status IS DISTINCT FROM 'resolved' THEN
    NEW.resolved_at = now();
  ELSIF NEW.status IS DISTINCT FROM 'resolved' THEN
    NEW.resolved_at = NULL;
  ELSE
    NEW.resolved_at = OLD.resolved_at;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_issue_status(p_issue_id uuid, p_status text)
RETURNS public.issues
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_issue public.issues;
BEGIN
  IF NOT public.is_active_member() THEN
    RAISE EXCEPTION 'Active team membership required';
  END IF;

  IF p_status IS NULL OR p_status NOT IN ('open', 'in_progress', 'resolved') THEN
    RAISE EXCEPTION 'Invalid issue status: %', p_status;
  END IF;

  UPDATE public.issues
  SET status = p_status
  WHERE id = p_issue_id
  RETURNING * INTO v_issue;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Issue not found';
  END IF;

  RETURN v_issue;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TRIGGER trg_profiles_guard_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_columns();

CREATE TRIGGER trg_profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_progress_updates_guard_owner
  BEFORE UPDATE ON public.progress_updates
  FOR EACH ROW EXECUTE FUNCTION public.guard_update_owner();

CREATE TRIGGER trg_progress_updates_set_updated_at
  BEFORE UPDATE ON public.progress_updates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_issues_guard_columns
  BEFORE UPDATE ON public.issues
  FOR EACH ROW EXECUTE FUNCTION public.guard_issue_columns();

CREATE TRIGGER trg_issues_set_updated_at
  BEFORE UPDATE ON public.issues
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progress_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_comments ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.profiles, public.progress_updates, public.issues, public.issue_comments FROM PUBLIC, anon;

GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.progress_updates TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.issues TO authenticated;
GRANT SELECT, INSERT ON TABLE public.issue_comments TO authenticated;

REVOKE EXECUTE ON FUNCTION public.is_active_member() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active_member() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.set_issue_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_issue_status(uuid, text) TO authenticated;

CREATE POLICY profiles_select_policy
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR (public.is_active_member() AND is_active = true)
  );

CREATE POLICY profiles_update_own_policy
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid() AND public.is_active_member())
  WITH CHECK (id = auth.uid() AND public.is_active_member());

CREATE POLICY progress_updates_select_policy
  ON public.progress_updates
  FOR SELECT
  TO authenticated
  USING (public.is_active_member());

CREATE POLICY progress_updates_insert_policy
  ON public.progress_updates
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_member() AND user_id = auth.uid());

CREATE POLICY progress_updates_update_policy
  ON public.progress_updates
  FOR UPDATE
  TO authenticated
  USING (public.is_active_member() AND (user_id = auth.uid() OR public.is_admin()))
  WITH CHECK (public.is_active_member() AND (user_id = auth.uid() OR public.is_admin()));

CREATE POLICY progress_updates_delete_policy
  ON public.progress_updates
  FOR DELETE
  TO authenticated
  USING (public.is_active_member() AND (user_id = auth.uid() OR public.is_admin()));

CREATE POLICY issues_select_policy
  ON public.issues
  FOR SELECT
  TO authenticated
  USING (public.is_active_member());

CREATE POLICY issues_insert_policy
  ON public.issues
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_member() AND reporter_id = auth.uid());

CREATE POLICY issues_update_policy
  ON public.issues
  FOR UPDATE
  TO authenticated
  USING (public.is_active_member() AND (reporter_id = auth.uid() OR public.is_admin()))
  WITH CHECK (public.is_active_member() AND (reporter_id = auth.uid() OR public.is_admin()));

CREATE POLICY issue_comments_select_policy
  ON public.issue_comments
  FOR SELECT
  TO authenticated
  USING (public.is_active_member());

CREATE POLICY issue_comments_insert_policy
  ON public.issue_comments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_member()
    AND user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.issues WHERE id = issue_id)
  );
