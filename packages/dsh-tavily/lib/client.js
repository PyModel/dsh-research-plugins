window.__ModuleLoader__.load({
  id: "@pymodel/dsh-tavily",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
    const react = require("react");
    const { createSnapshotStore } = require("@deepseek-ai/dsh-client-store");
    const h = react.createElement;

    const PACKAGE_NAME = "@pymodel/dsh-tavily";
    const LOCALE_NS = "web-search-tavily";
    const KEY_REF = "TAVILY_API_KEY";

    function injectCss() {
      if (typeof document === "undefined") return () => {};
      const previous = document.querySelector("style[data-tavily-search-css]");
      if (previous) previous.remove();
      const tag = document.createElement("style");
      tag.setAttribute("data-tavily-search-css", "9");
      tag.textContent = [
        ".tvly_card{list-style:none;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-3);overflow:hidden}",
        ".tvly_cardOpen{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-label-dimmed)}",
        ".tvly_head{width:100%;appearance:none;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer;display:flex;align-items:center;gap:12px;padding:15px 16px}",
        ".tvly_head:hover .tvly_name{color:var(--dsw-alias-brand-primary)}",
        ".tvly_head:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px;border-radius:12px}",
        ".tvly_headText{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}",
        ".tvly_name{font-size:14px;font-weight:600;line-height:20px;color:var(--dsw-alias-label-primary);transition:color .16s}",
        ".tvly_desc{margin:0;font-size:13px;line-height:19px;color:var(--dsw-alias-label-tertiary)}",
        ".tvly_pills{flex:none;display:flex;align-items:center;gap:6px}",
        ".tvly_mode,.tvly_unsaved{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:2px 9px;font-size:11px;line-height:17px;font-weight:500;white-space:nowrap}",
        ".tvly_mode{background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary)}",
        ".tvly_unsaved{background:transparent;color:var(--dsw-alias-label-tertiary)}",
        ".tvly_dot{flex:none;width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-label-tertiary)}",
        ".tvly_dotOn{background:var(--dsw-alias-brand-primary)}",
        ".tvly_chevron{flex:none;display:block;width:16px;height:16px;color:var(--dsw-alias-label-tertiary);transition:transform .16s}",
        ".tvly_chevronOpen{transform:rotate(180deg)}",
        ".tvly_body{margin:0 16px;padding:2px 0 8px;border-top:1px solid var(--dsw-alias-border-l2)}",
        ".tvly_field{display:flex;flex-direction:column;gap:7px;padding:14px 0 10px}",
        ".tvly_fieldHead{display:flex;align-items:center;gap:8px;min-height:20px}",
        ".tvly_label{flex:1;min-width:0;font-size:13px;font-weight:500;line-height:20px;color:var(--dsw-alias-label-primary)}",
        ".tvly_badge{flex:none;border-radius:999px;padding:1px 8px;font-size:11px;line-height:17px;white-space:nowrap;font-weight:500;background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary)}",
        ".tvly_quiet{flex:none;appearance:none;border:0;background:none;padding:2px 0;font:inherit;font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary);cursor:pointer;white-space:nowrap}",
        ".tvly_quiet:hover:not(:disabled){color:var(--dsw-alias-label-primary)}",
        ".tvly_quiet[aria-pressed=\"true\"]{color:var(--dsw-alias-brand-primary)}",
        ".tvly_quiet:disabled{opacity:.4;cursor:default}",
        ".tvly_quiet:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;border-radius:3px}",
        ".tvly_input{box-sizing:border-box;width:100%;height:36px;padding:0 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-3);font:inherit;font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary);outline:none;transition:border-color .16s}",
        ".tvly_input::placeholder{color:var(--dsw-alias-label-tertiary)}",
        ".tvly_input:hover:not(:disabled):not(:focus){border-color:var(--dsw-alias-label-dimmed)}",
        ".tvly_input:focus{border-color:var(--dsw-alias-brand-primary)}",
        ".tvly_input:disabled{opacity:.6;cursor:not-allowed}",
        ".tvly_hint{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}",
        ".tvly_footer{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:10px;border-top:1px solid var(--dsw-alias-border-l2)}",
        ".tvly_probe{display:flex;align-items:center;gap:8px;flex:1;min-width:0}",
        ".tvly_probeStatus{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
        ".tvly_probeOk{color:var(--dsw-alias-brand-primary)}",
        ".tvly_probeFail,.tvly_failed{color:var(--dsw-alias-label-error)}",
        ".tvly_failed{margin:0;font-size:12px;line-height:18px}",
        ".tvly_loadFailed{padding:12px 0 0;white-space:normal}",
        ".tvly_actions{display:flex;align-items:center;gap:8px;flex:none;margin-left:auto}",
        ".tvly_discard,.tvly_save,.tvly_probeBtn{appearance:none;border:1px solid transparent;border-radius:8px;min-height:30px;padding:4px 12px;font:inherit;font-size:12px;font-weight:500;line-height:20px;cursor:pointer;white-space:nowrap;transition:transform .12s,opacity .16s,border-color .16s,color .16s,background .16s}",
        ".tvly_discard,.tvly_probeBtn{border-color:var(--dsw-alias-border-l2);background:none;color:var(--dsw-alias-label-secondary)}",
        ".tvly_discard:hover:not(:disabled),.tvly_probeBtn:hover:not(:disabled){color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-dimmed)}",
        ".tvly_save{border-color:transparent;background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-layer-2)}",
        ".tvly_discard:disabled,.tvly_save:disabled,.tvly_probeBtn:disabled{opacity:.4;cursor:default}",
        ".tvly_discard:focus-visible,.tvly_save:focus-visible,.tvly_probeBtn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}",
        ".tvly_discard:active:not(:disabled),.tvly_save:active:not(:disabled),.tvly_probeBtn:active:not(:disabled){transform:scale(.97)}",
        ".tvly_live{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);border:0;white-space:nowrap}",
        ".tvly_spin{flex:none;width:12px;height:12px;border-radius:50%;border:2px solid currentColor;border-top-color:transparent;display:inline-block;animation:tvly-rot .7s linear infinite}",
        "@keyframes tvly-rot{to{transform:rotate(360deg)}}",
        "@media (prefers-reduced-motion:reduce){.tvly_name,.tvly_chevron,.tvly_discard,.tvly_save,.tvly_probeBtn,.tvly_input,.tvly_spin{transition:none;animation:none}.tvly_discard:active:not(:disabled),.tvly_save:active:not(:disabled),.tvly_probeBtn:active:not(:disabled){transform:none}}",
      ].join("");
      document.head.appendChild(tag);
      return () => tag.remove();
    }

    // remote.credentials writes resolve { ok: false, error } instead of throwing.
    async function written(call) {
      const response = await call;
      if (!response.ok) throw new Error(response.error.message);
    }

    class TavilyCardController {
      constructor(credentials) {
        this.credentials = credentials;
        this.keyConfigured = false;
        this.keyWritable = true;
        this.draftKey = "";
        this.clearKey = false;
        this.saving = false;
        this.failed = false;
        this.probing = false;
        this.justSaved = false;
        this.probeStatus = "idle";
        this.probeFail = null;
        this.loadFailed = false;
        this.store = createSnapshotStore(this.projection());
        void this.refresh();
      }

      projection() {
        return {
          keyConfigured: this.keyConfigured,
          keyWritable: this.keyWritable,
          draftKey: this.draftKey,
          clearKey: this.clearKey,
          dirty: this.isDirty(),
          saving: this.saving,
          failed: this.failed,
          probing: this.probing,
          probeStatus: this.probeStatus,
          probeFail: this.probeFail,
          justSaved: this.justSaved,
          loadFailed: this.loadFailed,
        };
      }

      publish() {
        this.store.set(this.projection());
      }

      /** Reload saved state without wiping an unsaved key typed here or in another tab. */
      async refresh() {
        try {
          const response = await this.credentials.describe([KEY_REF]);
          if (!response.ok) throw new Error(response.error?.message ?? "Could not read credentials");
          const key = response.value?.[KEY_REF] ?? {};
          this.keyConfigured = !!key.configured;
          this.keyWritable = key.writable ?? true;
          this.loadFailed = false;
          this.publish();
          return true;
        } catch {
          this.loadFailed = true;
          this.keyWritable = false;
          this.publish();
          return false;
        }
      }

      isDirty() {
        return this.draftKey.trim() !== "" || this.clearKey;
      }

      resetProbe() {
        if (this.probing) return;
        this.probeStatus = "idle";
        this.probeFail = null;
      }

      inject() {
        return {
          hooks: { tavilyCard: this.store },
          setKey: (text) => {
            this.draftKey = text;
            this.clearKey = false;
            this.failed = false;
            this.justSaved = false;
            this.resetProbe();
            this.publish();
          },
          stageClearKey: () => {
            this.draftKey = "";
            this.clearKey = true;
            this.failed = false;
            this.justSaved = false;
            this.resetProbe();
            this.publish();
          },
          discard: () => {
            this.draftKey = "";
            this.clearKey = false;
            this.failed = false;
            this.resetProbe();
            this.publish();
          },
          save: () => this.save(),
          probe: () => this.probe(),
        };
      }

      async probe() {
        if (this.probing || this.saving) return;
        this.probing = true;
        this.probeStatus = "testing";
        this.probeFail = null;
        this.publish();
        try {
          const draft = this.draftKey.trim();
          const body = {};
          if (draft) body.apiKey = draft;
          else if (this.clearKey) body.clearKey = true;
          // Relative, so the call also works when DSH is mounted under a sub-path.
          const response = await fetch("api/tavily-probe", {
            method: "POST",
            headers: { "content-type": "application/json" },
            cache: "no-store",
            body: JSON.stringify(body),
          });
          let json = {};
          try {
            json = await response.json();
          } catch {
            json = {};
          }
          if (response.status === 404) {
            this.probeStatus = "fail";
            this.probeFail = { code: "unavailable" };
          } else if (json && json.ok === true) {
            this.probeStatus = "ok";
            this.probeFail = null;
          } else {
            this.probeStatus = "fail";
            this.probeFail = {
              code: typeof json?.code === "string" ? json.code : "other",
              status: typeof json?.status === "number" ? json.status : response.status,
              error: typeof json?.error === "string" ? json.error : "",
            };
          }
        } catch {
          this.probeStatus = "fail";
          this.probeFail = { code: "network" };
        } finally {
          this.probing = false;
          this.publish();
        }
      }

      async save() {
        if (this.saving || this.loadFailed) return;
        // Snapshot drafts before the first await: a reference-updated event from
        // the write refreshes the saved state while edits may still be arriving.
        const draftKey = this.draftKey;
        const key = draftKey.trim();
        const clearKey = this.clearKey;
        this.saving = true;
        this.failed = false;
        this.publish();
        try {
          if (this.keyWritable) {
            if (key) await written(this.credentials.set(KEY_REF, key));
            else if (clearKey) await written(this.credentials.unset(KEY_REF));
          }
          const editedMeanwhile = this.draftKey !== draftKey || this.clearKey !== clearKey;
          if (!editedMeanwhile) {
            this.draftKey = "";
            this.clearKey = false;
          }
          await this.refresh();
          if (!editedMeanwhile && !this.loadFailed) this.justSaved = true;
        } catch {
          this.failed = true;
        } finally {
          this.saving = false;
          this.publish();
        }
      }
    }

    function tr(t, key, fallback) {
      if (typeof t !== "function") return fallback;
      const value = t(key);
      return value && value !== key ? value : fallback;
    }

    function probeFailText(t, fail) {
      const prefix = tr(t, "probeFail", "Failed: ");
      const code = fail?.code;
      if (code === "timeout") return prefix + tr(t, "probeTimeout", "timed out");
      if (code === "invalid_key") return prefix + tr(t, "probeInvalidKey", "invalid key");
      if (code === "network") return prefix + tr(t, "probeNetwork", "network error");
      if (code === "unavailable") return prefix + tr(t, "probeUnavailable", "test endpoint unavailable");
      if (code === "limit") return prefix + tr(t, "probeLimit", "rate or plan limit reached") + " (HTTP " + (fail?.status || "") + ")";
      if (code === "http") return prefix + "HTTP " + (fail?.status || "");
      return prefix + (fail?.error || tr(t, "probeUnknown", "unknown error"));
    }

    function liveText(t, state) {
      if (state.probeStatus === "ok") return tr(t, "probeOk", "Connected");
      if (state.probeStatus === "fail") return probeFailText(t, state.probeFail);
      if (state.justSaved && !state.dirty) return tr(t, "savedOk", "Settings saved");
      return "";
    }

    function TavilyCard(props) {
      const { t } = props;
      const state = props.useTavilyCard((value) => value);
      const [open, setOpen] = react.useState(false);
      const [showKey, setShowKey] = react.useState(false);
      const id = react.useId();
      const blocked = !state.dirty || state.saving || state.loadFailed;
      const badge = state.clearKey
        ? tr(t, "keyClearing", "Will clear key")
        : state.keyConfigured
          ? tr(t, "keyOk", "Saved key")
          : tr(t, "keyMissing", "No key");
      const placeholder = state.clearKey
        ? tr(t, "keyPlaceholderClear", "Save to clear the current key.")
        : state.keyConfigured
          ? tr(t, "keyPlaceholderKeep", "Leave blank to keep the current key.")
          : tr(t, "keyPlaceholderEmpty", "Optional. Leave blank for keyless.");
      const hint = state.clearKey
        ? tr(t, "keyHintClear", "Save to delete the key and return to keyless.")
        : state.keyConfigured
          ? tr(t, "keyHintKeep", "Not written to the settings file. Leave blank to keep the current key.")
          : tr(t, "keyHintEmpty", "Leave blank to use Tavily keyless; a saved key uses your account quota.");

      const chevron = h("svg", {
        className: open ? "tvly_chevron tvly_chevronOpen" : "tvly_chevron",
        viewBox: "0 0 16 16",
        width: 16,
        height: 16,
        fill: "none",
        "aria-hidden": true,
        children: h("path", { d: "M4 6l4 4 4-4", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" }),
      });

      const header = h("button", {
        type: "button",
        className: "tvly_head",
        "aria-expanded": open,
        "aria-controls": id + "-panel",
        onClick: () => {
          if (open) setShowKey(false);
          setOpen(!open);
        },
      },
        h("span", { className: "tvly_headText" },
          h("span", { className: "tvly_name", children: tr(t, "title", "Tavily web search") }),
          h("span", { className: "tvly_desc", children: tr(t, "description", "Tavily search for your agent — keyless by default, or bring a key for higher limits.") }),
        ),
        h("span", { className: "tvly_pills" },
          state.dirty ? h("span", { className: "tvly_unsaved", children: tr(t, "unsaved", "Unsaved") }) : null,
          h("span", { className: "tvly_mode" },
            h("span", { className: state.keyConfigured && !state.clearKey ? "tvly_dot tvly_dotOn" : "tvly_dot", "aria-hidden": true }),
            state.keyConfigured && !state.clearKey
              ? tr(t, "modeKey", "API key")
              : tr(t, "modeKeyless", "Keyless"),
          ),
        ),
        chevron,
      );

      const body = open
        ? h("div", { className: "tvly_body", id: id + "-panel" },
          state.loadFailed
            ? h("p", { className: "tvly_failed tvly_loadFailed", role: "alert", children: tr(t, "loadFailed", "Could not read saved settings. Reopen the Plugins page to retry.") })
            : null,
          h("div", { className: "tvly_field" },
            h("div", { className: "tvly_fieldHead" },
              h("label", { className: "tvly_label", htmlFor: id + "-key", children: tr(t, "keyLabel", "API key") }),
              h("span", { className: "tvly_badge", children: badge }),
              state.draftKey
                ? h("button", {
                    type: "button",
                    className: "tvly_quiet",
                    "aria-pressed": showKey,
                    onClick: () => setShowKey(!showKey),
                    children: showKey ? tr(t, "hideKey", "Hide") : tr(t, "showKey", "Show"),
                  })
                : null,
              state.keyConfigured && state.keyWritable && !state.clearKey
                ? h("button", {
                    type: "button",
                    className: "tvly_quiet",
                    disabled: state.saving,
                    onClick: props.stageClearKey,
                    children: tr(t, "clearKey", "Clear key"),
                  })
                : null,
            ),
            h("input", {
              id: id + "-key",
              "aria-describedby": id + "-keyHint",
              className: "tvly_input",
              type: showKey ? "text" : "password",
              autoComplete: "off",
              spellCheck: false,
              placeholder,
              value: state.draftKey,
              disabled: !state.keyWritable || state.saving || state.loadFailed,
              onChange: (event) => props.setKey(event.target.value),
            }),
            h("p", { id: id + "-keyHint", className: "tvly_hint", children: hint }),
          ),
          h("div", { className: "tvly_footer" },
            h("div", { className: "tvly_probe" },
              h("button", {
                type: "button",
                className: "tvly_probeBtn",
                disabled: state.probing || state.saving || state.loadFailed,
                title: tr(t, "probeHint", "Runs one real Tavily search. Uses 1 credit when a key is configured."),
                onClick: props.probe,
              },
                state.probing
                  ? [h("span", { key: "spin", className: "tvly_spin", "aria-hidden": true }), tr(t, "probeTesting", "Testing…")]
                  : tr(t, "probe", "Test connection"),
              ),
              state.probeStatus === "ok"
                ? h("p", { className: "tvly_probeStatus tvly_probeOk", children: tr(t, "probeOk", "Connected") })
                : state.probeStatus === "fail"
                  ? h("p", { className: "tvly_probeStatus tvly_probeFail", children: probeFailText(t, state.probeFail) })
                  : null,
            ),
            h("div", { className: "tvly_actions" },
              state.failed ? h("p", { className: "tvly_failed", children: tr(t, "saveFailed", "Save failed") }) : null,
              h("button", {
                type: "button",
                className: "tvly_discard",
                disabled: blocked,
                onClick: () => {
                  setShowKey(false);
                  props.discard();
                },
                children: tr(t, "discard", "Discard"),
              }),
              h("button", {
                type: "button",
                className: "tvly_save",
                disabled: blocked,
                onClick: () => {
                  setShowKey(false);
                  props.save();
                },
              },
                state.saving
                  ? [h("span", { key: "spin", className: "tvly_spin", "aria-hidden": true }), tr(t, "saving", "Saving…")]
                  : tr(t, "save", "Save"),
              ),
            ),
          ),
        )
        : null;

      return h("li", { className: open ? "tvly_card tvly_cardOpen" : "tvly_card" },
        header,
        body,
        h("p", { className: "tvly_live", role: "status", "aria-live": "polite", children: liveText(t, state) }),
      );
    }

    const en = {
      title: "Tavily web search",
      description: "Tavily search for your agent — keyless by default, or bring a key for higher limits.",
      modeKey: "API key",
      modeKeyless: "Keyless",
      unsaved: "Unsaved",
      keyLabel: "API key",
      keyOk: "Saved key",
      keyMissing: "No key",
      keyClearing: "Will clear key",
      clearKey: "Clear key",
      keyPlaceholderKeep: "Leave blank to keep the current key.",
      keyPlaceholderEmpty: "Optional. Leave blank for keyless.",
      keyPlaceholderClear: "Save to clear the current key.",
      keyHintKeep: "Not written to the settings file. Leave blank to keep the current key.",
      keyHintEmpty: "Leave blank to use Tavily keyless; a saved key uses your account quota.",
      keyHintClear: "Save to delete the key and return to keyless.",
      saveFailed: "Save failed",
      discard: "Discard",
      save: "Save",
      saving: "Saving…",
      probe: "Test connection",
      probeTesting: "Testing…",
      probeOk: "Connected",
      probeFail: "Failed: ",
      probeTimeout: "timed out",
      probeInvalidKey: "invalid key",
      probeNetwork: "network error",
      probeUnavailable: "test endpoint unavailable",
      probeUnknown: "unknown error",
      probeLimit: "rate or plan limit reached",
      probeHint: "Runs one real Tavily search. Uses 1 credit when a key is configured.",
      loadFailed: "Could not read saved settings. Reopen the Plugins page to retry.",
      showKey: "Show",
      hideKey: "Hide",
      savedOk: "Settings saved",
    };

    const zh = {
      title: "Tavily 网页搜索",
      description: "为智能体接入 Tavily 搜索——默认免密钥，添加 API 密钥可获得更高额度。",
      modeKey: "API 密钥",
      modeKeyless: "免密钥",
      unsaved: "未保存",
      keyLabel: "API 密钥",
      keyOk: "已保存密钥",
      keyMissing: "未配置密钥",
      keyClearing: "将清除密钥",
      clearKey: "清除密钥",
      keyPlaceholderKeep: "留空以保留当前密钥。",
      keyPlaceholderEmpty: "可选。留空则使用免密钥模式。",
      keyPlaceholderClear: "保存以清除当前密钥。",
      keyHintKeep: "密钥不会写入设置文件。留空以保持不变。",
      keyHintEmpty: "留空即使用 Tavily 免密钥模式；保存密钥后使用你的账户额度。",
      keyHintClear: "保存后删除密钥并恢复免密钥模式。",
      saveFailed: "保存失败",
      discard: "放弃更改",
      save: "保存",
      saving: "保存中…",
      probe: "测试连接",
      probeTesting: "测试中…",
      probeOk: "连接正常",
      probeFail: "失败：",
      probeTimeout: "超时",
      probeInvalidKey: "密钥无效",
      probeNetwork: "网络错误",
      probeUnavailable: "测试端点不可用",
      probeUnknown: "未知错误",
      probeLimit: "已达到速率或套餐限额",
      probeHint: "运行一次真实的 Tavily 搜索。已配置密钥时会消耗 1 个积分。",
      loadFailed: "无法读取已保存的设置。请重新打开插件页面后重试。",
      showKey: "显示",
      hideKey: "隐藏",
      savedOk: "设置已保存",
    };

    const inject = ["slots", "locale", "remote", "remote.credentials"];

    function apply(ctx) {
      ctx.effect(() => injectCss(), "tavily css");
      ctx.effect(() => ctx.locale.register(LOCALE_NS, { en, zh }), "tavily locale");

      const card = new TavilyCardController(ctx.remote.credentials);
      ctx.effect(() => ctx.remote.$on("credentials/reference-updated", () => { void card.refresh(); }), "tavily creds");

      // DSH renders a bundle's own settings card on its Plugins page.
      ctx.slots.inject("plugins.bundle.config", () => ctx.slots.register({
        name: "plugins.bundle.config",
        key: PACKAGE_NAME,
        locale: LOCALE_NS,
        inject: () => card.inject(),
      }, TavilyCard));
    }

    exports.apply = apply;
    exports.inject = inject;
    return module.exports;
  },
});
