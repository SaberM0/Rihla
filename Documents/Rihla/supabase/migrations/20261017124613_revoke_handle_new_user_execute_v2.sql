/*
# Fully revoke EXECUTE on handle_new_user from all roles

The previous attempt to REVOKE from anon + authenticated didn't remove access
because the function likely inherited EXECUTE via the PUBLIC role grant
(Postgres grants EXECUTE on functions to PUBLIC by default). We revoke from
PUBLIC explicitly, then from anon and authenticated again to be sure.
*/

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated;
