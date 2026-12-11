/* Toolbar popup. */
(async function () {
  const { h, control, toast } = CommonsUI;
  let settings = await CommonsSettings.getAll();
  CommonsUI.current = () => settings;
  const quick = document.getElementById("quick");

  async function save(patch, rerender) {
    Object.assign(settings, patch);
    await CommonsSettings.set(patch);
    if (rerender || "themeSchedule" in patch) paint();
  }

  function paint() {
    const controls = CommonsSchema.SECTIONS.flatMap((s) => s.groups.flatMap((g) => g.controls)).filter((c) => c.quick && (!c.showIf || c.showIf(settings)));
    quick.replaceChildren(...controls.map((c) => control(c, settings, save)));
    if (settings.themeSchedule !== "fixed") {
      quick.prepend(h("div", { class: "field" }, h("div", { class: "field__text" }, h("strong", {}, "Theme switches automatically"),
        h("p", { class: "hint" }, settings.themeSchedule === "system" ? "Following your device" : `Dark ${settings.themeFrom}–${settings.themeTo}`))));
    }
  }
  paint();

  document.getElementById("all").addEventListener("click", () => chrome.runtime.openOptionsPage());

  // ----- current site -----
  const C = CommonsConnect;
  const site = document.getElementById("site");
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let host = "";
  try { host = new URL(tab?.url || "").hostname; } catch {}
  const running = tab?.id ? await chrome.tabs.sendMessage(tab.id, { type: "ping" }).then((r) => !!r?.canvas, () => false) : false;
  const ics = document.getElementById("ics");
  ics.disabled = !running;
  ics.title = running ? "Download an .ics file for Google Calendar, Outlook or Apple Calendar" : "Open Canvas to export";

  const row = (cls, ...kids) => { site.className = `site ${cls}`; site.replaceChildren(h("span", { class: "dot", "aria-hidden": "true" }), ...kids); };

  async function connectForm(message) {
    site.className = "site-card";
    const input = h("input", { type: "text", placeholder: "myschool.instructure.com", "aria-label": "Your Canvas address", inputmode: "url", spellcheck: "false" });
    const err = h("p", { class: "connect__error", role: "alert" });
    site.replaceChildren(h("p", {}, message),
      h("form", { class: "connect__row", onsubmit: async (e) => {
        e.preventDefault();
        const r = await C.connect(input.value);
        if (!r.ok) { err.textContent = r.error; return; }
        chrome.tabs.create({ url: r.url });
        window.close();
      } }, input, h("button", { class: "btn", type: "submit" }, "Connect")), err);
  }

  if (running) {
    row("on", h("span", { class: "grow" }, "Active on ", h("b", {}, host)));
  } else {
    // activeTab lets the popup look at the current tab once, to see whether it is Canvas.
    const isCanvas = /^https:/.test(tab?.url || "") && tab?.id
      ? await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: C.probeIsCanvas }).then((r) => !!r?.[0]?.result, () => false)
      : false;
    if (isCanvas && (await C.hasAccess(host))) {
      row("", h("span", { class: "grow" }, h("b", {}, host), " is ready. Reload to start."),
        h("button", { type: "button", class: "btn small", onclick: () => { chrome.tabs.reload(tab.id); window.close(); } }, "Reload"));
    } else if (isCanvas) {
      row("", h("span", { class: "grow" }, "This is Canvas at ", h("b", {}, host), ". Allow Commons here?"),
        h("button", { type: "button", class: "btn small", onclick: async () => {
          const r = await C.connect(host, { makePrimary: false });
          if (!r.ok) return toast(r.error);
          chrome.tabs.reload(tab.id);
          window.close();
        } }, "Turn on here"));
    } else if (settings.canvasUrl) {
      row("", h("span", { class: "grow" }, "Not on Canvas right now."),
        h("button", { type: "button", class: "btn small", onclick: () => { chrome.tabs.create({ url: settings.canvasUrl }); window.close(); } }, "Open my Canvas"));
    } else {
      connectForm("Connect your school's Canvas to get started.");
    }
  }

  ics.addEventListener("click", async () => {
    ics.disabled = true; ics.textContent = "Exporting…";
    const r = await chrome.tabs.sendMessage(tab.id, { type: "export-ics" }).catch((e) => ({ ok: false, error: e.message }));
    ics.disabled = false; ics.textContent = "Export due dates";
    toast(r?.ok ? "Calendar file downloaded" : "Export failed: " + (r?.error || "unknown"));
  });
})();
