-- Remove the legacy rule for databases that already applied the original migration.
-- The existing per-user notifications policy remains in effect.
DROP POLICY IF EXISTS "notifications_admin_read" ON public.notifications;
