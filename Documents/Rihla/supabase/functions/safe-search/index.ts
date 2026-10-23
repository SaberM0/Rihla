// Rihla — Safe web retrieval edge function
// Proxies child-safe search via Google Programmable Search Engine API with safe=active,
// rate limiting (20 req/min), and an educational fallback allowlist.
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const GOOGLE_API_KEY = Deno.env.get("GOOGLE_SAFE_SEARCH_API_KEY") ?? "";
const GOOGLE_CX = Deno.env.get("GOOGLE_SAFE_SEARCH_CX") ?? "";

const EDUCATIONAL_DOMAINS = [
  "wikipedia.org",
  "britannica.com",
  "khanacademy.org",
  "nationalgeographic.com",
  "kids.britannica.com",
  "sciencedaily.com",
  "nasa.gov",
];

interface SearchResultItem {
  title: string;
  link: string;
  url: string;
  snippet: string;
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

  // Rate Limiting: 20 searches / minute per authenticated user
  if (user) {
    try {
      const { data: allowed, error: rpcErr } = await supabase.rpc("check_rate_limit", {
        p_user_id: user.id,
        p_endpoint: "safe-search",
        p_max_requests: 20,
        p_window_seconds: 60,
      });

      if (!rpcErr && allowed === false) {
        return new Response(
          JSON.stringify({
            error: "rate_limited",
            message_ar: "أنت تبحث بسرعة كبيرة! يرجى الانتظار دقيقة. ⏱️",
            message_en: "You are searching too fast! Please wait a minute. ⏱️",
            message_fr: "Tu cherches très vite ! Attends une minute s'il te plaît. ⏱️",
          }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
    } catch (err) {
      console.warn("Rate limit check error in safe-search:", err);
    }
  }

  let body: { query?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "invalid_body" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const query = (body.query ?? "").trim();
  if (!query) {
    return new Response(JSON.stringify({ error: "missing_query" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // 1. If Google Custom Search Engine is configured, execute strict safe search
  if (GOOGLE_API_KEY && GOOGLE_CX) {
    try {
      const endpoint = new URL("https://www.googleapis.com/customsearch/v1");
      endpoint.searchParams.set("key", GOOGLE_API_KEY);
      endpoint.searchParams.set("cx", GOOGLE_CX);
      endpoint.searchParams.set("q", query);
      endpoint.searchParams.set("num", "5");
      endpoint.searchParams.set("safe", "active"); // Strictly enforce child-safe filter

      const res = await fetch(endpoint.toString());
      if (res.ok) {
        const data = await res.json();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const results: SearchResultItem[] = (data.items ?? []).map((item: any) => ({
          title: item.title ?? "",
          link: item.link ?? "",
          url: item.link ?? "",
          snippet: item.snippet ?? "",
        }));

        return new Response(JSON.stringify({ results, source: "google_safe_search" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } else {
        const errText = await res.text().catch(() => "");
        console.warn("Google Programmable Search failed (status: " + res.status + "), using educational fallback:", errText);
      }
    } catch (err) {
      console.warn("Google Search network error, falling back to vetted links:", err);
    }
  }

  // 2. Graceful fallback: return safe curated educational references for the query
  const safeQuery = query.replace(/[^a-zA-Z0-9أ-ي\s]/g, "").trim().slice(0, 60);
  const fallbackResults: SearchResultItem[] = EDUCATIONAL_DOMAINS.slice(0, 4).map((domain) => ({
    title: `${safeQuery} — ${domain}`,
    link: `https://www.${domain}/search?q=${encodeURIComponent(safeQuery)}`,
    url: `https://www.${domain}/search?q=${encodeURIComponent(safeQuery)}`,
    snippet: `مصدر تعليمي آمن من ${domain} حول: ${safeQuery}`,
  }));

  return new Response(JSON.stringify({ results: fallbackResults, fallback: true }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
