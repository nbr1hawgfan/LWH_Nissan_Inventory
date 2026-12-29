/* NISSAN HUB - data for the Nissan inventory app 4.0 (question-first).
   Sign-in, sign-out and people stay on customer-app-v3; this uses the same sessions and only ever serves NISSAN.
   POST JSON { action, token, ... }
     live    every live unit            (nissan_app_live)   gzip bytes, or plain JSON with { plain: true }
     moves   every unit in or out, 90 days (nissan_app_moves) same
     scrap   15 months of scrap by month, 12 months by item (nissan_app_scrap)   plain JSON
     unit    { n: Control # }  what became of one unit, back to Aug 2023 (nissan_app_unit)
     me      { name, role }
     note    { kind: ask|miss|file|tag|scan, what }  recorded under the person's name (People > Recent activity)
   verify_jwt = false: it does its own PIN-session check, like customer-app-v3. */
import { createClient } from "npm:@supabase/supabase-js@2";

const C = "NISSAN", ALLOWED = ["https://nissan.logisticswarehouse.net", "https://nbr1hawgfan.github.io"];
const KINDS: Record<string, string> = { ask: "Asked: ", miss: "Asked, not understood: ", file: "Downloaded ", tag: "Printed ", scan: "Scanned " };
const URL_ = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(URL_, KEY, { auth: { persistSession: false } });

const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && ALLOWED.includes(origin) ? origin : ALLOWED[0], "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type", "Vary": "Origin", "Cache-Control": "no-store" });
const reply = (body: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });

async function sha256Hex(t: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function session(token: string) {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const { data } = await db.from("cust_app_sessions").select("expires_at, customer_code, cust_app_users!inner(name, role, active, customer_code)")
    .eq("token_hash", await sha256Hex(token)).maybeSingle();
  // deno-lint-ignore no-explicit-any
  const u = (data as any)?.cust_app_users;
  if (!data || !u?.active || data.customer_code !== C || u.customer_code !== C || new Date(data.expires_at) < new Date()) return null;
  return { name: u.name as string, role: u.role as string };
}

/* The answer is several MB, so it is passed straight through (never parsed here) and squeezed on the way. */
async function pass(fn: string, plain: boolean, origin: string | null) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: "{}" });
  if (!r.ok || !r.body) throw new Error(`${fn}: ${r.status} ${(await r.text()).slice(0, 300)}`);
  return plain ? new Response(r.body, { headers: { ...cors(origin), "Content-Type": "application/json" } })
    : new Response(r.body.pipeThrough(new CompressionStream("gzip")), { headers: { ...cors(origin), "Content-Type": "application/octet-stream" } });
}

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405, origin);
  try {
    const b = await req.json().catch(() => ({}));
    const s = await session(String(b.token ?? ""));
    if (!s) return reply({ error: "SESSION_EXPIRED" }, 401, origin);
    if (b.action === "live") return await pass("nissan_app_live", !!b.plain, origin);
    if (b.action === "moves") return await pass("nissan_app_moves", !!b.plain, origin);
    if (b.action === "scrap") {
      const { data, error } = await db.rpc("nissan_app_scrap");
      if (error) throw error;
      return reply(data, 200, origin);
    }
    if (b.action === "unit") {
      const n = String(b.n ?? "").trim();
      if (!/^\d{5,12}$/.test(n)) return reply({ unit: null }, 200, origin);
      const { data, error } = await db.rpc("nissan_app_unit", { p_control: Number(n) });
      if (error) throw error;
      return reply({ unit: data ?? null }, 200, origin);
    }
    if (b.action === "me") return reply(s, 200, origin);
    if (b.action === "note") {
      const k = KINDS[String(b.kind)], what = String(b.what ?? "").replace(/\s+/g, " ").trim().slice(0, 160);
      if (!k || !what) return reply({ error: "Nothing to record." }, 400, origin);
      const { error } = await db.from("cust_app_access_log").insert({ customer_code: C, user_name: s.name, action: k + what });
      if (error) throw error;
      return reply({ ok: true }, 200, origin);
    }
    return reply({ error: "Unknown action" }, 400, origin);
  } catch (e) {
    console.error(e);
    return reply({ error: "Something went wrong. Please try again." }, 500, origin);
  }
});
