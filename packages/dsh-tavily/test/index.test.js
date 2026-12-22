import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createLaunchEnvironmentSnapshot } from "@deepseek-ai/dsh-launch-environment";
import {
  AUTO_UPDATE_DELAY_MS,
  AUTO_UPDATE_INTERVAL_MS,
  Config,
  KEY_REF,
  PACKAGE_NAME,
  apply,
  autoUpdateSelf,
  inject,
} from "../lib/index.js";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

// A host context shaped like DSH's. The launch environment is an explicit empty
// snapshot so real TAVILY_API_KEY / DEEPSEEK_API_KEY in process.env never leak in.
// `services` lists what the profile mounts: ctx.inject(deps, fn) runs fn only
// when every dep is present, as Cordis does for optional children.
function host({ creds = {}, services = ["settings", "connection"], pluginManager, config = {} } = {}) {
  const seen = { providers: [], routes: [], effects: [], settings: [], injected: [], disposed: 0 };
  const launchEnvironment = createLaunchEnvironmentSnapshot([{ source: "process", values: {} }]);
  const ctx = {
    fiber: "plugin-fiber",
    get: (name) => {
      if (name === "credentials") return { resolve: async (ref) => ({ value: creds[ref] }) };
      if (name === "launchEnvironment") return launchEnvironment;
      if (name === "pluginManager") return pluginManager;
      return undefined;
    },
    web: { registerSearchProvider: (provider) => seen.providers.push(provider) },
    ...(pluginManager ? { pluginManager } : {}),
    effect: (fn, label) => seen.effects.push({ label, result: fn() }),
    inject: (deps, fn) => {
      seen.injected.push(deps);
      if (deps.every((name) => services.includes(name) || (name === "pluginManager" && pluginManager))) fn(ctx);
    },
  };
  if (services.includes("connection")) {
    ctx.connection = {
      fetch: {
        register: (route) => {
          seen.routes.push(route);
          return () => seen.disposed++;
        },
      },
    };
  }
  if (services.includes("settings")) {
    ctx.settings = { configure: (...args) => { seen.settings.push(["configure", ...args]); return () => {}; } };
  }
  apply(ctx, config);
  return seen;
}

let fetches;
let reply;
const realFetch = globalThis.fetch;
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
beforeEach(() => {
  fetches = [];
  reply = () => json(200, { results: [{ url: "https://example.com", title: "Example", content: "text" }, { title: "no url" }] });
  globalThis.fetch = async (url, init) => {
    fetches.push({ url: String(url), headers: init?.headers ?? {}, body: init?.body ? JSON.parse(init.body) : undefined });
    return reply();
  };
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

const tavilyCalls = () => fetches.filter((f) => f.url.startsWith("https://api.tavily.com/"));

describe("apply()", () => {
  it("loads in a headless profile with neither connection nor settings", () => {
    assert.deepEqual(inject, ["web"]);
    const seen = host({ services: [] });
    assert.equal(seen.providers.length, 1);
    assert.equal(seen.providers[0].id, "tavily");
    assert.equal(seen.providers[0].title, "Tavily");
    assert.ok(seen.providers[0].description.en);
    assert.ok(seen.providers[0].description.zh);
    assert.equal(seen.routes.length, 0);
  });

  it("tells DSH settings that the plugin ships its own page", () => {
    const seen = host();
    assert.deepEqual(seen.settings[0], ["configure", { auto: false }, "plugin-fiber"]);
    assert.match(seen.effects.find((effect) => effect.label === "tavily settings page").result.constructor.name, /^Function$/);
  });

  it("enables automatic updates by default", () => {
    assert.equal(Config({}).autoUpdate, true);
    const seen = host();
    assert.ok(seen.injected.some((deps) => deps.includes("pluginManager")));
  });

  it("does not ask for the plugin manager when automatic updates are disabled", () => {
    const seen = host({ config: { autoUpdate: false } });
    assert.ok(!seen.injected.some((deps) => deps.includes("pluginManager")));
  });

  it("registers the probe on the authenticated /api channel, released on reload", () => {
    const seen = host();
    assert.deepEqual(
      { path: seen.routes[0].path, methods: seen.routes[0].methods },
      { path: "/api/tavily-probe", methods: ["POST"] },
    );
    const effect = seen.effects.find((e) => e.label === "tavily probe route");
    effect.result();
    assert.equal(seen.disposed, 1);
  });
});

describe("search provider", () => {
  it("searches Tavily keyless without a key", async () => {
    const [provider] = host().providers;
    const { sources } = await provider.search({ query: "q" });
    const [call] = tavilyCalls();
    assert.equal(call.url, "https://api.tavily.com/search");
    assert.equal(call.headers["x-tavily-access-mode"], "keyless");
    assert.equal(call.headers.authorization, undefined);
    assert.deepEqual(sources.map((s) => s.url), ["https://example.com"]);
  });

  it("sends the saved key as a Bearer token", async () => {
    const [provider] = host({ creds: { [KEY_REF]: "tvly-test" } }).providers;
    await provider.search({ query: "q" });
    const [call] = tavilyCalls();
    assert.equal(call.headers.authorization, "Bearer tvly-test");
    assert.equal(call.headers["x-tavily-access-mode"], undefined);
  });

  it("refuses a plain-http baseURL that is not loopback", async () => {
    const refused = host({ config: { baseURL: "http://evil.example" } });
    await assert.rejects(refused.providers[0].search({ query: "q" }), /must use https/);
    const local = host({ config: { baseURL: "http://127.0.0.1:8787/tavily" } });
    await local.providers[0].search({ query: "q" });
    assert.equal(fetches[0].url, "http://127.0.0.1:8787/tavily/search");
  });
});

describe("Tavily request and response mapping", () => {
  const enabled = () => host().providers[0];

  it("converts RFC 822 published dates to the ISO 8601 the web seam expects", async () => {
    reply = () => json(200, { results: [{ url: "https://a.example", published_date: "Tue, 11 Mar 2025 17:00:00 GMT" }, { url: "https://b.example", published_date: "not a date" }] });
    const { sources } = await enabled().search({ query: "q" });
    assert.equal(sources[0].publishedAt, "2025-03-11T17:00:00.000Z");
    assert.equal(sources[1].publishedAt, undefined);
    assert.equal(tavilyCalls()[0].body.include_published_date, true);
  });

  it("clamps the caller's maxResults to Tavily's 1..20", async () => {
    await enabled().search({ query: "q", maxResults: 50 });
    assert.equal(tavilyCalls()[0].body.max_results, 20);
  });

  it("omits chunks_per_source for ultra-fast, which rejects it", async () => {
    await host({ config: { searchDepth: "ultra-fast" } }).providers[0].search({ query: "q" });
    await host({ config: { searchDepth: "bogus" } }).providers[0].search({ query: "q" });
    assert.equal(fetches[0].body.search_depth, "ultra-fast");
    assert.equal("chunks_per_source" in fetches[0].body, false);
    assert.deepEqual([fetches[1].body.search_depth, fetches[1].body.chunks_per_source], ["basic", 3]);
  });

  it("joins 422 validation messages from Tavily's detail array", async () => {
    reply = () => json(422, { detail: [{ msg: "max_results must be <= 20" }, { msg: "query required" }] });
    await assert.rejects(enabled().search({ query: "q" }), /HTTP 422\): max_results must be <= 20; query required/);
  });

  it("surfaces Tavily's { detail: { error } } message with the status", async () => {
    reply = () => json(432, { detail: { error: "This request exceeds your plan's set usage limit." } });
    await assert.rejects(enabled().search({ query: "q" }), (error) => {
      assert.equal(error.code, "WEB_PROVIDER_ERROR");
      assert.equal(error.status, 432);
      assert.match(error.message, /HTTP 432.*usage limit/);
      return true;
    });
  });
});

async function probe(body = {}) {
  const [route] = host().routes;
  const response = await route.fetch(new Request("http://127.0.0.1/api/tavily-probe", { method: "POST", body: JSON.stringify(body) }));
  return response.json();
}

describe("probe classification", () => {
  it("maps 401 to invalid_key", async () => {
    reply = () => json(401, { detail: { error: "Unauthorized: missing or invalid API key." } });
    assert.deepEqual(await probe({ apiKey: "tvly-bad" }), { ok: false, code: "invalid_key" });
  });

  for (const status of [429, 432, 433]) {
    it(`maps ${status} to limit`, async () => {
      reply = () => json(status, { detail: { error: "limit" } });
      assert.deepEqual(await probe(), { ok: false, code: "limit", status });
    });
  }

  it("maps a fetch failure to network", async () => {
    reply = () => { throw new TypeError("fetch failed"); };
    assert.deepEqual(await probe(), { ok: false, code: "network" });
  });

  it("maps the search deadline to timeout", async () => {
    globalThis.fetch = (_url, init) => new Promise((_resolve, reject) => {
      init.signal.addEventListener("abort", () => reject(init.signal.reason), { once: true });
    });
    const [route] = host({ config: { searchTimeoutMs: 5 } }).routes;
    const response = await route.fetch(new Request("http://127.0.0.1/api/tavily-probe", { method: "POST", body: "{}" }));
    assert.deepEqual(await response.json(), { ok: false, code: "timeout" });
  });
});

describe("probe key selection", () => {
  const routeWithSavedKey = () => host({ creds: { TAVILY_API_KEY: "tvly-saved" } }).routes[0];
  const call = (route, body) => route.fetch(new Request("http://127.0.0.1/api/tavily-probe", { method: "POST", body: JSON.stringify(body) })).then((r) => r.json());

  it("tests the saved key when no draft is sent", async () => {
    assert.deepEqual(await call(routeWithSavedKey(), {}), { ok: true, mode: "key" });
    assert.equal(tavilyCalls()[0].headers.authorization, "Bearer tvly-saved");
  });

  it("tests a draft key in place of the saved one", async () => {
    await call(routeWithSavedKey(), { apiKey: " tvly-draft " });
    assert.equal(tavilyCalls()[0].headers.authorization, "Bearer tvly-draft");
  });

  it("tests keyless when the card has staged clearing the key", async () => {
    assert.deepEqual(await call(routeWithSavedKey(), { clearKey: true }), { ok: true, mode: "keyless" });
    assert.equal(tavilyCalls()[0].headers["x-tavily-access-mode"], "keyless");
  });
});

describe("probe route", () => {
  it("reports keyless mode when no key is saved", async () => {
    assert.deepEqual(await probe(), { ok: true, mode: "keyless" });
  });

  it("rejects a body that is not JSON", async () => {
    const [route] = host().routes;
    const response = await route.fetch(new Request("http://127.0.0.1/api/tavily-probe", { method: "POST", body: "nope" }));
    assert.equal(response.status, 400);
  });
});

describe("host compatibility", () => {
  it("targets DSH 0.3 without removed client packages", async () => {
    const pkg = JSON.parse(await read("../package.json"));
    assert.equal(pkg.engines.dsh, ">=0.3.0-rc.4 <0.4.0-0");
    assert.ok(!/dsh-client-(runtime|connection|store)/.test(JSON.stringify(pkg.dsh.client.inject)));
    assert.ok(pkg.dsh.client.inject.includes("@deepseek-ai/dsh-client-ui-plugin-manager"));
  });

  it("renders the settings card only in the current bundle-config slot", async () => {
    const client = await read("../lib/client.js");
    assert.doesNotMatch(client, /settings\.plugin\.item|dsh-client-runtime/);
    assert.match(client, /"plugins\.bundle\.config"/);
  });

  it("keeps dsh-base's fetchProvider in the web override", async () => {
    // An id override replaces `config` wholesale; dropping fetchProvider breaks web fetch.
    assert.match(await read("../cordis.patch.yml"), /- id: web\n\s+config:\n(?:\s+.*\n)*?\s+fetchProvider: http/);
  });
});

describe("automatic updates", () => {
  const listing = (versions) => ({ status: "listed", installed: "0.5.0", registry: "https://registry.npmjs.org", attempts: [], versions, omitted: 0 });
  const version = (value, extra = {}) => ({ version: value, tags: [], prerelease: false, bundle: true, ...extra });

  it("installs the newest bundle that accepts the running DSH", async () => {
    const calls = [];
    const manager = {
      async listVersions(name) {
        calls.push(["list", name]);
        return listing([
          version("0.8.0", { incompatible: { reason: "needs newer DSH" } }),
          version("0.7.0", { deprecated: "broken release" }),
          version("0.6.0", { bundle: false }),
          version("0.5.2", { tags: ["latest"] }),
          version("0.5.1"),
        ]);
      },
      async updateBundle(name, target) {
        calls.push(["update", name, target]);
        return { from: "0.5.0", to: target, step: "install", result: { application: "applied" } };
      },
    };
    assert.deepEqual(await autoUpdateSelf(manager), {
      status: "updated", installed: "0.5.0", version: "0.5.2", application: "applied", step: "install", updated: true,
    });
    assert.deepEqual(calls, [["list", PACKAGE_NAME], ["update", PACKAGE_NAME, "0.5.2"]]);
    assert.equal(AUTO_UPDATE_DELAY_MS, 30_000);
    assert.equal(AUTO_UPDATE_INTERVAL_MS, 6 * 60 * 60 * 1000);
  });

  it("leaves linked, Git and aliased installs untouched", async () => {
    let updates = 0;
    const manager = {
      async listVersions() { return { status: "refused", problem: "not-updatable", reason: "linked", attempts: [] }; },
      async updateBundle() { updates++; },
    };
    assert.deepEqual(await autoUpdateSelf(manager), { status: "skipped", reason: "not-updatable" });
    assert.equal(updates, 0);
  });

  it("does nothing when there is no installable newer version", async () => {
    let updates = 0;
    const manager = {
      async listVersions() { return listing([version("0.6.0", { incompatible: {} }), version("0.5.1", { deprecated: "old" })]); },
      async updateBundle() { updates++; },
    };
    assert.deepEqual(await autoUpdateSelf(manager), { status: "current", installed: "0.5.0" });
    assert.equal(updates, 0);
  });

  it("reports failed installs and caught errors without throwing", async () => {
    const failedManager = {
      async listVersions() { return listing([version("0.5.2")]); },
      async updateBundle() { return { step: "install", result: { application: "failed" } }; },
    };
    const failed = await autoUpdateSelf(failedManager);
    assert.equal(failed.status, "failed");
    assert.equal(failed.application, "failed");
    const offline = await autoUpdateSelf({
      async listVersions() { throw new Error("offline"); },
      async updateBundle() {},
    });
    assert.deepEqual(offline, { status: "failed", error: "offline" });
    assert.deepEqual(await autoUpdateSelf(undefined), { status: "unavailable" });
  });
});
