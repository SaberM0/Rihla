import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import AppLayout from "@/components/AppLayout";
import PageLoader from "@/components/PageLoader";
import ErrorBoundary from "@/components/ErrorBoundary";

// Lazy-loaded route chunks
const HomePage = lazy(() => import("@/pages/HomePage"));
const AskAI = lazy(() => import("@/pages/AskAI"));
const MyQuizzes = lazy(() => import("@/pages/MyQuizzes"));
const DiagnosticQuiz = lazy(() => import("@/pages/DiagnosticQuiz"));
const PdfLibrary = lazy(() => import("@/pages/PdfLibrary"));
const Settings = lazy(() => import("@/pages/Settings"));
const AuthScreen = lazy(() => import("@/components/AuthScreen"));

function LoadingScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8faf9]">
      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ repeat: Infinity, duration: 2 }}
        className="w-20 h-20 rounded-3xl bg-white p-2 flex items-center justify-center mb-4 shadow-card border border-slate-100"
      >
        <img src="/logo.png" alt="رحلة" className="w-full h-full object-contain" />
      </motion.div>
      <div className="flex items-center gap-2 text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading...
      </div>
    </div>
  );
}

// Gate for users whose parental consent hasn't been verified yet.
function ConsentGate() {
  const { signOut } = useAuth();
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8faf9] p-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl p-8 max-w-md text-center shadow-card border border-slate-50"
      >
        <div className="w-16 h-16 mx-auto rounded-3xl bg-accent-50 flex items-center justify-center mb-5">
          <ShieldCheck className="w-8 h-8 text-accent-600" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-800 mb-2">Parental consent required</h2>
        <p className="text-slate-500 text-sm mb-6">
          Your account is pending parental consent. Please complete the consent step during sign-up,
          or ask your parent/guardian to finish the registration.
        </p>
        <button
          onClick={signOut}
          className="px-5 py-3 rounded-xl bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200 transition"
        >
          Back to sign in
        </button>
      </motion.div>
    </div>
  );
}

export default function App() {
  const { session, profile, loading } = useAuth();
  const lang = profile?.language ?? "ar";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  if (loading) return <LoadingScreen />;
  if (!session) {
    return (
      <ErrorBoundary>
        <Suspense fallback={<LoadingScreen />}>
          <AuthScreen />
        </Suspense>
      </ErrorBoundary>
    );
  }
  if (profile && !profile.consent_verified) return <ConsentGate />;

  return (
    <ErrorBoundary>
      <AppLayout>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route
              path="/ask"
              element={
                <ErrorBoundary>
                  <AskAI />
                </ErrorBoundary>
              }
            />
            <Route path="/quizzes" element={<MyQuizzes />} />
            <Route
              path="/quizzes/diagnostic"
              element={
                <ErrorBoundary>
                  <DiagnosticQuiz />
                </ErrorBoundary>
              }
            />
            <Route path="/library" element={<PdfLibrary />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AppLayout>
    </ErrorBoundary>
  );
}
