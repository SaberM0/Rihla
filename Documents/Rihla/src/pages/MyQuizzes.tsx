import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { BookOpen, Trophy, Sparkles, ArrowRight, TrendingUp } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useI18n } from "@/hooks/useI18n";
import { supabase } from "@/lib/supabase";
import type { Quiz } from "@/types";

export default function MyQuizzes() {
  const { profile } = useAuth();
  const { t, lang } = useI18n();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    supabase
      .from("quizzes")
      .select("*")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => { setQuizzes((data ?? []) as Quiz[]); setLoading(false); });
  }, [profile]);

  const avgAbility = quizzes.length ? quizzes.reduce((s, q) => s + Number(q.ability_estimate), 0) / quizzes.length : 0;

  return (
    <div className="max-w-5xl mx-auto" dir={lang === "ar" ? "rtl" : "ltr"}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800 flex items-center gap-2"><BookOpen className="w-6 h-6 text-primary-600" /> {t("myQuizzes")}</h1>
          <p className="text-slate-500 text-sm mt-1">{lang === "ar" ? "تتبع تقدمك ومستواك" : "Track your progress and level"}</p>
        </div>
        <Link to="/quizzes/diagnostic" className="inline-flex items-center gap-2 bg-primary-600 text-white font-bold px-4 py-2.5 rounded-xl hover:bg-primary-700 transition shadow-soft text-sm">
          <Sparkles className="w-4 h-4" /> {t("startDiagnostic")}
        </Link>
      </div>

      {quizzes.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <StatCard icon={<Trophy className="w-5 h-5" />} label={lang === "ar" ? "اختبارات منجزة" : "Quizzes taken"} value={String(quizzes.length)} color="primary" />
          <StatCard icon={<TrendingUp className="w-5 h-5" />} label={lang === "ar" ? "متوسط المستوى" : "Avg. ability"} value={avgAbility.toFixed(2)} color="accent" />
          <StatCard icon={<Sparkles className="w-5 h-5" />} label={lang === "ar" ? "أعلى نتيجة" : "Best score"} value={`${Math.max(...quizzes.map((q) => q.score))}/${Math.max(...quizzes.map((q) => q.total))}`} color="primary" />
        </div>
      )}

      {loading ? (
        <div className="text-center py-20 text-slate-400">{t("loading")}</div>
      ) : quizzes.length === 0 ? (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-3xl p-10 text-center shadow-soft border border-slate-50">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-accent-50 flex items-center justify-center mb-4">
            <BookOpen className="w-8 h-8 text-accent-500" />
          </div>
          <h3 className="font-extrabold text-slate-800 text-lg mb-2">{lang === "ar" ? "لا توجد اختبارات بعد" : "No quizzes yet"}</h3>
          <p className="text-slate-500 text-sm mb-6">{lang === "ar" ? "ابدأ الاختبار التشخيصي لاكتشاف مستواك!" : "Take the diagnostic to discover your level!"}</p>
          <Link to="/quizzes/diagnostic" className="inline-flex items-center gap-2 bg-primary-600 text-white font-bold px-6 py-3 rounded-xl hover:bg-primary-700 transition shadow-soft">
            <Sparkles className="w-5 h-5" /> {t("startDiagnostic")} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {quizzes.map((q, i) => (
            <motion.div key={q.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white rounded-2xl p-5 shadow-soft border border-slate-50">
              <div className="flex items-center justify-between mb-3">
                <span className="px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-bold">{q.subject === "math" ? (lang === "ar" ? "رياضيات" : "Math") : q.subject}</span>
                <span className="text-slate-400 text-xs">{new Date(q.created_at).toLocaleDateString()}</span>
              </div>
              <div className="flex items-baseline gap-2 mb-3">
                <span className="text-3xl font-extrabold text-primary-600">{q.score}</span>
                <span className="text-slate-400 font-semibold">/ {q.total}</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden mb-3">
                <div className="h-full bg-gradient-to-r from-primary-400 to-primary-600 rounded-full" style={{ width: `${q.total ? (q.score / q.total) * 100 : 0}%` }} />
              </div>
              <p className="text-slate-500 text-xs">{lang === "ar" ? "تقدير المستوى" : "Ability estimate"}: <span className="font-bold text-slate-700">{Number(q.ability_estimate).toFixed(2)}</span></p>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: "primary" | "accent" }) {
  const colors = { primary: "bg-primary-50 text-primary-600", accent: "bg-accent-50 text-accent-600" };
  return (
    <div className="bg-white rounded-2xl p-5 shadow-soft border border-slate-50 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colors[color]}`}>{icon}</div>
      <div>
        <p className="text-2xl font-extrabold text-slate-800">{value}</p>
        <p className="text-slate-400 text-xs">{label}</p>
      </div>
    </div>
  );
}
