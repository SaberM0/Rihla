import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Sparkles, Paperclip, Search, Loader2, Plus, FileText, Globe, X, AlertTriangle, ExternalLink } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useI18n } from "@/hooks/useI18n";
import { supabase } from "@/lib/supabase";
import { extractDocumentText } from "@/lib/documentParser";
import type { ChatMessage, ChatSession, ChatTurn } from "@/types";

const EDGE_URL = import.meta.env.VITE_SUPABASE_URL as string;

export default function AskAI() {
  const { profile, session } = useAuth();
  const { t, lang } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sessionId, setSessionId] = useState<string | null>(searchParams.get("session"));
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [attachedName, setAttachedName] = useState<string | null>(null);
  const [attachedText, setAttachedText] = useState<string | null>(null);
  const [parsingDoc, setParsingDoc] = useState(false);
  const [irtTheta, setIrtTheta] = useState<number>(0.0);
  const [showSearch, setShowSearch] = useState(false);
  const [searchResults, setSearchResults] = useState<{ title: string; url: string; snippet: string }[] | null>(null);
  const [searching, setSearching] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load session list
  useEffect(() => {
    if (!profile) return;
    supabase
      .from("chat_sessions")
      .select("*")
      .eq("user_id", profile.id)
      .order("updated_at", { ascending: false })
      .limit(20)
      .then(({ data }) => setSessions((data ?? []) as ChatSession[]));
  }, [profile]);

  // Load child's latest IRT theta estimate
  useEffect(() => {
    if (!profile) return;
    supabase
      .from("quizzes")
      .select("ability_estimate")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.ability_estimate !== undefined && data?.ability_estimate !== null) {
          setIrtTheta(Number(data.ability_estimate));
        }
      });
  }, [profile]);

  // Load messages when session changes
  useEffect(() => {
    if (!sessionId) { setMessages([]); return; }
    supabase
      .from("chat_messages")
      .select("*")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true })
      .then(({ data }) => setMessages((data ?? []) as ChatMessage[]));
  }, [sessionId]);

  // Auto scroll
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, streamingText]);

  const newSession = async (): Promise<string> => {
    if (!profile) throw new Error("no profile");
    const title = lang === "ar" ? "محادثة جديدة" : lang === "fr" ? "Nouvelle discussion" : "New chat";
    const { data, error } = await supabase
      .from("chat_sessions")
      .insert({ user_id: profile.id, title })
      .select("*")
      .maybeSingle();
    if (error || !data) throw new Error(error?.message ?? "session_failed");
    const newS = data as ChatSession;
    setSessions((prev) => [newS, ...prev]);
    setSessionId(newS.id);
    setSearchParams({ session: newS.id });
    return newS.id;
  };

  const selectSession = (id: string) => {
    setSessionId(id);
    setSearchParams({ session: id });
  };

  const persistMessage = async (sid: string, role: "user" | "assistant", content: string): Promise<void> => {
    await supabase.from("chat_messages").insert({ session_id: sid, role, content });
  };

  const handleSend = async () => {
    if (!input.trim() || streaming || !profile) return;
    setError(null);
    const userText = input.trim();
    setInput("");

    // Capture currently attached document context before clearing
    const docContextToSend = attachedText || undefined;

    // ensure a session exists
    let sid = sessionId;
    if (!sid) {
      try { sid = await newSession(); } catch (e) { setError(String((e as Error).message)); return; }
    }

    // optimistic user message
    const optimistic: ChatMessage = {
      id: `temp-${Date.now()}`,
      session_id: sid,
      role: "user",
      content: userText,
      moderated: true,
      flags: {},
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    await persistMessage(sid, "user", userText);

    // build history for the API (last 10 turns)
    const history: ChatTurn[] = messages.slice(-10).map((m) => ({ role: m.role === "system" ? "assistant" : m.role, content: m.content }));

    setStreaming(true);
    setStreamingText("");

    try {
      const res = await fetch(`${EDGE_URL}/functions/v1/ai-tutor`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token ?? ""}`,
          apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
        },
        body: JSON.stringify({
          message: userText,
          history,
          language: lang,
          gradeLevel: profile.grade_level ?? 3,
          theta: irtTheta,
          irtTheta: irtTheta,
          documentContext: docContextToSend,
          sessionId: sid,
        }),
      });

      // Non-streaming error, moderation block, or 429 rate limit
      const ct = res.headers.get("content-type") ?? "";
      if (!res.ok || !ct.includes("text/event-stream")) {
        const body = await res.json().catch(() => ({}));
        let msg = "request_failed";
        if (res.status === 429) {
          msg =
            lang === "ar"
              ? body?.message_ar ?? "أنت تتعلم بسرعة كبيرة! يرجى الانتظار دقيقة. ⏱️"
              : lang === "fr"
              ? body?.message_fr ?? "Tu apprends très vite ! Attends une minute s'il te plaît. ⏱️"
              : body?.message_en ?? "You are learning too fast! Please wait a minute. ⏱️";
        } else if (body?.message_ar && lang === "ar") {
          msg = body.message_ar;
        } else {
          msg = body?.message_en ?? body?.error ?? "request_failed";
        }
        setError(msg);
        setStreaming(false);
        return;
      }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let full = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const payload = trimmed.slice(5).trim();
          if (payload === "[DONE]") continue;
          try {
            const json = JSON.parse(payload);
            if (json.delta) { full += json.delta; setStreamingText(full); }
            if (json.error) { setError(json.error); }
          } catch { /* skip */ }
        }
      }

      if (full) {
        const assistantMsg: ChatMessage = {
          id: `temp-a-${Date.now()}`,
          session_id: sid,
          role: "assistant",
          content: full,
          moderated: true,
          flags: {},
          created_at: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
        await persistMessage(sid, "assistant", full);
        // update session title from first user message
        if (messages.length === 0) {
          await supabase.from("chat_sessions").update({ title: userText.slice(0, 40), updated_at: new Date().toISOString() }).eq("id", sid);
        }
      }
    } catch (e) {
      setError(String((e as Error).message));
    } finally {
      setStreaming(false);
      setStreamingText("");
      setAttachedName(null);
      setAttachedText(null);
    }
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachedName(file.name);
    setParsingDoc(true);
    setError(null);
    try {
      const extractedText = await extractDocumentText(file);
      setAttachedText(extractedText);
      if (!input) {
        setInput(
          lang === "ar"
            ? `لديّ هذا الملف بعنوان "${file.name}"، هل يمكنك مساعدتي في فهمه خطوة بخطوة؟`
            : lang === "fr"
            ? `J'ai ce fichier "${file.name}", peux-tu m'aider à le comprendre pas à pas ?`
            : `I have this file "${file.name}", can you guide me through it step-by-step?`
        );
      }
    } catch (err) {
      console.error("Document extraction error:", err);
      setError(lang === "ar" ? "تعذر قراءة المستند" : "Could not read document");
    } finally {
      setParsingDoc(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemoveAttachment = () => {
    setAttachedName(null);
    setAttachedText(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSearch = async () => {
    if (!input.trim()) {
      setError(lang === "ar" ? "اكتب سؤالاً أو كلمة بحث في الحقل أولاً" : "Please enter a question or search query first");
      return;
    }
    setError(null);
    setSearching(true);
    setShowSearch(true);
    setSearchResults(null);
    try {
      const res = await fetch(`${EDGE_URL}/functions/v1/safe-search`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token ?? ""}`,
          apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
        },
        body: JSON.stringify({ query: input.trim() }),
      });
      const data = await res.json();
      if (res.status === 429) {
        const rateMsg =
          lang === "ar"
            ? data?.message_ar ?? "أنت تبحث بسرعة كبيرة! يرجى الانتظار دقيقة. ⏱️"
            : lang === "fr"
            ? data?.message_fr ?? "Tu cherches très vite ! Attends une minute s'il te plaît. ⏱️"
            : data?.message_en ?? "You are searching too fast! Please wait a minute. ⏱️";
        setError(rateMsg);
        setSearchResults([]);
        return;
      }
      setSearchResults(data.results ?? []);
    } catch (e) {
      console.warn("Safe search failed:", e);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto h-[calc(100vh-2rem)] lg:h-[calc(100vh-4rem)] flex gap-4" dir={lang === "ar" ? "rtl" : "ltr"}>
      {/* Sessions list */}
      <div className="hidden md:flex flex-col w-60 bg-white rounded-2xl border border-slate-50 shadow-soft overflow-hidden">
        <div className="p-3 border-b border-slate-100">
          <button onClick={() => { setSessionId(null); setMessages([]); setSearchParams({}); }} className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl bg-primary-600 text-white font-semibold text-sm hover:bg-primary-700 transition">
            <Plus className="w-4 h-4" /> {t("newSession")}
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {sessions.length === 0 ? (
            <p className="text-slate-400 text-xs text-center p-4">{t("noSessions")}</p>
          ) : (
            sessions.map((s) => (
              <button
                key={s.id}
                onClick={() => selectSession(s.id)}
                className={`w-full text-start px-3 py-2.5 rounded-xl text-sm transition truncate block ${sessionId === s.id ? "bg-primary-50 text-primary-700 font-semibold" : "text-slate-600 hover:bg-slate-50"}`}
              >
                {s.title}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat pane */}
      <div className="flex-1 bg-white rounded-2xl border border-slate-50 shadow-soft flex flex-col overflow-hidden">
        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.length === 0 && !streaming && (
            <div className="h-full flex flex-col items-center justify-center text-center p-6">
              <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 3 }} className="w-16 h-16 rounded-3xl bg-gradient-to-br from-accent-400 to-accent-500 flex items-center justify-center mb-4">
                <Sparkles className="w-8 h-8 text-white" />
              </motion.div>
              <h3 className="text-lg font-extrabold text-slate-800 mb-1">{lang === "ar" ? "مرحباً! أنا رحلة" : "Hi! I'm Rihla"}</h3>
              <p className="text-slate-500 text-sm max-w-xs">{lang === "ar" ? "اسألني أي سؤال وسأساعدك لاكتشاف الإجابة بنفسك!" : "Ask me anything and I'll guide you to discover the answer!"}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-6 max-w-md w-full">
                {SUGGESTIONS[lang].map((s) => (
                  <button key={s} onClick={() => setInput(s)} className="text-start px-4 py-3 rounded-xl bg-white border border-slate-100 hover:border-primary-300 hover:shadow-soft text-sm text-slate-600 transition">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => (
            <Bubble key={m.id} role={m.role} content={m.content} lang={lang} />
          ))}

          {streaming && (
            <div className="flex gap-3">
              <Avatar />
              <div className="bg-white border border-slate-100 rounded-2xl rounded-ss-md px-4 py-3 max-w-[80%] shadow-soft">
                {streamingText ? (
                  <p className="text-slate-700 whitespace-pre-wrap text-sm leading-relaxed">{streamingText}<span className="inline-block w-1.5 h-4 bg-primary-500 ms-0.5 animate-pulse align-middle" /></p>
                ) : (
                  <div className="flex items-center gap-2 text-slate-400 text-sm">
                    <span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" />
                    <span className="ms-1">{t("thinking")}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-sm">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {error}
            </div>
          )}
        </div>

        {/* Safe search results drawer */}
        <AnimatePresence>
          {showSearch && (
            <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden border-t border-slate-100">
              <div className="p-4 bg-slate-50/50">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5"><Globe className="w-4 h-4 text-accent-500" /> {t("safeSearch")}</span>
                  <button onClick={() => setShowSearch(false)} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
                </div>
                {searching ? (
                  <div className="flex items-center gap-2 text-slate-400 text-sm py-4"><Loader2 className="w-4 h-4 animate-spin" /> {t("searching")}</div>
                ) : searchResults && searchResults.length > 0 ? (
                  <ul className="space-y-2 max-h-52 overflow-y-auto">
                    {searchResults.map((r, i) => (
                      <li key={i} className="p-3 rounded-xl bg-white border border-slate-100 hover:border-accent-300 hover:shadow-soft transition group">
                        <div className="flex items-start justify-between gap-2">
                          <a
                            href={r.url || (r as { link?: string }).link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block text-start flex-1"
                          >
                            <p className="text-xs font-bold text-slate-800 line-clamp-1 group-hover:text-primary-600 transition flex items-center gap-1.5">
                              <span>{r.title}</span>
                              <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-primary-600 flex-shrink-0" />
                            </p>
                            <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">{r.snippet}</p>
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setInput(
                                lang === "ar"
                                  ? `اشرح لي ما وجدته في هذا المصدر: "${r.title}"`
                                  : `Can you explain what this source covers: "${r.title}"?`
                              );
                              setShowSearch(false);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-accent-600 hover:bg-accent-50 transition flex-shrink-0"
                            title={lang === "ar" ? "اسأل رحلة عن هذا المصدر" : "Ask Rihla about this"}
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-400 text-sm py-2">{lang === "ar" ? "لا توجد نتائج" : "No results"}</p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* input */}
        <div className="p-4 border-t border-slate-100">
          {/* Document parsing indicator */}
          {parsingDoc && (
            <div className="mb-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-semibold animate-pulse">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
              <span>{lang === "ar" ? "جاري استخراج وقراءة نص المستند..." : "Parsing document text..."}</span>
            </div>
          )}

          {/* Attached document badge */}
          {attachedName && !parsingDoc && (
            <div className="mb-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary-50 text-primary-700 border border-primary-200 text-xs font-semibold">
              <FileText className="w-3.5 h-3.5 text-primary-600" />
              <span className="truncate max-w-xs">{attachedName}</span>
              {attachedText && (
                <span className="text-primary-500 font-normal">
                  ({attachedText.length} {lang === "ar" ? "حرف تم استخراجه" : "chars parsed"})
                </span>
              )}
              <button
                type="button"
                onClick={handleRemoveAttachment}
                className="hover:text-primary-900 ms-1 p-0.5 rounded hover:bg-primary-100 transition"
                title="Remove attachment"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-end gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,image/*,.txt,.md,.json"
              className="hidden"
              onChange={handleFile}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-3 rounded-xl text-slate-400 hover:text-primary-600 hover:bg-primary-50 transition"
              title={lang === "ar" ? "إرفاق مستند أو صورة" : "Attach document or image"}
            >
              <Paperclip className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleSearch}
              className="p-3 rounded-xl text-slate-400 hover:text-accent-600 hover:bg-accent-50 transition"
              title={t("safeSearch")}
            >
              <Search className="w-5 h-5" />
            </button>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
              placeholder={t("askPlaceholder")}
              rows={1}
              className="flex-1 resize-none px-4 py-3 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-primary-400 focus:border-primary-400 outline-none transition text-sm max-h-32"
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={!input.trim() || streaming || parsingDoc}
              className="p-3 rounded-xl bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-soft"
            >
              {streaming ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Avatar() {
  return (
    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center flex-shrink-0">
      <Sparkles className="w-4 h-4 text-white" />
    </div>
  );
}

function Bubble({ role, content, lang }: { role: string; content: string; lang: "ar" | "en" | "fr" }) {
  const isUser = role === "user";
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
      {isUser ? (
        <div className="w-8 h-8 rounded-xl bg-accent-400 flex items-center justify-center flex-shrink-0 text-white font-bold text-sm">
          {lang === "ar" ? "أ" : "U"}
        </div>
      ) : (
        <Avatar />
      )}
      <div className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
        isUser ? "bg-primary-600 text-white rounded-se-md" : "bg-white border border-slate-100 text-slate-700 rounded-ss-md shadow-soft"
      }`}>
        {content}
      </div>
    </motion.div>
  );
}

const SUGGESTIONS: Record<string, string[]> = {
  ar: [
    "ساعدني أفهم الكسور",
    "لماذا السماء زرقاء؟",
    "اشرح لي جدول الضرب لـ ٧",
  ],
  en: [
    "Help me understand fractions",
    "Why is the sky blue?",
    "Explain the 7 times table",
  ],
  fr: [
    "Aide-moi à comprendre les fractions",
    "Pourquoi le ciel est bleu ?",
    "Explique-moi la table de 7",
  ],
};
