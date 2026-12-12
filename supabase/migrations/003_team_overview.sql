CREATE OR REPLACE VIEW public.team_overview
WITH (security_invoker = true) AS
SELECT
  p.id,
  p.full_name,
  p.role,
  COALESCE(i.open_issue_count, 0) AS open_issue_count,
  COALESCE(u.update_count, 0) AS update_count,
  u.last_update_at
FROM public.profiles p
LEFT JOIN (
  SELECT
    reporter_id,
    count(*)::int AS open_issue_count
  FROM public.issues
  WHERE status <> 'resolved'
  GROUP BY reporter_id
) i ON i.reporter_id = p.id
LEFT JOIN (
  SELECT
    user_id,
    count(*)::int AS update_count,
    max(created_at) AS last_update_at
  FROM public.progress_updates
  GROUP BY user_id
) u ON u.user_id = p.id
WHERE p.is_active = true;

REVOKE ALL ON public.team_overview FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.team_overview TO authenticated;
