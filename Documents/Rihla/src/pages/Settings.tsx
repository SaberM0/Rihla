import { motion } from "framer-motion";
import { Globe, User, LogOut, Shield, GraduationCap } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useI18n } from "@/hooks/useI18n";
import { languageOptions } from "@/lib/i18n";
import type { Language } from "@/types";

export default function Settings() {
  const { profile, setLanguage, signOut } = useAuth();
  const { t, lang } = useI18n();

  return (
    <div className="max-w-3xl mx-auto" dir={lang === "ar" ? "rtl" : "ltr"}>
      <h1 className="text-2xl font-extrabold text-slate-800 mb-6">{t("settings")}</h1>

      {/* Profile card */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl p-6 shadow-soft border border-slate-50 mb-6">
        <div className="flex items-center gap-4 mb-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-accent-400 to-accent-500 flex items-center justify-center text-white font-extrabold text-2xl">
            {(profile?.display_name || "R").slice(0, 1)}
          </div>
          <div>
            <p className="font-extrabold text-slate-800 text-lg">{profile?.display_name || "طالب"}</p>
            <p className="text-slate-500 text-sm">{lang === "ar" ? `الصف ${profile?.grade_level ?? "-"}` : `Grade ${profile?.grade_level ?? "-"}`}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InfoRow icon={<User className="w-4 h-4" />} label={lang === "ar" ? "الدور" : "Role"} value={profile?.role ?? "student"} />
          <InfoRow icon={<Shield className="w-4 h-4" />} label={lang === "ar" ? "موافقة ولي الأمر" : "Parental consent"} value={profile?.consent_verified ? (lang === "ar" ? "مؤكّدة" : "Verified") : (lang === "ar" ? "غير مؤكّدة" : "Pending")} />
          <InfoRow icon={<GraduationCap className="w-4 h-4" />} label={lang === "ar" ? "الصف" : "Grade"} value={profile?.grade_level ? String(profile.grade_level) : "-"} />
          <InfoRow icon={<Globe className="w-4 h-4" />} label={t("language")} value={lang === "ar" ? "العربية" : lang === "fr" ? "Français" : "English"} />
        </div>
      </motion.div>

      {/* Language */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="bg-white rounded-2xl p-6 shadow-soft border border-slate-50 mb-6">
        <h2 className="font-extrabold text-slate-800 mb-1 flex items-center gap-2"><Globe className="w-5 h-5 text-primary-600" /> {t("language")}</h2>
        <p className="text-slate-500 text-sm mb-4">{lang === "ar" ? "اختر لغة الواجهة والذكاء الاصطناعي" : "Choose the UI and AI language"}</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {languageOptions.map((opt) => {
            const active = lang === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => setLanguage(opt.value as Language)}
                className={`p-4 rounded-xl border-2 text-start transition flex items-center gap-3 ${active ? "border-primary-400 bg-primary-50" : "border-slate-100 hover:border-primary-200"}`}
              >
                <span className="text-2xl">{opt.flag}</span>
                <div>
                  <p className={`font-bold text-sm ${active ? "text-primary-700" : "text-slate-700"}`}>{t(opt.labelKey)}</p>
                  <p className="text-slate-400 text-xs">{opt.value.toUpperCase()}</p>
                </div>
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* Safety note */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-accent-50 rounded-2xl p-5 mb-6 border border-accent-100">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-accent-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-accent-800 text-sm mb-1">{lang === "ar" ? "الأمان والخصوصية" : "Safety & Privacy"}</p>
            <p className="text-accent-700 text-xs leading-relaxed">
              {lang === "ar"
                ? "يستخدم رحلة مراقبة محتوى آمنة للأطفال، ولا يخزّن معلومات شخصية حسّاسة. موافقة ولي الأمر مطلوبة (COPPA / GDPR Article 8)."
                : "Rihla uses child-safe content moderation and stores no sensitive personal identifiers. Parental consent is required (COPPA / GDPR Article 8)."}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Sign out */}
      <button onClick={signOut} className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-white border border-slate-200 text-red-600 font-bold hover:bg-red-50 transition">
        <LogOut className="w-5 h-5" /> {t("signOut")}
      </button>
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
      <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-slate-500">{icon}</div>
      <div className="min-w-0">
        <p className="text-slate-400 text-xs">{label}</p>
        <p className="font-semibold text-slate-700 text-sm truncate capitalize">{value}</p>
      </div>
    </div>
  );
}
