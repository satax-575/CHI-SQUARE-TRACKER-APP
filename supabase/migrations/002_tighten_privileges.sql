REVOKE ALL ON TABLE public.profiles, public.progress_updates, public.issues, public.issue_comments FROM authenticated;

GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.progress_updates TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.issues TO authenticated;
GRANT SELECT, INSERT ON TABLE public.issue_comments TO authenticated;
