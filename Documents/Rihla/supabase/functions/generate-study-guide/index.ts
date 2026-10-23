// Rihla — Study Guide generator edge function
// Compiles a chat session into key takeaways + topics and stores a study guide.
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY") ?? "";
const OPENAI_BASE_URL = Deno.env.get("OPENAI_BASE_URL") ?? "https://api.openai.com/v1";
const CHAT_MODEL = Deno.env.get("OPENAI_CHAT_MODEL") ?? "gpt-4o-mini";

interface GuideRequestBody {
  sessionId?: string;
  language?: "ar" | "en" | "fr";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? "",
    { global: { headers: { Authorization: authHeader } } }
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return new Response(JSON.stringify({ error: "unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  let body: GuideRequestBody;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "invalid_body" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const { sessionId, language = "ar" } = body;

  let transcript = "";
  let sessionTitle = language === "ar" ? "ملخص دراسي" : language === "fr" ? "Résumé de cours" : "Study Guide";

  if (sessionId) {
    const { data: session } = await supabase
      .from("chat_sessions")
      .select("id, title, user_id")
      .eq("id", sessionId)
      .maybeSingle();
    if (session && session.user_id === user.id) {
      sessionTitle = session.title;
      const { data: msgs } = await supabase
        .from("chat_messages")
        .select("role, content")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: true });
      transcript = (msgs ?? [])
        .map((m: { role: string; content: string }) => `${m.role}: ${m.content}`)
        .join("\n");
    }
  }

  if (!transcript) {
    return new Response(JSON.stringify({ error: "no_transcript" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const prompt = `أنت مساعد تعليمي. حلّل المحادثة التالية وأنشئ ملخصاً دراسياً.
You are an educational assistant. Analyze the following conversation and create a study guide.

أعد JSON فقط بالصيغة التالية (بدون نص إضافي):
{
  "title": "عنوان قصير للموضوع",
  "summary": "3-5 جمل تلخّص أهم النقاط التي تعلّمها الطالب",
  "topics": ["موضوع1", "موضوع2", "موضوع3"],
  "questions": ["سؤال مراجعة 1", "سؤال مراجعة 2", "سؤال مراجعة 3"]
}

المحادثة:
${transcript.slice(0, 8000)}`;

  let guide: { title: string; summary: string; topics: string[]; questions: string[] };

  if (OPENAI_API_KEY) {
    try {
      const res = await fetch(`${OPENAI_BASE_URL}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: CHAT_MODEL,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.4,
          response_format: { type: "json_object" },
        }),
      });
      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content ?? "{}";
      guide = JSON.parse(content);
    } catch {
      guide = { title: sessionTitle, summary: "", topics: [], questions: [] };
    }
  } else {
    // Offline fallback: derive a simple guide from the transcript.
    const userMsgs = transcript.split("\n").filter((l) => l.startsWith("user:"));
    guide = {
      title: sessionTitle,
      summary: language === "ar" ? "تم إنشاء هذا الملخص من محادثتك مع رحلة." : "Generated from your Rihla session.",
      topics: userMsgs.slice(0, 3).map((m) => m.replace("user:", "").trim().slice(0, 60)),
      questions: language === "ar" ? ["اذكر أهم شيء تعلّمته اليوم."] : ["Name the most important thing you learned today."],
    };
  }

  const { data: inserted, error } = await supabase
    .from("study_guides")
    .insert({
      user_id: user.id,
      session_id: sessionId ?? null,
      title: guide.title || sessionTitle,
      summary: guide.summary || "",
      topics: guide.topics ?? [],
    })
    .select("id, title, summary, topics, created_at")
    .maybeSingle();

  if (error || !inserted) {
    return new Response(JSON.stringify({ error: "insert_failed", detail: error?.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  return new Response(
    JSON.stringify({ guide: inserted, questions: guide.questions ?? [] }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
});
