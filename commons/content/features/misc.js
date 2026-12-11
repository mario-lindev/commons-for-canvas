/* Quality-of-life: tab icons, reminders, modules, links, calendar export. */
(function () {
  const { feature, h, waitFor, styleTag, relativeDue } = Commons;

  // ---------- Course-coloured tab icons ----------
  let origIcon = null;
  feature("tab-icons", {
    keys: ["tabIcons"],
    match: (p) => !!p.courseId,
    enabled: (s) => s.tabIcons,
    async run(s, page) {
      const colors = (await CanvasAPI.colors().catch(() => ({})))?.custom_colors || {};
      const color = colors[`course_${page.courseId}`];
      if (!color) return;
      const code = (document.querySelector("#breadcrumbs li:nth-child(2) .ellipsible, .mobile-header-title .ellipsible")?.textContent || "").trim();
      const label = (code.match(/[A-Za-z]+/)?.[0] || "C").slice(0, 2).toUpperCase();
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${color}"/><text x="16" y="21" font-family="Arial,sans-serif" font-size="${label.length > 1 ? 13 : 16}" font-weight="700" fill="#fff" text-anchor="middle">${label.replace(/[<&]/g, "")}</text></svg>`;
      let link = document.querySelector("link[rel~='icon']");
      if (!link) { link = document.createElement("link"); link.rel = "icon"; document.head.append(link); }
      origIcon ??= link.href;
      link.href = "data:image/svg+xml," + encodeURIComponent(svg);
    },
    cleanup() { const l = document.querySelector("link[rel~='icon']"); if (l && origIcon) l.href = origIcon; },
  });

  // ---------- Reminders banner ----------
  feature("reminders", {
    keys: ["reminders", "reminderHours"],
    enabled: (s) => s.reminders,
    async run(s) {
      document.querySelector(".commons-reminder")?.remove();
      const dismissed = JSON.parse(sessionStorage.getItem("commons-reminder-dismissed") || "[]");
      const items = await CanvasAPI.planner(0, Math.ceil(s.reminderHours / 24) + 1).catch(() => []);
      const horizon = Date.now() + s.reminderHours * 3600e3;
      const due = items.filter((it) => it.plannable_date && new Date(it.plannable_date) > Date.now() && new Date(it.plannable_date) < horizon)
        .filter((it) => !(it.planner_override?.marked_complete || it.submissions?.submitted || s.todoDone?.[`${it.plannable_type}_${it.plannable_id}`]))
        .filter((it) => it.plannable_type !== "announcement");
      if (s.reminderNotifications) {
        chrome.runtime.sendMessage({ type: "schedule-due", items: items
          .filter((it) => it.plannable_date && it.plannable_type !== "announcement" && !it.planner_override?.marked_complete && !it.submissions?.submitted)
          .map((it) => ({ key: `${it.plannable_type}_${it.plannable_id}`, title: it.plannable?.title || "Assignment", due: it.plannable_date, url: it.html_url })) }).catch(() => {});
      }
      due.splice(0, due.length, ...due.filter((it) => !dismissed.includes(`${it.plannable_type}_${it.plannable_id}`)));
      if (!due.length) return;
      const keys = due.map((it) => `${it.plannable_type}_${it.plannable_id}`);
      const first = due[0];
      const box = h("aside", { class: "commons-reminder", role: "status" },
        h("div", {}, h("strong", {}, due.length === 1 ? "Due soon" : `${due.length} due soon`),
          h("a", { href: first.html_url }, first.plannable?.title || "Assignment"),
          h("span", {}, relativeDue(first.plannable_date).label + (due.length > 1 ? ` · +${due.length - 1} more` : ""))),
        h("button", { type: "button", class: "commons-x", "aria-label": "Dismiss reminder", onclick: () => {
          sessionStorage.setItem("commons-reminder-dismissed", JSON.stringify([...dismissed, ...keys])); box.remove();
        } }, "×"));
      document.body.append(box);
    },
    cleanup() { document.querySelector(".commons-reminder")?.remove(); },
  });

  // ---------- Modules auto-expand ----------
  feature("modules-expand", {
    keys: ["autoExpandModules"],
    match: () => /\/courses\/\d+\/modules/.test(location.pathname) || /\/courses\/\d+\/?$/.test(location.pathname),
    enabled: (s) => s.autoExpandModules,
    async run() {
      await waitFor(".context_module");
      document.querySelectorAll(".context_module.collapsed_module .expand_module_link, .context_module .expand_module_link:not([style*='none'])").forEach((a) => a.click());
    },
  });

  // ---------- External links in a new tab ----------
  let linkHandler;
  feature("links-new-tab", {
    keys: ["linkNewTab"],
    enabled: (s) => s.linkNewTab,
    run() {
      linkHandler ??= (e) => {
        const a = e.target.closest?.("a[href]");
        if (!a || a.target || e.defaultPrevented) return;
        try { if (new URL(a.href).host !== location.host && /^https?:/.test(a.href)) { a.target = "_blank"; a.rel = "noopener"; } } catch {}
      };
      document.addEventListener("click", linkHandler, true);
    },
    cleanup() { if (linkHandler) document.removeEventListener("click", linkHandler, true); },
  });

  // ---------- Grade-on-hover style ----------
  feature("grade-hover", {
    early: true,
    keys: ["cardGradeHover"],
    run(s) { styleTag("commons-grade-hover", s.cardGradeHover ? ".ic-DashboardCard .commons-grade{opacity:0;transition:opacity .15s}.ic-DashboardCard:hover .commons-grade,.ic-DashboardCard:focus-within .commons-grade{opacity:1}" : ""); },
    cleanup() { styleTag("commons-grade-hover", ""); },
  });

  // ---------- .ics export (calendar sync for any calendar app) ----------
  async function exportIcs() {
    const items = await CanvasAPI.planner(-1, 120);
    const esc = (t) => String(t || "").replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
    const stamp = (d) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Commons for Canvas//EN", "CALSCALE:GREGORIAN"];
    for (const it of items) {
      if (!it.plannable_date || it.plannable_type === "announcement") continue;
      const start = new Date(it.plannable_date);
      lines.push("BEGIN:VEVENT", `UID:${it.plannable_type}-${it.plannable_id}@${location.host}`, `DTSTAMP:${stamp(Date.now())}`,
        `DTSTART:${stamp(start.getTime() - 30 * 60e3)}`, `DTEND:${stamp(start)}`,
        `SUMMARY:${esc((it.context_name ? it.context_name + ": " : "") + (it.plannable?.title || "Due"))}`,
        `URL:${location.origin}${it.html_url || ""}`, "END:VEVENT");
    }
    for (const t of Commons.settings.customTasks || []) {
      if (!t.due) continue;
      lines.push("BEGIN:VEVENT", `UID:${t.id}@commons`, `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(new Date(t.due).getTime() - 30 * 60e3)}`, `DTEND:${stamp(t.due)}`, `SUMMARY:${esc(t.title)}`, "END:VEVENT");
    }
    lines.push("END:VCALENDAR");
    const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
    const a = h("a", { href: url, download: "canvas-due-dates.ics" });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  window.CommonsExportIcs = exportIcs;

  chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
    if (msg?.type === "export-ics") { exportIcs().then(() => reply({ ok: true }), (e) => reply({ ok: false, error: e.message })); return true; }
    if (msg?.type === "ping") { reply({ canvas: document.documentElement.classList.contains("commons-on") }); }
  });
})();
