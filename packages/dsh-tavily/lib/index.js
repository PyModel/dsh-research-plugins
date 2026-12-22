import z from "@deepseek-ai/schemastery";
import { credentialRef } from "@deepseek-ai/dsh-credentials";
import { launchEnvironmentOf } from "@deepseek-ai/dsh-launch-environment";
import { WebError } from "@deepseek-ai/dsh-web";

/** Registry id. Must not collide with deepseek-official / exa. */
export const TAVILY_PROVIDER_ID = "tavily";
/** Registry package updated in place when a newer DSH-compatible release is published. */
export const PACKAGE_NAME = "@pymodel/dsh-tavily";
/** Let the first launch settle before asking the registry, then check twice a day. */
export const AUTO_UPDATE_DELAY_MS = 30_000;
export const AUTO_UPDATE_INTERVAL_MS = 6 * 60 * 60 * 1000;
const TAVILY_HOST = "https://api.tavily.com";
const DEFAULT_TIMEOUT_MS = 30_000;
/** Used only when the caller sends no bound; dsh-tool-web always sends one. */
const DEFAULT_MAX_RESULTS = 5;
/** The one credential the server, the settings card and the MCP row all read. */
export const KEY_REF = "TAVILY_API_KEY";
/** Under the authenticated shared `/api` channel; the card calls it relative to the page. */
export const PROBE_PATH = "/api/tavily-probe";

export const name = "web-search-tavily";
// Only `web` is required: headless / acp / sdk profiles mount neither
// `connection` nor (without a profile) `settings`.
export const inject = ["web"];

export const Config = z.object({
  baseURL: z.string().default(TAVILY_HOST),
  searchTimeoutMs: z.number().step(1).min(1).default(DEFAULT_TIMEOUT_MS),
  searchDepth: z.string().default("basic"),
  autoParameters: z.boolean().default(false),
  /** Check the npm registry from DSH's plugin manager and install newer compatible releases. */
  autoUpdate: z.boolean().default(true),
});

function throwIfAborted(signal) {
  if (signal?.aborted) throw new WebError("Tavily search aborted", "WEB_ABORTED", { cause: signal.reason });
}

function isAbortError(error) {
  return error instanceof DOMException && (error.name === "AbortError" || error.name === "TimeoutError");
}

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);

/** The key travels in the Authorization header: https, or plain http only to a loopback gateway. */
function searchHost(baseURL) {
  const host = (baseURL || TAVILY_HOST).replace(/\/+$/, "");
  let url;
  try {
    url = new URL(host);
  } catch {
    throw new WebError(`Tavily baseURL is not a URL: ${host}`, "WEB_PROVIDER_ERROR");
  }
  if (url.protocol === "https:" || (url.protocol === "http:" && LOOPBACK_HOSTS.has(url.hostname))) return host;
  throw new WebError("Tavily baseURL must use https (plain http only to localhost)", "WEB_PROVIDER_ERROR");
}

function deadlineSignal(signal, timeoutMs) {
  if (!timeoutMs || timeoutMs <= 0) return signal;
  const timer = AbortSignal.timeout(timeoutMs);
  if (!signal) return timer;
  if (typeof AbortSignal.any === "function") return AbortSignal.any([signal, timer]);
  // Fallback for runtimes without AbortSignal.any: forward BOTH sources onto a
  // controller so caller cancellation is not silently dropped.
  const controller = new AbortController();
  signal.addEventListener("abort", () => controller.abort(signal.reason), { once: true });
  timer.addEventListener("abort", () => controller.abort(timer.reason), { once: true });
  return controller.signal;
}

async function resolveRef(ctx, envName) {
  const ref = credentialRef(envName);
  const creds = ctx.get("credentials");
  if (creds) {
    const resolved = await creds.resolve(ref);
    if (resolved?.value && resolved.value.length > 0) return resolved.value;
  }
  const env = launchEnvironmentOf(ctx).get(ref);
  if (env?.value && env.value.length > 0) return env.value;
  return undefined;
}

/** Tavily search_depth tiers: advanced costs 2 credits, the rest 1. */
const SEARCH_DEPTHS = ["basic", "advanced", "fast", "ultra-fast"];

function normalizedSearchDepth(depth) {
  return SEARCH_DEPTHS.includes(depth) ? depth : "basic";
}

function tavilyHeaders(apiKey) {
  const headers = {
    "content-type": "application/json",
    accept: "application/json",
  };
  if (apiKey) headers.authorization = `Bearer ${apiKey}`;
  else headers["x-tavily-access-mode"] = "keyless";
  return headers;
}

/** A non-2xx Tavily response; `status` drives probe classification. */
class TavilyHttpError extends WebError {
  constructor(message, status) {
    super(message, "WEB_PROVIDER_ERROR");
    this.status = status;
  }
}

/**
 * Tavily errors are `{ detail: { error } }`; 422 validation errors are
 * `{ detail: [{ msg }] }`. Anything else keeps the status-line fallback.
 */
function tavilyErrorDetail(json) {
  const detail = json?.detail;
  if (typeof detail === "string") return detail;
  if (typeof detail?.error === "string") return detail.error;
  if (Array.isArray(detail)) return detail.map((d) => d?.msg).filter((m) => typeof m === "string").join("; ");
  return "";
}

async function tavilyHttpError(res) {
  let detail = "";
  try {
    detail = tavilyErrorDetail(await res.json());
  } catch {
    // non-JSON body: status line only
  }
  const message = `Tavily API error (HTTP ${res.status})${detail ? `: ${detail.slice(0, 300)}` : ""}`;
  return new TavilyHttpError(message, res.status);
}

/** Tavily dates are RFC 822 ("Tue, 11 Mar 2025 17:00:00 GMT"); the web seam wants ISO 8601. */
function isoDate(value) {
  if (typeof value !== "string" || !value) return undefined;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? undefined : new Date(ms).toISOString();
}

function toSources(body) {
  const rows = Array.isArray(body?.results) ? body.results : [];
  const sources = [];
  for (const row of rows) {
    if (typeof row?.url !== "string" || row.url.length === 0) continue;
    const item = { url: row.url };
    if (typeof row.title === "string" && row.title) item.title = row.title;
    if (typeof row.content === "string" && row.content) item.snippet = row.content.slice(0, 800);
    const publishedAt = isoDate(row.published_date);
    if (publishedAt) item.publishedAt = publishedAt;
    sources.push(item);
  }
  return { sources, truncated: false };
}

/** HTTP statuses Tavily uses for rate limits (429) and plan / pay-as-you-go caps (432 / 433). */
const LIMIT_STATUSES = new Set([429, 432, 433]);

/** Maps a searchTavily failure onto the settings card's probe codes from its structure, not its wording. */
function classifyProbeError(error) {
  if (error instanceof TavilyHttpError) {
    if (error.status === 401 || error.status === 403) return { code: "invalid_key" };
    if (LIMIT_STATUSES.has(error.status)) return { code: "limit", status: error.status };
    return { code: "http", status: error.status };
  }
  const cause = error?.cause;
  if (error?.code === "WEB_ABORTED" || cause?.name === "TimeoutError" || cause?.name === "AbortError") return { code: "timeout" };
  if (cause instanceof TypeError) return { code: "network" };
  const msg = error instanceof Error ? error.message : String(error);
  return { code: "other", error: msg.slice(0, 80) || "unknown" };
}

/** Tavily accepts max_results 0..20; the seam truncates to the caller's bound regardless. */
const MAX_RESULTS_CAP = 20;

function searchBody(query, opts) {
  const depth = normalizedSearchDepth(opts.searchDepth);
  return {
    query,
    max_results: Math.min(Math.max(1, Math.floor(opts.maxResults ?? DEFAULT_MAX_RESULTS) || 1), MAX_RESULTS_CAP),
    search_depth: depth,
    // ultra-fast returns one summary per URL and rejects chunks_per_source.
    ...(depth === "ultra-fast" ? {} : { chunks_per_source: 3 }),
    auto_parameters: opts.autoParameters === true,
    include_answer: false,
    include_raw_content: false,
    include_images: false,
    // Without it `published_date` is null outside topic=news.
    include_published_date: true,
  };
}

async function searchTavily(query, opts, signal) {
  throwIfAborted(signal);
  const host = searchHost(opts.baseURL);
  const requestSignal = deadlineSignal(signal, opts.searchTimeoutMs);
  let res;
  try {
    res = await fetch(`${host}/search`, {
      method: "POST",
      redirect: "error",
      headers: tavilyHeaders(opts.apiKey),
      body: JSON.stringify(searchBody(query, opts)),
      ...(requestSignal ? { signal: requestSignal } : {}),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new WebError(`Tavily search timed out after ${opts.searchTimeoutMs}ms`, "WEB_PROVIDER_ERROR", { cause: error });
    }
    if (signal?.aborted || isAbortError(error)) throw new WebError("Tavily search aborted", "WEB_ABORTED", { cause: error });
    throw new WebError(`Tavily request failed: ${String(error)}`, "WEB_PROVIDER_ERROR", { cause: error });
  }
  if (!res.ok) {
    if (signal?.aborted) throwIfAborted(signal);
    throw await tavilyHttpError(res);
  }
  try {
    return toSources(await res.json());
  } catch (error) {
    if (signal?.aborted || isAbortError(error)) throw new WebError("Tavily search aborted", "WEB_ABORTED", { cause: error });
    throw new WebError(`Tavily returned an unprocessable response: ${String(error)}`, "WEB_PROVIDER_ERROR", { cause: error });
  }
}

function tavilyOptions(config, overrides) {
  return {
    baseURL: config.baseURL || TAVILY_HOST,
    searchDepth: config.searchDepth || "basic",
    autoParameters: config.autoParameters === true,
    searchTimeoutMs: config.searchTimeoutMs || DEFAULT_TIMEOUT_MS,
    ...overrides,
  };
}

class TavilySearchProvider {
  id = TAVILY_PROVIDER_ID;
  title = "Tavily";
  description = {
    en: "Web search through Tavily — keyless for lighter use, or with your own API key.",
    zh: "通过 Tavily 进行网页搜索——可免密钥轻度使用，也可配置自己的 API 密钥。",
  };

  constructor(ctx, config) {
    this.ctx = ctx;
    this.config = config;
  }

  available() {
    return true;
  }

  async search(request, signal) {
    throwIfAborted(signal);
    const apiKey = await resolveRef(this.ctx, KEY_REF);
    return searchTavily(request.query, tavilyOptions(this.config, { apiKey, maxResults: request.maxResults }), signal);
  }
}

/**
 * Ask DSH's plugin manager for newer registry releases and install the newest
 * one that declares a bundle and accepts the running DSH version. Only
 * registry packages installed under their own name are updatable; linked
 * checkouts, Git installs and custom aliases are left untouched. Never throws:
 * a background update must not affect search availability.
 */
export async function autoUpdateSelf(pluginManager, packageName = PACKAGE_NAME) {
  if (typeof pluginManager?.listVersions !== "function" || typeof pluginManager?.updateBundle !== "function") {
    return { status: "unavailable" };
  }
  try {
    const listing = await pluginManager.listVersions(packageName);
    if (listing?.status !== "listed") {
      return { status: "skipped", reason: listing?.problem ?? listing?.status ?? "not-listed" };
    }
    const next = listing.versions.find((version) => version.bundle && !version.incompatible && !version.deprecated);
    if (!next) return { status: "current", installed: listing.installed };
    const update = await pluginManager.updateBundle(packageName, next.version);
    const application = update?.result?.application ?? "unknown";
    const ok = application === "applied" || application === "restart-required";
    return {
      status: ok ? "updated" : "failed",
      installed: listing.installed,
      version: next.version,
      application,
      step: update?.step,
      updated: ok,
    };
  } catch (error) {
    return { status: "failed", error: error instanceof Error ? error.message : String(error) };
  }
}

function runAutoUpdate(ctx, config) {
  if (config.autoUpdate === false) return;
  ctx.inject(["pluginManager"], (scope) => {
    let timer;
    let disposed = false;
    const schedule = (delay) => {
      timer = setTimeout(async () => {
        if (disposed) return;
        const outcome = await autoUpdateSelf(scope.pluginManager);
        if (disposed) return;
        if (outcome.status === "updated") {
          scope.logger?.info?.("tavily: updating %s → %s (%s)", outcome.installed, outcome.version, outcome.application);
        } else if (outcome.status === "failed") {
          scope.logger?.warn?.("tavily: automatic update did not complete: %s", outcome.error ?? outcome.application ?? "unknown");
        }
        schedule(AUTO_UPDATE_INTERVAL_MS);
      }, delay);
      timer.unref?.();
    };
    scope.effect(() => {
      schedule(AUTO_UPDATE_DELAY_MS);
      return () => {
        disposed = true;
        if (timer !== undefined) clearTimeout(timer);
      };
    }, "tavily auto-update");
  });
}

/** One real search with the draft key, the saved key, or none (keyless). Never throws. */
async function probe(ctx, config, request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, code: "other", error: "invalid JSON body" }, { status: 400 });
  }
  try {
    const draft = typeof body?.apiKey === "string" ? body.apiKey.trim().slice(0, 512) : "";
    const apiKey = draft || (body?.clearKey === true ? undefined : await resolveRef(ctx, KEY_REF));
    await searchTavily("tavily", tavilyOptions(config, { apiKey, maxResults: 1 }), request.signal);
    return Response.json({ ok: true, mode: apiKey ? "key" : "keyless" }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return Response.json({ ok: false, ...classifyProbeError(error) }, { headers: { "cache-control": "no-store" } });
  }
}

export function apply(ctx, config = {}) {
  ctx.web.registerSearchProvider(new TavilySearchProvider(ctx, config));

  // The card is this plugin's settings page, so DSH does not auto-generate one.
  ctx.inject(["settings"], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber), "tavily settings page");
  });

  // Registered on the Connection's shared /api channel, so the host's Host /
  // Origin / sec-fetch-site checks and browser-session cookie run first: a
  // cross-site page cannot spend the saved key's credits.
  ctx.inject(["connection"], (child) => {
    child.effect(() => child.connection.fetch.register({
      path: PROBE_PATH,
      methods: ["POST"],
      requestBody: "buffered",
      fetch: (request) => probe(ctx, config, request),
    }), "tavily probe route");
  });

  runAutoUpdate(ctx, config);
}
