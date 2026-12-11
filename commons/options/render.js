/* Renders schema controls. Used by popup and options page. */
(function (root) {
  const THEME_KEYS = ["theme", "themeSchedule", "themeLight", "themeDark", "themeFrom", "themeTo", "customTheme", "skinCanvas", "accentColor",
    "customFont", "fontScale", "roundness", "cardColorPalette", "cardGradient", "cardStyle", "cardColumns", "cardHideImages", "cardImages", "customCss"];

  function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "style" && typeof v === "object") for (const [sk, sv] of Object.entries(v)) sk.startsWith("--") ? el.style.setProperty(sk, sv) : (el.style[sk] = sv);
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
    return el;
  }

  let uid = 0;
  const nextId = () => `c${++uid}`;

  function field(label, input, hint, id) {
    return h("div", { class: "field" },
      h("div", { class: "field__text" }, h("label", { for: id }, label), hint ? h("p", { class: "hint" }, hint) : null), input);
  }

  function toast(msg) {
    let t = document.querySelector(".toast");
    if (!t) { t = h("div", { class: "toast", role: "status", "aria-live": "polite" }); document.body.append(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("show"), 1800);
  }

  function control(c, s, save) {
    const id = nextId();
    const v = s[c.key];
    switch (c.type) {
      case "toggle": {
        const input = h("input", { type: "checkbox", role: "switch", id, class: "switch", ...(v ? { checked: true } : {}) });
        input.addEventListener("change", () => save({ [c.key]: input.checked }));
        return field(c.label, input, c.hint, id);
      }
      case "select": {
        const opts = typeof c.options === "function" ? c.options() : c.options;
        const sel = h("select", { id }, ...opts.map(([val, text]) => h("option", { value: val, ...(String(val) === String(v) ? { selected: true } : {}) }, text)));
        sel.addEventListener("change", () => save({ [c.key]: typeof CommonsSettings.DEFAULTS[c.key] === "number" ? Number(sel.value) : sel.value }));
        return field(c.label, sel, c.hint, id);
      }
      case "range": {
        const out = h("output", { for: id }, `${v}${c.unit || ""}`);
        const input = h("input", { type: "range", id, min: c.min, max: c.max, step: c.step, value: v });
        input.addEventListener("input", () => { out.textContent = `${input.value}${c.unit || ""}`; });
        input.addEventListener("change", () => save({ [c.key]: Number(input.value) }));
        return field(c.label, h("div", { class: "range" }, input, out), c.hint, id);
      }
      case "time": {
        const input = h("input", { type: "time", id, value: v });
        input.addEventListener("change", () => save({ [c.key]: input.value }));
        return field(c.label, input, c.hint, id);
      }
      case "textarea": {
        const ta = h("textarea", { id, rows: 8, spellcheck: "false", placeholder: "/* e.g. */\n.ic-DashboardCard { box-shadow: none; }" });
        ta.value = v || "";
        let t; ta.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => save({ [c.key]: ta.value }), 400); });
        return h("div", { class: "field stack" }, h("label", { for: id }, c.label), ta);
      }
      case "info":
        return h("div", { class: "field info" }, h("div", { class: "field__text" }, h("strong", {}, c.label), h("p", { class: "hint" }, c.hint)));
      case "color-opt": {
        const on = h("input", { type: "checkbox", role: "switch", class: "switch", "aria-label": `Use custom ${c.label.toLowerCase()}`, ...(v ? { checked: true } : {}) });
        const col = h("input", { type: "color", id, value: v || "#285843", ...(v ? {} : { disabled: true }) });
        on.addEventListener("change", () => { col.disabled = !on.checked; save({ [c.key]: on.checked ? col.value : "" }); });
        col.addEventListener("change", () => save({ [c.key]: col.value }));
        return field(c.label, h("div", { class: "inline" }, col, on), c.hint, id);
      }
      case "font": {
        // Pick from the list, or type any Google Font. System fonts (San Francisco, Segoe UI) load nothing.
        const T = CommonsThemes;
        const list = h("datalist", { id: id + "l" }, ...T.FONTS.map((f) => h("option", { value: f.name }, f.group)));
        const input = h("input", { type: "text", id, list: id + "l", value: v || "", placeholder: "Inter" });
        const sample = h("p", { class: "font-sample" }, "Homework 12 is due tomorrow at 11:59 PM");
        const note = h("p", { class: "hint" });
        const paint = (name) => { T.loadFont(name, document); sample.style.fontFamily = T.fontFamily(name); note.textContent = T.fontInfo(name).note || "Pick one, or type any family from fonts.google.com."; };
        paint(v);
        input.addEventListener("input", () => paint(input.value.trim()));
        input.addEventListener("change", () => save({ [c.key]: input.value.trim() }));
        return h("div", { class: "field stack" }, h("label", { for: id }, c.label), h("div", { class: "inline" }, input, list), sample, note);
      }
      case "themes": {
        const wrap = h("div", { class: "presets", role: "radiogroup", "aria-label": c.label });
        for (const [name, p] of Object.entries(CommonsThemes.THEMES)) {
          const b = h("button", { type: "button", role: "radio", class: "preset", "aria-checked": String(s.theme === name && s.themeSchedule === "fixed"), title: p.name,
            style: { "--p0": p.bg, "--p1": p.surface, "--p2": p.accent, "--p3": p.rail } },
            h("span", { class: "preset__sw", "aria-hidden": "true" }, h("i"), h("i"), h("i")), h("span", { class: "preset__name" }, p.name));
          b.addEventListener("click", () => {
            wrap.querySelectorAll(".preset").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
            save({ theme: name, themeSchedule: "fixed" }, true);
            toast(`${p.name} applied to Canvas`);
          });
          wrap.append(b);
        }
        return h("div", { class: "field stack" }, h("span", { class: "label" }, c.label), wrap);
      }
      case "custom-theme": {
        const base = s.customTheme?.bg ? s.customTheme : CommonsThemes.resolve(s);
        const cur = { mode: base.mode || "dark", ...Object.fromEntries(CommonsThemes.TOKEN_KEYS.map((k) => [k, base[k]])) };
        const grid = h("div", { class: "color-grid" });
        for (const k of CommonsThemes.TOKEN_KEYS) {
          const cid = nextId();
          const input = h("input", { type: "color", id: cid, value: cur[k] });
          input.addEventListener("change", () => { cur[k] = input.value; save({ customTheme: { ...cur }, theme: "custom", themeSchedule: "fixed" }); });
          grid.append(h("label", { for: cid, class: "color" }, input, h("span", {}, CommonsThemes.TOKEN_LABELS[k])));
        }
        return h("details", { class: "field stack disclosure" }, h("summary", {}, c.label), h("p", { class: "hint" }, "Starts from your current theme. Changing any colour switches you to Custom."), grid);
      }
      case "links": {
        const box = h("div", { class: "links" });
        const paint = () => {
          box.replaceChildren();
          const links = root.CommonsUI.current().cardLinks || [];
          links.forEach((l, i) => box.append(h("div", { class: "link-row" },
            h("span", { class: "swatch", style: { background: l.color } }), h("span", { class: "grow" }, l.title), h("span", { class: "hint" }, l.url),
            h("button", { type: "button", class: "icon-btn", "aria-label": `Remove ${l.title}`, onclick: async () => { await save({ cardLinks: links.filter((_, j) => j !== i) }); paint(); } }, "×"))));
          const t = h("input", { type: "text", placeholder: "Title", "aria-label": "Link title" });
          const u = h("input", { type: "url", placeholder: "https://…", "aria-label": "Link URL" });
          const col = h("input", { type: "color", value: "#285843", "aria-label": "Card colour" });
          box.append(h("form", { class: "link-add", onsubmit: async (e) => {
            e.preventDefault();
            if (!/^https?:\/\/.+/.test(u.value)) { u.focus(); return toast("Enter a full https:// link"); }
            await save({ cardLinks: [...links, { title: t.value || new URL(u.value).hostname, url: u.value, color: col.value }] }); paint();
          } }, t, u, col, h("button", { class: "btn", type: "submit" }, "Add")));
        };
        paint();
        return h("div", { class: "field stack" }, h("span", { class: "label" }, c.label), h("p", { class: "hint" }, c.hint), box);
      }
      case "prior": {
        const g = h("input", { type: "number", min: 0, max: 5, step: 0.01, value: v.gpa, id });
        const cr = h("input", { type: "number", min: 0, step: 1, value: v.credits, "aria-label": "Credits earned" });
        const go = () => save({ gpaPrior: { gpa: Number(g.value) || 0, credits: Number(cr.value) || 0 } });
        g.addEventListener("change", go); cr.addEventListener("change", go);
        return field(c.label, h("div", { class: "inline" }, g, h("span", { class: "hint" }, "GPA over"), cr, h("span", { class: "hint" }, "credits")), "Leave at 0 to see this term only.", id);
      }
      case "scale": {
        const table = h("table", { class: "scale" }, h("thead", {}, h("tr", {}, h("th", {}, "Letter"), h("th", {}, "Minimum %"), h("th", {}, "Points"))));
        const body = h("tbody");
        const rows = structuredClone(v);
        const commit = () => save({ gpaScale: rows });
        rows.forEach((r) => {
          const l = h("input", { type: "text", value: r.letter, "aria-label": "Letter", size: 3 });
          const m = h("input", { type: "number", value: r.min, step: 0.5, "aria-label": `${r.letter} minimum percent` });
          const p = h("input", { type: "number", value: r.points, step: 0.1, "aria-label": `${r.letter} points` });
          l.addEventListener("change", () => { r.letter = l.value; commit(); });
          m.addEventListener("change", () => { r.min = Number(m.value); commit(); });
          p.addEventListener("change", () => { r.points = Number(p.value); commit(); });
          body.append(h("tr", {}, h("td", {}, l), h("td", {}, m), h("td", {}, p)));
        });
        table.append(body);
        const reset = h("button", { type: "button", class: "btn ghost", onclick: async () => { await save({ gpaScale: CommonsSettings.DEFAULTS.gpaScale }, true); location.reload(); } }, "Reset to standard 4.0 scale");
        return h("div", { class: "field stack" }, table, reset);
      }
      case "themes": return themesPanel(save);
      case "connect": return connectPanel();
    }
    return h("div");
  }

  function download(name, obj) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }));
    const a = h("a", { href: url, download: name }); document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function themesPanel(save) {
    const box = h("div", { class: "themes" });
    const paint = async () => {
      const { savedThemes = [] } = await chrome.storage.local.get("savedThemes");
      box.replaceChildren();
      const name = h("input", { type: "text", placeholder: "Name this look", "aria-label": "Theme name" });
      box.append(h("form", { class: "link-add", onsubmit: async (e) => {
        e.preventDefault();
        const cur = root.CommonsUI.current();
        const theme = { name: name.value.trim() || `Theme ${savedThemes.length + 1}`, saved: Date.now(), settings: Object.fromEntries(THEME_KEYS.map((k) => [k, cur[k]])) };
        await chrome.storage.local.set({ savedThemes: [theme, ...savedThemes] });
        toast("Theme saved"); paint();
      } }, name, h("button", { class: "btn", type: "submit" }, "Save current look")));
      if (!savedThemes.length) box.append(h("p", { class: "hint" }, "No saved themes yet. Style Canvas the way you like, then save it here."));
      savedThemes.forEach((t, i) => {
        const c = CommonsThemes.resolve({ ...CommonsSettings.DEFAULTS, ...t.settings });
        box.append(h("div", { class: "link-row" },
          h("span", { class: "swatch", style: { background: `linear-gradient(135deg, ${c.bg} 50%, ${c.accent} 50%)` } }),
          h("span", { class: "grow" }, t.name),
          h("button", { type: "button", class: "btn ghost small", onclick: async () => { await save(t.settings, true); toast(`Applied “${t.name}”`); } }, "Apply"),
          h("button", { type: "button", class: "btn ghost small", onclick: () => download(`${t.name.replace(/\W+/g, "-")}.commons-theme.json`, { kind: "commons-theme", ...t }) }, "Export"),
          h("button", { type: "button", class: "icon-btn", "aria-label": `Delete ${t.name}`, onclick: async () => { savedThemes.splice(i, 1); await chrome.storage.local.set({ savedThemes }); paint(); } }, "×")));
      });
      const file = h("input", { type: "file", accept: ".json,application/json", class: "visually-hidden", id: "import-file" });
      file.addEventListener("change", async () => {
        const f = file.files[0]; if (!f) return;
        try {
          const data = JSON.parse(await f.text());
          const allowed = new Set(Object.keys(CommonsSettings.DEFAULTS));
          const src = data.kind === "commons-theme" ? data.settings : data.kind === "commons-backup" ? data.settings : null;
          if (!src) throw new Error("Not a Commons theme or backup file");
          const clean = Object.fromEntries(Object.entries(src).filter(([k]) => allowed.has(k) && (data.kind === "commons-backup" || THEME_KEYS.includes(k))));
          await save(clean, true);
          if (data.kind === "commons-theme") { await chrome.storage.local.set({ savedThemes: [{ name: data.name || "Imported", saved: Date.now(), settings: clean }, ...savedThemes] }); }
          toast("Imported"); setTimeout(() => location.reload(), 600);
        } catch (err) { toast("Couldn't import: " + err.message); }
      });
      box.append(h("div", { class: "row-actions" },
        h("label", { for: "import-file", class: "btn ghost" }, "Import theme or backup…"), file,
        h("button", { type: "button", class: "btn ghost", onclick: () => download("commons-backup.json", { kind: "commons-backup", exported: new Date().toISOString(), settings: root.CommonsUI.current() }) }, "Back up all settings"),
        h("button", { type: "button", class: "btn danger", onclick: async () => {
          if (!confirm("Reset every Commons setting to its default? Your notes and custom tasks will be cleared too.")) return;
          await CommonsSettings.reset(); location.reload();
        } }, "Reset everything")));
    };
    paint();
    return box;
  }

  function connectPanel() {
    const C = root.CommonsConnect;
    const box = h("div", { class: "connect" });
    const paint = async () => {
      const cur = await CommonsSettings.getAll();
      box.replaceChildren();
      const host = C.normalizeHost(cur.canvasUrl);
      if (host) {
        const access = await C.hasAccess(host);
        box.append(h("div", { class: `connect__status ${access ? "ok" : "warn"}` },
          h("span", { class: "dot", "aria-hidden": "true" }),
          h("div", { class: "grow" },
            h("strong", {}, host),
            h("p", { class: "hint" }, access ? "Connected. Commons runs whenever you open this Canvas." : "Chrome access is off, so Commons can't run here yet.")),
          access
            ? h("a", { class: "btn", href: cur.canvasUrl, target: "_blank", rel: "noopener" }, "Open Canvas")
            : h("button", { type: "button", class: "btn", onclick: async () => {
                const r = await C.connect(host);
                toast(r.ok ? `Access allowed for ${host}` : r.error); paint();
              } }, "Allow access")));
      }
      const input = h("input", { type: "text", id: "canvas-address", inputmode: "url", autocomplete: "url", spellcheck: "false",
        placeholder: "myschool.instructure.com", value: host || "" });
      const err = h("p", { class: "connect__error", role: "alert" });
      box.append(h("form", { class: "connect__form", onsubmit: async (e) => {
        e.preventDefault();
        err.textContent = "";
        const r = await C.connect(input.value);
        if (!r.ok) { err.textContent = r.error; input.focus(); return; }
        toast(`Connected to ${r.host}`);
        chrome.tabs.create({ url: r.url });
        paint();
      } },
        h("label", { for: "canvas-address" }, host ? "Change your Canvas address" : "Your school's Canvas address"),
        h("p", { class: "hint" }, "Copy it from your browser's address bar while you're on Canvas, for example myschool.instructure.com or canvas.myschool.edu."),
        h("div", { class: "connect__row" }, input, h("button", { class: "btn", type: "submit" }, host ? "Update" : "Connect")),
        err));

      const others = (cur.customDomains || []).filter((d) => d !== host);
      const list = h("div", { class: "links" },
        h("div", { class: "link-row muted" }, h("span", { class: "grow" }, "Any *.instructure.com address"), h("span", { class: "hint" }, "Allowed at install")),
        ...(cur.customDomains || []).map((d) => h("div", { class: "link-row" }, h("span", { class: "grow" }, d), h("span", { class: "hint" }, "Access allowed"),
          h("button", { type: "button", class: "icon-btn", "aria-label": `Remove access to ${d}`, onclick: async () => { await C.disconnect(d); toast(`Removed ${d}`); paint(); } }, "×"))));
      box.append(h("div", { class: "connect__sites" }, h("span", { class: "label" }, "Where Commons can run"), list,
        others.length || cur.customDomains?.length ? null : h("p", { class: "hint" }, "Need another school's Canvas? Connect it above; each address keeps its own access.")));
    };
    paint();
    return box;
  }

  root.CommonsUI = { h, control, toast, current: () => ({}) };
})(typeof self !== "undefined" ? self : globalThis);
