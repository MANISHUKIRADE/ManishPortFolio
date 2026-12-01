import Anthropic from "@anthropic-ai/sdk";
import { DurableObject } from "cloudflare:workers";
import { SYSTEM_PROMPT } from "./profile";

export interface Env {
  ANTHROPIC_API_KEY: string;
  TURNSTILE_SECRET?: string;
  MODEL: string;
  ALLOWED_ORIGINS: string;
  DAILY_IP_LIMIT: string;
  DAILY_GLOBAL_LIMIT: string;
  MINUTE_LIMITER: RateLimit;
  QUOTA: DurableObjectNamespace<Quota>;
}

const MAX_BODY_BYTES = 32_000;
const MAX_USER_CHARS = 1_000;
const MAX_ASSISTANT_CHARS = 4_000;
const MAX_MESSAGES = 20; // about 10 turns
const MAX_OUTPUT_TOKENS = 1_500;

type QuotaResult = "ok" | "ip" | "global";

/** Daily counters: one per visitor and one for everybody. Resets when the UTC day changes. */
export class Quota extends DurableObject<Env> {
  async take(visitor: string, day: string, ipLimit: number, globalLimit: number): Promise<QuotaResult> {
    const storage = this.ctx.storage;
    if ((await storage.get<string>("day")) !== day) {
      await storage.deleteAll();
      await storage.put("day", day);
    }
    const total = (await storage.get<number>("total")) ?? 0;
    if (total >= globalLimit) return "global";
    const key = `v:${visitor}`;
    const mine = (await storage.get<number>(key)) ?? 0;
    if (mine >= ipLimit) return "ip";
    await storage.put({ total: total + 1, [key]: mine + 1 });
    return "ok";
  }
}

function corsHeaders(origin: string): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(status: number, error: string, origin?: string): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...(origin ? corsHeaders(origin) : {}),
    },
  });
}

/** Returns clean, capped messages, or null when the payload is not acceptable. */
function parseMessages(raw: unknown): Anthropic.Beta.BetaMessageParam[] | null {
  if (!raw || typeof raw !== "object") return null;
  const list = (raw as { messages?: unknown }).messages;
  if (!Array.isArray(list) || list.length === 0 || list.length > 60) return null;

  const clean: Anthropic.Beta.BetaMessageParam[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") return null;
    const { role, content } = item as { role?: unknown; content?: unknown };
    if (role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string") return null;
    const text = content.trim();
    if (!text) continue;
    if (role === "user" && text.length > MAX_USER_CHARS) return null;
    clean.push({
      role,
      content: role === "assistant" ? text.slice(0, MAX_ASSISTANT_CHARS) : text,
    });
  }

  let recent = clean.slice(-MAX_MESSAGES);
  while (recent.length && recent[0].role !== "user") recent = recent.slice(1);
  if (!recent.length || recent[recent.length - 1].role !== "user") return null;
  return recent;
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function turnstileOk(secret: string, token: unknown, ip: string): Promise<boolean> {
  if (typeof token !== "string" || !token || token.length > 2_048) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

const BUSY = "Sorry, the assistant is unavailable right now. Please try again in a little while.";
const DECLINED = "Sorry, I can't help with that. I can answer questions about Manish's experience and projects.";

function streamReply(env: Env, messages: Anthropic.Beta.BetaMessageParam[]): ReadableStream<Uint8Array> {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 60_000 });
  const model = env.MODEL || "claude-opus-5-5";
  // Haiku has no server-side refusal fallback, so only ask for it on the larger models.
  const withFallback = !model.includes("haiku");

  const upstream = client.beta.messages.stream({
    model,
    max_tokens: MAX_OUTPUT_TOKENS,
    output_config: { effort: "low" },
    system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
    messages,
    ...(withFallback
      ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
      : {}),
  });

  const encoder = new TextEncoder();
  const frame = (content: string) => encoder.encode(`data: ${JSON.stringify({ content })}\n\n`);

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let sentText = false;
      try {
        for await (const event of upstream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            sentText = true;
            controller.enqueue(frame(event.delta.text));
          }
        }
        const final = await upstream.finalMessage();
        if (final.stop_reason === "refusal" && !sentText) controller.enqueue(frame(DECLINED));
      } catch (error) {
        // Details stay in the Worker logs; the visitor only sees a generic message.
        if (error instanceof Anthropic.APIUserAbortError) {
          return;
        } else if (error instanceof Anthropic.AuthenticationError) {
          console.error("chat: API key rejected");
        } else if (error instanceof Anthropic.RateLimitError) {
          console.error("chat: upstream rate limit");
        } else if (error instanceof Anthropic.APIError) {
          console.error(`chat: upstream error ${error.status}`);
        } else {
          console.error("chat: unexpected error");
        }
        controller.enqueue(frame(sentText ? "\n\n(The reply was cut short. Please try again.)" : BUSY));
      } finally {
        try {
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        } catch {
          // The visitor already disconnected.
        }
      }
    },
    cancel() {
      upstream.abort();
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== "/api/chat") return json(404, "Not found");

    const allowed = env.ALLOWED_ORIGINS.split(",").map((o) => o.trim()).filter(Boolean);
    const origin = request.headers.get("Origin") ?? "";
    if (!allowed.includes(origin)) return json(403, "Forbidden");

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(origin) });
    if (request.method !== "POST") return json(405, "Method not allowed", origin);
    if (!(request.headers.get("Content-Type") ?? "").includes("application/json")) {
      return json(415, "Unsupported content type", origin);
    }
    if (Number(request.headers.get("Content-Length") ?? "0") > MAX_BODY_BYTES) {
      return json(413, "Message too large", origin);
    }

    const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
    const burst = await env.MINUTE_LIMITER.limit({ key: ip });
    if (!burst.success) return json(429, "Too many messages. Please wait a minute.", origin);

    const bodyText = await request.text();
    if (bodyText.length > MAX_BODY_BYTES) return json(413, "Message too large", origin);
    let body: unknown;
    try {
      body = JSON.parse(bodyText);
    } catch {
      return json(400, "Invalid request", origin);
    }
    const messages = parseMessages(body);
    if (!messages) return json(400, "Invalid request", origin);

    if (env.TURNSTILE_SECRET) {
      const token = (body as { turnstileToken?: unknown }).turnstileToken;
      if (!(await turnstileOk(env.TURNSTILE_SECRET, token, ip))) return json(403, "Verification failed", origin);
    }

    if (!env.ANTHROPIC_API_KEY) {
      console.error("chat: ANTHROPIC_API_KEY is not set");
      return json(503, "The assistant is not available right now.", origin);
    }

    const day = new Date().toISOString().slice(0, 10);
    const visitor = await sha256(`${day}:${ip}`);
    const quota = await env.QUOTA.get(env.QUOTA.idFromName("global")).take(
      visitor,
      day,
      Number(env.DAILY_IP_LIMIT) || 30,
      Number(env.DAILY_GLOBAL_LIMIT) || 200,
    );
    if (quota === "ip") return json(429, "You have reached today's message limit.", origin);
    if (quota === "global") return json(429, "The assistant has reached today's limit. Please try again tomorrow.", origin);

    return new Response(streamReply(env, messages), {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        ...corsHeaders(origin),
      },
    });
  },
} satisfies ExportedHandler<Env>;
