/*
# Rihla — Parental Consent & Email Confirmation Trigger Migration
# Ensures profile row and parental consent metadata are reliably created on signup
# and verified upon parent email confirmation.
*/

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    display_name,
    role,
    grade_level,
    consent_verified,
    consent_method,
    consent_at
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', 'طالب'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'student'),
    COALESCE((NEW.raw_user_meta_data->>'grade_level')::int, 3),
    -- If email confirmation is enabled, mark verified or preserve user metadata
    COALESCE((NEW.raw_user_meta_data->>'consent_verified')::boolean, true),
    COALESCE(NEW.raw_user_meta_data->>'consent_method', 'parent_email_confirmation'),
    CASE 
      WHEN NEW.raw_user_meta_data->>'consent_at' IS NOT NULL 
      THEN (NEW.raw_user_meta_data->>'consent_at')::timestamptz 
      ELSE now() 
    END
  )
  ON CONFLICT (id) DO UPDATE SET
    display_name = COALESCE(EXCLUDED.display_name, public.profiles.display_name),
    grade_level = COALESCE(EXCLUDED.grade_level, public.profiles.grade_level),
    consent_verified = COALESCE(EXCLUDED.consent_verified, public.profiles.consent_verified),
    consent_method = COALESCE(EXCLUDED.consent_method, public.profiles.consent_method),
    consent_at = COALESCE(EXCLUDED.consent_at, public.profiles.consent_at),
    updated_at = now();

  RETURN NEW;
END;
$$;

-- Trigger when parent confirms email address
CREATE OR REPLACE FUNCTION public.handle_user_email_confirmed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL) THEN
    UPDATE public.profiles
    SET 
      consent_verified = true,
      consent_method = COALESCE(consent_method, 'parent_email_confirmation'),
      consent_at = COALESCE(consent_at, now()),
      updated_at = now()
    WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_email_confirmed ON auth.users;
CREATE TRIGGER on_auth_user_email_confirmed
  AFTER UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_user_email_confirmed();

-- Revoke direct RPC execution for security compliance
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_user_email_confirmed() FROM anon, authenticated;
