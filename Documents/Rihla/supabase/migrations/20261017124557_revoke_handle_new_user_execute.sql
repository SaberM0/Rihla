/*
# Revoke direct EXECUTE on handle_new_user trigger function

The handle_new_user() function is a SECURITY DEFINER trigger that auto-creates
a profile row when a new auth user signs up. It is only meant to be called by
the trigger on auth.users, NOT via the REST API (/rest/v1/rpc/handle_new_user).

The initial migration granted EXECUTE to anon + authenticated, which the
security advisor flagged. We revoke those grants — the trigger still works
because triggers run with the function's privileges regardless of role grants.
*/

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated;
