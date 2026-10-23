import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { MessageCircle, BookOpen, FileText, Sparkles, ArrowRight, Trophy, Clock } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useI18n } from "@/hooks/useI18n";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { ChatSession, Quiz } from "@/types";

export default function HomePage() {
  const { profile } = useAuth();
  const { t, lang } = useI18n();
  const [recentSessions, setRecentSessions] = useState<ChatSession[]>([]);
  const [recentQuizzes, setRecentQuizzes] = useState<Quiz[]>([]);

  useEffect(() => {
    if (!profile) return;
    supabase
      .from("chat_sessions")
      .select("*")
      .eq("user_id", profile.id)
      .order("updated_at", { ascending: false })
      .limit(3)
      .then(({ data }) => setRecentSessions((data ?? []) as ChatSession[]));

    supabase
      .from("quizzes")
      .select("*")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(3)
      .then(({ data }) => setRecentQuizzes((data ?? []) as Quiz[]));
  }, [profile]);

  const greeting = lang === "ar" ? `أهلاً ${profile?.display_name ?? ""}!` : lang === "fr" ? `Salut ${profile?.display_name ?? ""} !` : `Hi ${profile?.display_name ?? ""}!`;

  return (
    <div className="max-w-6xl mx-auto" dir={lang === "ar" ? "rtl" : "ltr"}>
      {/* Hero */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-500 to-primary-700 p-8 lg:p-10 text-white mb-8 shadow-card">
        <div className="absolute -top-8 -end-8 w-56 h-56 bg-accent-400/25 rounded-full blur-3xl" />
        <div className="absolute bottom-0 start-0 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
        <div className="relative z-10">
          <p className="text-white/80 text-sm mb-1">{t("welcomeBack")}</p>
          <h1 className="text-3xl lg:text-4xl font-extrabold mb-3">{greeting}</h1>
          <p className="text-white/85 max-w-lg mb-6">{t("continueLearning")} — {t("appTagline")}</p>
          <Link to="/ask" className="inline-flex items-center gap-2 bg-white text-primary-700 font-bold px-5 py-3 rounded-xl hover:bg-accent-50 transition shadow-soft">
            <Sparkles className="w-5 h-5" /> {t("startChat")}
          </Link>
        </div>
      </motion.div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <QuickCard to="/ask" icon={<MessageCircle className="w-6 h-6" />} color="primary" title={t("askAi")} desc={lang === "ar" ? "تحدث مع رحلة" : "Chat with Rihla"} />
        <QuickCard to="/quizzes" icon={<BookOpen className="w-6 h-6" />} color="accent" title={t("startDiagnostic")} desc={lang === "ar" ? "اختبر مستواك" : "Test your level"} />
        <QuickCard to="/library" icon={<FileText className="w-6 h-6" />} color="primary" title={t("generateGuide")} desc={lang === "ar" ? "أنشئ ملخصاً" : "Make a summary"} />
      </div>

      {/* Recent activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl p-6 shadow-soft border border-slate-50">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-extrabold text-slate-800 flex items-center gap-2"><Clock className="w-5 h-5 text-primary-500" /> {t("recentSessions")}</h2>
            <Link to="/ask" className="text-primary-600 text-sm font-semibold hover:underline">{t("viewAll")}</Link>
          </div>
          {recentSessions.length === 0 ? (
            <EmptyHint text={t("noSessions")} cta={<Link to="/ask" className="inline-flex items-center gap-1 text-primary-600 font-semibold text-sm mt-2">{t("startChat")} <ArrowRight className="w-4 h-4 rtl:rotate-180" /></Link>} />
          ) : (
            <ul className="space-y-2">
              {recentSessions.map((s) => (
                <li key={s.id}>
                  <Link to={`/ask?session=${s.id}`} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition">
                    <span className="font-semibold text-slate-700 text-sm truncate">{s.title}</span>
                    <span className="text-slate-400 text-xs">{new Date(s.updated_at).toLocaleDateString()}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-white rounded-2xl p-6 shadow-soft border border-slate-50">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-extrabold text-slate-800 flex items-center gap-2"><Trophy className="w-5 h-5 text-accent-500" /> {t("myQuizzes")}</h2>
            <Link to="/quizzes" className="text-primary-600 text-sm font-semibold hover:underline">{t("viewAll")}</Link>
          </div>
          {recentQuizzes.length === 0 ? (
            <EmptyHint text={lang === "ar" ? "لا توجد اختبارات بعد. ابدأ الاختبار التشخيصي!" : "No quizzes yet. Start the diagnostic!"} cta={<Link to="/quizzes" className="inline-flex items-center gap-1 text-primary-600 font-semibold text-sm mt-2">{t("startDiagnostic")} <ArrowRight className="w-4 h-4 rtl:rotate-180" /></Link>} />
          ) : (
            <ul className="space-y-2">
              {recentQuizzes.map((q) => (
                <li key={q.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50/50">
                  <div>
                    <p className="font-semibold text-slate-700 text-sm">{q.subject === "math" ? (lang === "ar" ? "رياضيات" : "Math") : q.subject}</p>
                    <p className="text-slate-400 text-xs">{new Date(q.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="text-end">
                    <span className="font-extrabold text-primary-600">{q.score}/{q.total}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function QuickCard({ to, icon, title, desc, color }: { to: string; icon: React.ReactNode; title: string; desc: string; color: "primary" | "accent" }) {
  const colors = {
    primary: "bg-primary-50 text-primary-600 group-hover:bg-primary-100",
    accent: "bg-accent-50 text-accent-600 group-hover:bg-accent-100",
  };
  return (
    <Link to={to} className="group bg-white rounded-2xl p-5 shadow-soft border border-slate-50 hover:shadow-card hover:border-primary-100 transition">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-3 transition ${colors[color]}`}>{icon}</div>
      <p className="font-extrabold text-slate-800 mb-0.5">{title}</p>
      <p className="text-slate-500 text-sm">{desc}</p>
    </Link>
  );
}

function EmptyHint({ text, cta }: { text: string; cta?: React.ReactNode }) {
  return (
    <div className="py-6 text-center">
      <p className="text-slate-400 text-sm">{text}</p>
      {cta}
    </div>
  );
}
