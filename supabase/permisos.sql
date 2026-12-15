-- Academia WP · Permisos de la API
-- Los proyectos nuevos de Supabase pueden no dar acceso automático a las tablas nuevas.
-- Esto le da acceso a los usuarios con sesión; las reglas de seguridad (RLS) siguen decidiendo qué puede hacer cada uno.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.tips, public.tip_likes, public.replies, public.matches, public.match_votes to authenticated;
grant select on public.admins to authenticated;
grant execute on function public.is_admin() to authenticated;
notify pgrst, 'reload schema';
