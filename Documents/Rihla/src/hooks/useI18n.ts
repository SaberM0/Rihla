import { useAuth } from "@/context/AuthContext";
import { isRTL, t as translate } from "@/lib/i18n";
import type { Language } from "@/types";

export function useI18n() {
  const { language } = useAuth();
  return {
    lang: language as Language,
    t: (key: string) => translate(language as Language, key),
    rtl: isRTL(language as Language),
  };
}
