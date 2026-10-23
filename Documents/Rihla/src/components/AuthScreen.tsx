import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  GraduationCap,
  Shield,
  Sparkles,
  Loader2,
  Check,
  ChevronRight,
  Heart,
  Mail,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";

type Step = "choose" | "signin" | "signup" | "consent" | "check_email";

export default function AuthScreen() {
  const { refreshProfile } = useAuth();
  const [step, setStep] = useState<Step>("choose");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [gradeLevel, setGradeLevel] = useState(3);
  const [consentAgreed, setConsentAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendStatus, setResendStatus] = useState<"sent" | "error" | null>(null);

  const doSignIn = async () => {
    setLoading(true);
    setError(null);
    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);
    if (signInErr) {
      if (signInErr.message.toLowerCase().includes("email not confirmed")) {
        setStep("check_email");
      } else {
        setError(signInErr.message);
      }
    }
  };

  const doSignUp = async () => {
    if (!consentAgreed) {
      setError("Please confirm parental consent to continue.");
      return;
    }
    setLoading(true);
    setError(null);

    const nowIso = new Date().toISOString();
    const { data, error: signUpErr } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: displayName.trim() || "طالب",
          grade_level: gradeLevel,
          role: "student",
          consent_verified: true,
          consent_method: "parent_email_confirmation",
          consent_at: nowIso,
        },
        emailRedirectTo: `${window.location.origin}/`,
      },
    });

    setLoading(false);
    if (signUpErr) {
      setError(signUpErr.message);
      return;
    }

    if (data.user) {
      // If email confirmation is enabled on Supabase, no active session is returned immediately
      if (!data.session) {
        setStep("check_email");
      } else {
        // Auto-confirmed in dev mode or confirmation disabled
        await refreshProfile();
      }
    }
  };

  const doResendEmail = async () => {
    if (!email) return;
    setResending(true);
    setResendStatus(null);
    const { error: resendErr } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${window.location.origin}/` },
    });
    setResending(false);
    if (resendErr) {
      setError(resendErr.message);
      setResendStatus("error");
    } else {
      setResendStatus("sent");
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Brand panel */}
      <div className="lg:w-1/2 bg-gradient-to-br from-primary-500 via-primary-600 to-primary-700 text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-72 h-72 bg-accent-400/20 rounded-full blur-3xl" />
        <div className="absolute bottom-0 -left-10 w-80 h-80 bg-white/10 rounded-full blur-3xl" />
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-white/90 backdrop-blur p-1.5 flex items-center justify-center shadow-lg">
              <img src="/logo.png" alt="رحلة" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold">رحلة</h1>
              <p className="text-white/80 text-sm">Rihla — Learning Journey</p>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="relative z-10 space-y-6 my-12">
          <h2 className="text-3xl lg:text-4xl font-extrabold leading-tight">
            معلمك الذكي الصديق<br />لرحلة تعليمية ممتعة وآمنة
          </h2>
          <p className="text-white/85 text-lg max-w-md">
            Your child's friendly AI tutor — Arabic-first, Socratic, and child-safe.
          </p>
          <div className="space-y-3 pt-2">
            <Feature icon={<Sparkles className="w-5 h-5" />} text="أسئلة تكيّفية حسب مستوى الطفل" />
            <Feature icon={<Shield className="w-5 h-5" />} text="مراقبة محتوى آمن للأطفال" />
            <Feature icon={<Heart className="w-5 h-5" />} text="موافقة موثقة لولي الأمر (COPPA / GDPR)" />
          </div>
        </motion.div>

        <p className="relative z-10 text-white/60 text-sm">© 2026 Rihla. Made with care for young learners.</p>
      </div>

      {/* Form panel */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 lg:p-12 bg-[#f8faf9]">
        <div className="w-full max-w-md">
          <AnimatePresence mode="wait">
            {step === "choose" && (
              <motion.div key="choose" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="text-2xl font-extrabold text-slate-800 mb-2">Welcome to Rihla</h2>
                <p className="text-slate-500 mb-8">اختر كيف تريد البدء</p>
                <div className="space-y-4">
                  <ChoiceCard
                    icon={<GraduationCap className="w-6 h-6 text-primary-600" />}
                    title="تسجيل الدخول"
                    subtitle="Sign in to continue learning"
                    onClick={() => { setStep("signin"); setError(null); }}
                  />
                  <ChoiceCard
                    icon={<Sparkles className="w-6 h-6 text-accent-500" />}
                    title="إنشاء حساب جديد"
                    subtitle="Create an account for your child"
                    onClick={() => { setStep("signup"); setError(null); }}
                  />
                </div>
              </motion.div>
            )}

            {step === "signin" && (
              <motion.div key="signin" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <BackBtn onClick={() => setStep("choose")} />
                <h2 className="text-2xl font-extrabold text-slate-800 mb-6">تسجيل الدخول</h2>
                {error && <ErrorBox text={error} />}
                <Field label="البريد الإلكتروني / Email" value={email} onChange={setEmail} type="email" placeholder="parent@example.com" />
                <Field label="كلمة المرور / Password" value={password} onChange={setPassword} type="password" placeholder="••••••••" />
                <PrimaryBtn onClick={doSignIn} loading={loading} label="دخول" />
                <p className="text-center text-slate-500 text-sm mt-6">
                  ليست لديك حساب؟{" "}
                  <button className="text-primary-600 font-semibold hover:underline" onClick={() => { setStep("signup"); setError(null); }}>إنشاء حساب</button>
                </p>
              </motion.div>
            )}

            {step === "signup" && (
              <motion.div key="signup" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <BackBtn onClick={() => setStep("choose")} />
                <h2 className="text-2xl font-extrabold text-slate-800 mb-2">إنشاء حساب الطفل</h2>
                <p className="text-slate-500 mb-6 text-sm">يُستخدم بريد ولي الأمر للتسجيل</p>
                {error && <ErrorBox text={error} />}
                <Field label="بريد ولي الأمر / Parent email" value={email} onChange={setEmail} type="email" placeholder="parent@example.com" />
                <Field label="كلمة المرور / Password" value={password} onChange={setPassword} type="password" placeholder="6+ characters" />
                <Field label="اسم الطفل المستعار / Child nickname" value={displayName} onChange={setDisplayName} placeholder="مثال: بطل الرياضيات" />
                <div className="mb-4">
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">الصف الدراسي / Grade</label>
                  <select
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(Number(e.target.value))}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-primary-400 focus:border-primary-400 outline-none transition"
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => (
                      <option key={g} value={g}>الصف {g} / Grade {g}</option>
                    ))}
                  </select>
                </div>
                <PrimaryBtn onClick={() => setStep("consent")} label="متابعة" />
              </motion.div>
            )}

            {step === "consent" && (
              <motion.div key="consent" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <BackBtn onClick={() => setStep("signup")} />
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-xl bg-accent-100 flex items-center justify-center">
                    <Shield className="w-6 h-6 text-accent-600" />
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-800">موافقة ولي الأمر</h2>
                    <p className="text-slate-500 text-xs">Parental Consent (COPPA / GDPR Art. 8)</p>
                  </div>
                </div>
                {error && <ErrorBox text={error} />}
                <div className="bg-accent-50 border border-accent-200 rounded-2xl p-4 mb-4">
                  <p className="text-slate-700 text-sm leading-relaxed">
                    لإنشاء حساب لطفلك، نحتاج موافقة ولي الأمر. تؤكد موافقتك أنك ولي أمر الطفل، وأنك توافق على
                    استخدامه لرحلة مع مراعاة أن البيانات تُخزَّن بأمان دون معلومات شخصية حسّاسة.
                  </p>
                  <p className="text-slate-600 text-xs mt-3">
                    To create an account for your child, we require parental consent. By confirming, you attest
                    you are the parent/guardian and consent to your child's use of Rihla. Data is stored securely
                    without sensitive personal identifiers.
                  </p>
                </div>
                <label className="flex items-start gap-3 cursor-pointer mb-5 select-none">
                  <input
                    type="checkbox"
                    checked={consentAgreed}
                    onChange={(e) => setConsentAgreed(e.target.checked)}
                    className="mt-1 w-5 h-5 rounded text-primary-600 focus:ring-primary-400"
                  />
                  <span className="text-slate-700 text-sm font-medium">
                    أوافق بصفتي ولي أمر الطفل / I confirm as parent/guardian
                  </span>
                </label>
                <button
                  onClick={doSignUp}
                  disabled={loading || !consentAgreed}
                  className="w-full py-3.5 rounded-xl bg-primary-600 text-white font-bold flex items-center justify-center gap-2 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-soft"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Check className="w-5 h-5" /> تأكيد وإنشاء الحساب</>}
                </button>
              </motion.div>
            )}

            {step === "check_email" && (
              <motion.div
                key="check_email"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="text-center"
              >
                <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center mb-6 shadow-card">
                  <Mail className="w-10 h-10 text-white" />
                </div>

                <h2 className="text-2xl font-extrabold text-slate-800 mb-2">
                  تحقق من بريدك الإلكتروني
                </h2>
                <p className="text-primary-700 font-semibold text-sm mb-4">
                  Check your inbox to verify parental consent
                </p>

                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 text-start mb-6">
                  <p className="text-slate-700 text-sm mb-2 leading-relaxed">
                    أرسلنا رسالة تأكيد إلى البريد الإلكتروني:
                  </p>
                  <p className="font-mono text-sm text-primary-700 font-bold bg-white p-2 rounded-lg border border-slate-200 mb-3 text-center truncate">
                    {email || "بريدك المسجل"}
                  </p>
                  <p className="text-slate-600 text-xs leading-relaxed">
                    يُرجى الضغط على الرابط في الرسالة لتأكيد موافقة ولي الأمر وتفعيل الحساب فوراً.
                  </p>
                  <p className="text-slate-500 text-xs mt-2 italic">
                    Please click the verification link in the email to confirm consent and enter Rihla.
                  </p>
                </div>

                {resendStatus === "sent" && (
                  <div className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center justify-center gap-1.5 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    تم إرسال رابط تأكيد جديد بنجاح! / Confirmation link resent!
                  </div>
                )}

                {error && <ErrorBox text={error} />}

                <div className="space-y-3">
                  <button
                    onClick={doResendEmail}
                    disabled={resending}
                    className="w-full py-3 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-sm flex items-center justify-center gap-2 transition"
                  >
                    {resending ? (
                      <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
                    ) : (
                      <RefreshCw className="w-4 h-4 text-slate-500" />
                    )}
                    إعادة إرسال الرابط / Resend link
                  </button>

                  <button
                    onClick={() => {
                      setStep("signin");
                      setError(null);
                    }}
                    className="w-full py-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-sm shadow-soft transition"
                  >
                    العودة لتسجيل الدخول / Back to Sign In
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function Feature({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 rounded-lg bg-white/15 backdrop-blur flex items-center justify-center flex-shrink-0">{icon}</div>
      <span className="text-white/90 text-sm">{text}</span>
    </div>
  );
}

function ChoiceCard({ icon, title, subtitle, onClick }: { icon: React.ReactNode; title: string; subtitle: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-4 p-5 rounded-2xl bg-white border border-slate-200 hover:border-primary-400 hover:shadow-card transition text-left group">
      <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center flex-shrink-0 group-hover:bg-primary-50 transition">{icon}</div>
      <div className="flex-1">
        <p className="font-bold text-slate-800">{title}</p>
        <p className="text-slate-500 text-sm">{subtitle}</p>
      </div>
      <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-primary-500 transition" />
    </button>
  );
}

function Field({ label, value, onChange, type = "text", placeholder }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <div className="mb-4">
      <label className="block text-sm font-semibold text-slate-700 mb-1.5">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-primary-400 focus:border-primary-400 outline-none transition"
      />
    </div>
  );
}

function PrimaryBtn({ onClick, loading, label }: { onClick: () => void; loading?: boolean; label: string }) {
  return (
    <button onClick={onClick} disabled={loading} className="w-full py-3.5 rounded-xl bg-primary-600 text-white font-bold flex items-center justify-center gap-2 hover:bg-primary-700 disabled:opacity-60 transition shadow-soft">
      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : label}
    </button>
  );
}

function BackBtn({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="text-slate-400 hover:text-slate-600 text-sm mb-4 flex items-center gap-1">
      <ChevronRight className="w-4 h-4 rotate-180" /> رجوع
    </button>
  );
}

function ErrorBox({ text }: { text: string }) {
  return <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">{text}</div>;
}
