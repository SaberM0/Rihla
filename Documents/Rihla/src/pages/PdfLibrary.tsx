import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FileText, Download, Loader2, Plus, FileDown, ArrowRight, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useI18n } from "@/hooks/useI18n";
import { supabase } from "@/lib/supabase";
import type { StudyGuide, ChatSession } from "@/types";

const EDGE_URL = import.meta.env.VITE_SUPABASE_URL as string;

export default function PdfLibrary() {
  const { profile, session } = useAuth();
  const { t, lang } = useI18n();
  const [searchParams] = useSearchParams();
  const [guides, setGuides] = useState<StudyGuide[]>([]);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [selectedSession, setSelectedSession] = useState<string | null>(searchParams.get("session"));

  const loadGuides = useCallback(async () => {
    if (!profile) return;
    const { data } = await supabase.from("study_guides").select("*").eq("user_id", profile.id).order("created_at", { ascending: false });
    setGuides((data ?? []) as StudyGuide[]);
    setLoading(false);
  }, [profile]);

  useEffect(() => {
    loadGuides();
    if (profile) {
      supabase.from("chat_sessions").select("id, title").eq("user_id", profile.id).order("updated_at", { ascending: false }).limit(20)
        .then(({ data }) => setSessions((data ?? []) as ChatSession[]));
    }
  }, [profile, loadGuides]);

  const generate = async () => {
    if (!selectedSession) { setError(lang === "ar" ? "اختر محادثة أولاً" : "Pick a chat first"); return; }
    setGenerating(true); setError(null);
    try {
      const res = await fetch(`${EDGE_URL}/functions/v1/generate-study-guide`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token ?? ""}`,
          apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
        },
        body: JSON.stringify({ sessionId: selectedSession, language: lang }),
      });
      const data = await res.json();
      if (!res.ok || data.error) { setError(data.error ?? "failed"); return; }
      setShowPicker(false);
      await loadGuides();
      // auto-download the new guide
      const g: StudyGuide = data.guide;
      downloadPdf(g, data.questions ?? []);
    } catch (e) {
      setError(String((e as Error).message));
    } finally {
      setGenerating(false);
    }
  };

  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const downloadPdf = async (guide: StudyGuide, questions: string[] = []) => {
    try {
      setDownloadingId(guide.id);
      const doc = await buildPdf(guide, questions, lang);
      doc.save(`${guide.title || "study-guide"}.pdf`);
    } catch (err) {
      console.error("PDF generation failed:", err);
      setError(lang === "ar" ? "فشل إنشاء ملف PDF" : "Failed to generate PDF");
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto" dir={lang === "ar" ? "rtl" : "ltr"}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800 flex items-center gap-2"><FileText className="w-6 h-6 text-primary-600" /> {t("guideLibrary")}</h1>
          <p className="text-slate-500 text-sm mt-1">{lang === "ar" ? "ملخصات دراسية من محادثاتك مع رحلة" : "Study guides compiled from your Rihla chats"}</p>
        </div>
        <button onClick={() => setShowPicker(true)} className="inline-flex items-center gap-2 bg-primary-600 text-white font-bold px-4 py-2.5 rounded-xl hover:bg-primary-700 transition shadow-soft text-sm">
          <Plus className="w-4 h-4" /> {t("generateGuide")}
        </button>
      </div>

      {error && <div className="mb-4 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-sm">{error}</div>}

      {loading ? (
        <div className="text-center py-20 text-slate-400">{t("loading")}</div>
      ) : guides.length === 0 ? (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-3xl p-10 text-center shadow-soft border border-slate-50">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-primary-50 flex items-center justify-center mb-4">
            <FileText className="w-8 h-8 text-primary-500" />
          </div>
          <h3 className="font-extrabold text-slate-800 text-lg mb-2">{t("noGuides")}</h3>
          <p className="text-slate-500 text-sm mb-6">{lang === "ar" ? "تحادث مع رحلة ثم أنشئ ملخصاً بضغطة واحدة!" : "Chat with Rihla, then create a guide in one click!"}</p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {guides.map((g, i) => (
            <motion.div key={g.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white rounded-2xl p-5 shadow-soft border border-slate-50 flex flex-col">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center mb-3">
                <FileText className="w-5 h-5 text-primary-600" />
              </div>
              <h3 className="font-extrabold text-slate-800 mb-1 line-clamp-2">{g.title}</h3>
              <p className="text-slate-500 text-sm line-clamp-3 flex-1 mb-3">{g.summary}</p>
              {g.topics && g.topics.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {g.topics.slice(0, 3).map((topic, ti) => (
                    <span key={ti} className="px-2 py-0.5 rounded-full bg-accent-50 text-accent-700 text-xs font-semibold">{topic}</span>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-xs">{new Date(g.created_at).toLocaleDateString()}</span>
                <button onClick={() => downloadPdf(g)} disabled={downloadingId === g.id} className="inline-flex items-center gap-1.5 text-primary-600 font-semibold text-sm hover:text-primary-700 disabled:opacity-50">
                  {downloadingId === g.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} PDF
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Session picker modal */}
      <AnimatePresence>
        {showPicker && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={() => setShowPicker(false)}>
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-card max-h-[80vh] flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-extrabold text-slate-800 flex items-center gap-2"><FileDown className="w-5 h-5 text-primary-600" /> {t("generateGuide")}</h3>
                <button onClick={() => setShowPicker(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
              </div>
              <p className="text-slate-500 text-sm mb-3">{lang === "ar" ? "اختر محادثة لتوليد ملخص منها:" : "Pick a chat to compile a guide from:"}</p>
              <div className="flex-1 overflow-y-auto space-y-2 mb-4">
                {sessions.length === 0 ? (
                  <p className="text-slate-400 text-sm text-center py-6">{t("noSessions")}</p>
                ) : sessions.map((s) => (
                  <button key={s.id} onClick={() => setSelectedSession(s.id)} className={`w-full text-start px-4 py-3 rounded-xl border-2 transition flex items-center justify-between ${selectedSession === s.id ? "border-primary-400 bg-primary-50" : "border-slate-100 hover:border-primary-200"}`}>
                    <span className="font-semibold text-slate-700 text-sm truncate">{s.title}</span>
                    {selectedSession === s.id && <FileDown className="w-4 h-4 text-primary-600 flex-shrink-0" />}
                  </button>
                ))}
              </div>
              <button onClick={generate} disabled={!selectedSession || generating} className="w-full py-3.5 rounded-xl bg-primary-600 text-white font-bold flex items-center justify-center gap-2 hover:bg-primary-700 disabled:opacity-50 transition shadow-soft">
                {generating ? <><Loader2 className="w-5 h-5 animate-spin" /> {t("loading")}</> : <>{t("generateGuide")} <ArrowRight className="w-4 h-4 rtl:rotate-180" /></>}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Build a beautifully formatted PDF worksheet with jspdf loaded dynamically.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function buildPdf(guide: StudyGuide, questions: string[], lang: "ar" | "en" | "fr"): Promise<any> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 48;
  const contentW = pageW - margin * 2;
  let y = margin;

  // Header band
  doc.setFillColor(16, 185, 129);
  doc.rect(0, 0, pageW, 70, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("Rihla — \u0631\u062d\u0644\u0629", margin, 38);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(lang === "ar" ? "\u0645\u0644\u062e\u0635 \u0627\u0644\u062f\u0631\u0627\u0633\u064a" : lang === "fr" ? "R\u00e9sum\u00e9 de cours" : "Study Guide", margin, 56);

  y = 100;
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  const titleLines = doc.splitTextToSize(guide.title || "Study Guide", contentW);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 20 + 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(new Date(guide.created_at).toLocaleDateString(), margin, y);
  y += 24;

  // Summary
  section(doc, lang === "ar" ? "\u0627\u0644\u0645\u0644\u062e\u0635" : lang === "fr" ? "R\u00e9sum\u00e9" : "Summary", margin, y, contentW, () => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(guide.summary || "—", contentW - 16);
    doc.text(lines, margin + 8, y + 22);
    y += lines.length * 16 + 28;
  });

  // Topics
  if (guide.topics && guide.topics.length > 0) {
    section(doc, lang === "ar" ? "\u0627\u0644\u0646\u0642\u0627\u0637 \u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629" : lang === "fr" ? "Points cl\u00e9s" : "Key Topics", margin, y, contentW, () => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(51, 65, 85);
      guide.topics.forEach((topic, i) => {
        doc.text(`\u2022 ${topic}`, margin + 8, y + 22 + i * 18);
      });
      y += guide.topics.length * 18 + 28;
    });
  }

  // Review questions
  if (questions && questions.length > 0) {
    section(doc, lang === "ar" ? "\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0645\u0631\u0627\u062c\u0639\u0629" : lang === "fr" ? "Questions de r\u00e9vision" : "Review Questions", margin, y, contentW, () => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(51, 65, 85);
      questions.forEach((q, i) => {
        const lines = doc.splitTextToSize(`${i + 1}. ${q}`, contentW - 16);
        if (y + lines.length * 16 + 10 > doc.internal.pageSize.getHeight() - margin) {
          doc.addPage();
          y = margin;
        }
        doc.text(lines, margin + 8, y + 22);
        y += lines.length * 16 + 8;
      });
      y += 20;
    });
  }

  // Footer
  const pageH = doc.internal.pageSize.getHeight();
  doc.setDrawColor(229, 231, 235);
  doc.line(margin, pageH - 36, pageW - margin, pageH - 36);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text("Generated by Rihla \u2014 \u0631\u062d\u0644\u0629 | Child-safe AI Tutor", margin, pageH - 22);

  return doc;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function section(doc: any, title: string, x: number, y: number, w: number, body: () => void) {
  doc.setFillColor(236, 253, 245);
  doc.roundedRect(x, y, w, 24, 6, 6, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(4, 120, 87);
  doc.text(title, x + 10, y + 16);
  body();
}
