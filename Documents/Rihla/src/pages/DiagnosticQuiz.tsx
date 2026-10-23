import { useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Sparkles, Check, X, Trophy, RotateCcw, ArrowRight, Star } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useI18n } from "@/hooks/useI18n";
import { supabase } from "@/lib/supabase";
import {
  DIAGNOSTIC_QUESTIONS,
  pickNextQuestion,
  updateTheta,
  type DiagnosticQuestion,
} from "@/lib/diagnosticQuestions";
import type { QuizAnswer } from "@/types";

const MAX_QUESTIONS = 6;

export default function DiagnosticQuiz() {
  const { profile } = useAuth();
  const { t, lang } = useI18n();
  const navigate = useNavigate();

  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [theta, setTheta] = useState(0);
  const [asked, setAsked] = useState<Set<string>>(new Set());
  const [current, setCurrent] = useState<DiagnosticQuestion | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [score, setScore] = useState(0);

  const startQuiz = useCallback(() => {
    setStarted(true);
    setFinished(false);
    setTheta(0);
    setAsked(new Set());
    setAnswers([]);
    setScore(0);
    const first = DIAGNOSTIC_QUESTIONS.find((q) => q.difficulty === -1.5) ?? DIAGNOSTIC_QUESTIONS[0];
    setCurrent(first);
    setAsked(new Set([first.id]));
  }, []);

  const handleSelect = (idx: number) => {
    if (showFeedback || !current) return;
    setSelected(idx);
    setShowFeedback(true);
    const isCorrect = idx === current.correct;
    const newTheta = updateTheta(theta, isCorrect, current.difficulty);
    setTheta(newTheta);
    setAnswers((prev) => [...prev, { questionId: current.id, selected: idx, correct: isCorrect, difficulty: current.difficulty }]);
    if (isCorrect) setScore((s) => s + 1);
  };

  const goNext = () => {
    if (answers.length >= MAX_QUESTIONS) {
      finishQuiz();
      return;
    }
    const next = pickNextQuestion(theta, asked);
    if (!next) {
      finishQuiz();
      return;
    }
    setAsked((prev) => new Set([...prev, next.id]));
    setCurrent(next);
    setSelected(null);
    setShowFeedback(false);
  };

  const finishQuiz = async () => {
    setFinished(true);
    if (profile) {
      await supabase.from("quizzes").insert({
        user_id: profile.id,
        type: "diagnostic",
        subject: "math",
        score,
        total: answers.length,
        ability_estimate: Number(theta.toFixed(3)),
        answers,
        completed_at: new Date().toISOString(),
      });
    }
  };

  const progress = Math.min(answers.length / MAX_QUESTIONS, 1) * 100;

  if (!started) {
    return (
      <div className="max-w-2xl mx-auto" dir={lang === "ar" ? "rtl" : "ltr"}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-3xl p-8 lg:p-12 shadow-card border border-slate-50 text-center">
          <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 3 }} className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-accent-400 to-accent-500 flex items-center justify-center mb-6 shadow-soft">
            <Sparkles className="w-10 h-10 text-white" />
          </motion.div>
          <h1 className="text-2xl lg:text-3xl font-extrabold text-slate-800 mb-3">{t("startDiagnostic")}</h1>
          <p className="text-slate-500 mb-8 max-w-md mx-auto">{t("diagnosticIntro")}</p>
          <button onClick={startQuiz} className="inline-flex items-center gap-2 bg-primary-600 text-white font-bold px-8 py-4 rounded-2xl hover:bg-primary-700 transition shadow-soft">
            <Sparkles className="w-5 h-5" /> {lang === "ar" ? "هيا بنا!" : "Let's go!"}
          </button>
          <div className="grid grid-cols-3 gap-3 mt-8 max-w-md mx-auto">
            <Hint icon={<Star className="w-5 h-5" />} text={lang === "ar" ? "٦ أسئلة" : "6 questions"} />
            <Hint icon={<Sparkles className="w-5 h-5" />} text={lang === "ar" ? "تكيّفي" : "Adaptive"} />
            <Hint icon={<Trophy className="w-5 h-5" />} text={lang === "ar" ? "ممتع" : "Fun"} />
          </div>
        </motion.div>
      </div>
    );
  }

  if (finished) {
    const pct = answers.length ? Math.round((score / answers.length) * 100) : 0;
    const level = theta > 0.8 ? (lang === "ar" ? "متقدم" : "Advanced") : theta > -0.3 ? (lang === "ar" ? "متوسط" : "Intermediate") : (lang === "ar" ? "مبتدئ" : "Beginner");
    return (
      <div className="max-w-2xl mx-auto" dir={lang === "ar" ? "rtl" : "ltr"}>
        <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-3xl p-8 lg:p-12 shadow-card border border-slate-50 text-center">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.1 }} className="w-24 h-24 mx-auto rounded-3xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center mb-6 shadow-card">
            <Trophy className="w-12 h-12 text-white" />
          </motion.div>
          <h2 className="text-2xl font-extrabold text-slate-800 mb-2">{lang === "ar" ? "أحسنت!" : "Well done!"}</h2>
          <p className="text-slate-500 mb-6">{lang === "ar" ? "إليك نتيجتك" : "Here's your result"}</p>

          <div className="grid grid-cols-3 gap-4 mb-8">
            <Stat label={t("yourScore")} value={`${score}/${answers.length}`} color="text-primary-600" />
            <Stat label="%" value={`${pct}%`} color="text-accent-600" />
            <Stat label={lang === "ar" ? "المستوى" : "Level"} value={level} color="text-primary-600" />
          </div>

          <div className="bg-primary-50 rounded-2xl p-5 mb-6">
            <p className="text-slate-600 text-sm">
              {lang === "ar"
                ? "تم حفظ نتيجتك وسيتم تخصيص دروسك حسب مستواك."
                : "Your result is saved and lessons will be tailored to your level."}
            </p>
          </div>

          <div className="flex gap-3 justify-center">
            <button onClick={startQuiz} className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200 transition">
              <RotateCcw className="w-4 h-4" /> {lang === "ar" ? "إعادة" : "Retry"}
            </button>
            <button onClick={() => navigate("/ask")} className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary-600 text-white font-bold hover:bg-primary-700 transition shadow-soft">
              {t("askAi")} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto" dir={lang === "ar" ? "rtl" : "ltr"}>
      {/* Progress */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold text-slate-500">{t("question")} {answers.length + 1} {t("of")} {MAX_QUESTIONS}</span>
          <span className="text-xs text-slate-400">IRT θ = {theta.toFixed(2)}</span>
        </div>
        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <motion.div className="h-full bg-gradient-to-r from-primary-400 to-primary-600 rounded-full" animate={{ width: `${progress}%` }} transition={{ type: "spring" }} />
        </div>
      </div>

      <AnimatePresence mode="wait">
        {current && (
          <motion.div key={current.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="bg-white rounded-3xl p-6 lg:p-8 shadow-card border border-slate-50">
            <div className="flex items-center gap-2 mb-4">
              <span className="px-3 py-1 rounded-full bg-accent-100 text-accent-700 text-xs font-bold">{current.subject === "math" ? (lang === "ar" ? "رياضيات" : "Math") : current.subject}</span>
            </div>
            <h2 className="text-xl lg:text-2xl font-extrabold text-slate-800 mb-6 leading-relaxed">{current.question[lang]}</h2>

            <div className="space-y-3">
              {current.choices[lang].map((choice, idx) => {
                const isCorrect = idx === current.correct;
                const isSelected = idx === selected;
                let cls = "border-slate-200 hover:border-primary-300 hover:bg-primary-50/50";
                if (showFeedback) {
                  if (isCorrect) cls = "border-primary-500 bg-primary-50";
                  else if (isSelected) cls = "border-red-300 bg-red-50";
                  else cls = "border-slate-100 opacity-60";
                }
                return (
                  <button
                    key={idx}
                    onClick={() => handleSelect(idx)}
                    disabled={showFeedback}
                    className={`w-full text-start p-4 rounded-2xl border-2 font-semibold text-slate-700 transition flex items-center justify-between ${cls}`}
                  >
                    <span>{choice}</span>
                    {showFeedback && isCorrect && <Check className="w-5 h-5 text-primary-600" />}
                    {showFeedback && isSelected && !isCorrect && <X className="w-5 h-5 text-red-500" />}
                  </button>
                );
              })}
            </div>

            <AnimatePresence>
              {showFeedback && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6">
                  <div className={`p-4 rounded-xl font-semibold text-sm flex items-center gap-2 ${selected === current.correct ? "bg-primary-50 text-primary-700" : "bg-red-50 text-red-600"}`}>
                    {selected === current.correct ? <><Check className="w-5 h-5" /> {t("correct")}</> : <><X className="w-5 h-5" /> {t("incorrect")}</>}
                  </div>
                  <button onClick={goNext} className="w-full mt-3 py-3.5 rounded-xl bg-primary-600 text-white font-bold hover:bg-primary-700 transition flex items-center justify-center gap-2 shadow-soft">
                    {answers.length >= MAX_QUESTIONS ? t("finish") : t("next")} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Hint({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 text-slate-500">
      <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-primary-500">{icon}</div>
      <span className="text-xs font-semibold">{text}</span>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="bg-slate-50 rounded-2xl p-4">
      <p className={`text-2xl font-extrabold ${color}`}>{value}</p>
      <p className="text-slate-400 text-xs mt-1">{label}</p>
    </div>
  );
}
