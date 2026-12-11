/* Dashboard right sidebar: better to-do list, custom tasks, notes, focus timer, week strip. */
(function () {
  const { feature, h, waitFor, relativeDue } = Commons;
  const TODO_KEYS = ["betterTodo", "todoCount", "todoHideDone", "todoShowOverdue", "todoHoverPreview", "todoColors", "customTasks", "relativeDates"];

  let colors = {};
  let courseNames = {};
  let items = [];
  let missing = [];

  const keyOf = (it) => `${it.plannable_type}_${it.plannable_id}`;
  const doneOf = (it, s) => !!(it.planner_override?.marked_complete || it.submissions?.submitted || s.todoDone?.[keyOf(it)]);

  async function load(fresh) {
    if (fresh) CanvasAPI.clear();
    const [planner, miss, col, courses] = await Promise.all([
      CanvasAPI.planner(-7, 28).catch(() => []),
      CanvasAPI.missing().catch(() => []),
      CanvasAPI.colors().catch(() => ({})),
      CanvasAPI.courses().catch(() => []),
    ]);
    items = planner.filter((it) => it.plannable_type !== "announcement" && it.plannable_type !== "discussion_topic" || it.plannable?.assignment_id);
    missing = miss;
    colors = col?.custom_colors || {};
    courseNames = Object.fromEntries(courses.map((c) => [String(c.id), Commons.settings.cardNicknames?.[c.id] || window.CommonsStore?.shortFor(c) || c.course_code || c.name]));
  }

  function host() {
    let el = document.getElementById("commons-sidebar");
    if (el) return el;
    const anchor = document.querySelector(".Sidebar__TodoListContainer") || document.querySelector("#right-side .todo-list")?.parentElement;
    const right = document.querySelector("#right-side") || document.querySelector("#right-side-wrapper");
    el = h("div", { id: "commons-sidebar" });
    if (anchor) anchor.before(el);
    else if (right) right.prepend(el);
    else return null;
    return el;
  }

  function renderTodo(s) {
    const root = host();
    if (!root) return;
    let box = root.querySelector(".commons-todo");
    if (!box) { box = h("section", { class: "commons-todo commons-widget", "aria-label": "To do" }); root.prepend(box); }
    box.replaceChildren();

    const now = Date.now();
    const rows = [];
    if (s.todoShowOverdue) {
      for (const m of missing) {
        if (s.todoDone?.[`assignment_${m.id}`]) continue;
        rows.push({ kind: "missing", key: `assignment_${m.id}`, title: m.name, url: m.html_url, due: m.due_at, courseId: String(m.course_id), points: m.points_possible, desc: m.description });
      }
    }
    for (const it of items) {
      if (!it.plannable_date) continue;
      const done = doneOf(it, s);
      if (s.todoHideDone && done) continue;
      if (new Date(it.plannable_date) < now - 864e5 && !done) continue; // older overdue items come from `missing`
      if (rows.some((r) => r.key === keyOf(it))) continue;
      rows.push({ kind: "planner", key: keyOf(it), item: it, done, title: it.plannable?.title, url: it.html_url, due: it.plannable_date, courseId: String(it.course_id || ""), points: it.plannable?.points_possible, type: it.plannable_type });
    }
    for (const t of s.customTasks || []) {
      if (s.todoHideDone && t.done) continue;
      rows.push({ kind: "custom", key: t.id, task: t, done: t.done, title: t.title, due: t.due, courseId: t.courseId || "" });
    }
    rows.sort((a, b) => (a.due ? new Date(a.due) : Infinity) - (b.due ? new Date(b.due) : Infinity));
    const shown = rows.slice(0, s.todoCount);

    const addInput = h("input", { type: "text", placeholder: "Add a task…", "aria-label": "New task title" });
    const addDue = h("input", { type: "datetime-local", "aria-label": "Due date" });
    const addForm = h("form", { class: "commons-todo__add", hidden: true, onsubmit: async (e) => {
      e.preventDefault();
      const title = addInput.value.trim();
      if (!title) return;
      const task = { id: "custom_" + Date.now(), title, due: addDue.value ? new Date(addDue.value).toISOString() : null, done: false };
      await Commons.save({ customTasks: [...(s.customTasks || []), task] });
      renderTodo(Commons.settings);
    } }, addInput, addDue, h("button", { class: "commons-btn", type: "submit" }, "Add"));

    box.append(
      h("header", { class: "commons-widget__head" },
        h("h2", {}, "To do ", h("span", { class: "commons-count" }, String(rows.filter((r) => !r.done).length))),
        h("div", { class: "commons-widget__tools" },
          h("button", { type: "button", class: "commons-icon-btn", title: "Add task", "aria-label": "Add task", onclick: () => { addForm.hidden = !addForm.hidden; if (!addForm.hidden) addInput.focus(); } }, "+"),
          h("button", { type: "button", class: "commons-icon-btn", title: "Refresh", "aria-label": "Refresh", onclick: async () => { await load(true); renderTodo(Commons.settings); } }, "↻"))),
      addForm);

    if (!shown.length) box.append(h("p", { class: "commons-empty" }, "You're all caught up."));
    const list = h("ul", { class: "commons-todo__list" });
    for (const r of shown) list.append(row(r, s));
    box.append(list);
    if (rows.length > shown.length) box.append(h("a", { class: "commons-more", href: "/calendar#view_name=agenda" }, `${rows.length - shown.length} more in Calendar →`));
  }

  function row(r, s) {
    const color = (s.todoColors && colors[`course_${r.courseId}`]) || "var(--cm-accent, #285843)";
    const due = r.due ? relativeDue(r.due) : null;
    const check = h("input", { type: "checkbox", "aria-label": `Mark ${r.title} done`, ...(r.done ? { checked: true } : {}) });
    check.addEventListener("change", async () => {
      const done = check.checked;
      li.classList.toggle("is-done", done);
      if (r.kind === "custom") {
        await Commons.save({ customTasks: s.customTasks.map((t) => (t.id === r.key ? { ...t, done } : t)) });
      } else {
        const todoDone = { ...(s.todoDone || {}) };
        if (done) todoDone[r.key] = Date.now(); else delete todoDone[r.key];
        await Commons.save({ todoDone });
        if (r.item) CanvasAPI.markPlannerDone(r.item, done).catch(() => {});
      }
      window.dispatchEvent(new Event("commons:planner-changed"));
      if (s.todoHideDone && done) setTimeout(() => renderTodo(Commons.settings), 400);
    });
    const title = r.url ? h("a", { href: r.url, class: "commons-todo__title" }, r.title || "Untitled") : h("span", { class: "commons-todo__title" }, r.title);
    const meta = h("div", { class: "commons-todo__meta" },
      r.courseId && courseNames[r.courseId] ? h("span", { class: "commons-dot", style: { "--dot": color } }, courseNames[r.courseId]) : null,
      r.kind === "missing" ? h("span", { class: "commons-tag missing" }, "Missing") : null,
      r.points ? h("span", {}, `${r.points} pts`) : null);
    const li = h("li", { class: `commons-todo__row ${r.done ? "is-done" : ""}`, style: { "--row": color } },
      check, h("div", { class: "commons-todo__main" }, title, meta),
      due ? h("span", { class: `commons-due tone-${due.tone}` }, s.relativeDates ? due.label : new Date(r.due).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })) : null,
      r.kind === "custom" ? h("button", { type: "button", class: "commons-icon-btn small", "aria-label": "Delete task", onclick: async () => {
        await Commons.save({ customTasks: s.customTasks.filter((t) => t.id !== r.key) }); renderTodo(Commons.settings);
      } }, "×") : null);
    if (s.todoHoverPreview && (r.item?.plannable || r.desc)) {
      li.addEventListener("mouseenter", () => preview(li, r));
      li.addEventListener("mouseleave", () => document.querySelector(".commons-preview")?.remove());
    }
    return li;
  }

  function preview(li, r) {
    document.querySelector(".commons-preview")?.remove();
    const p = r.item?.plannable || {};
    const text = (r.desc || p.details || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 280);
    const rect = li.getBoundingClientRect();
    const tip = h("div", { class: "commons-preview", role: "tooltip" },
      h("strong", {}, r.title),
      h("div", { class: "commons-preview__meta" },
        r.type ? h("span", {}, r.type.replace("_", " ")) : null,
        r.points ? h("span", {}, `${r.points} points`) : null,
        r.due ? h("span", {}, new Date(r.due).toLocaleString()) : null),
      text ? h("p", {}, text + (text.length === 280 ? "…" : "")) : null);
    document.body.append(tip);
    const w = tip.offsetWidth;
    tip.style.top = `${window.scrollY + rect.top}px`;
    tip.style.left = `${Math.max(8, window.scrollX + rect.left - w - 12)}px`;
  }

  feature("better-todo", {
    keys: TODO_KEYS,
    match: (p) => p.isDashboard,
    enabled: (s) => s.betterTodo,
    async run(s) {
      await waitFor("#right-side, .Sidebar__TodoListContainer", 10000);
      await load();
      renderTodo(s);
      document.documentElement.classList.add("commons-todo-on");
    },
    cleanup() { document.querySelector(".commons-todo")?.remove(); document.documentElement.classList.remove("commons-todo-on"); },
  });

  // ---------- Notes ----------
  feature("dashboard-notes", {
    keys: ["dashboardNotes"],
    match: (p) => p.isDashboard,
    enabled: (s) => s.dashboardNotes,
    async run(s) {
      await waitFor("#right-side, .Sidebar__TodoListContainer", 10000);
      const root = host(); if (!root || root.querySelector(".commons-notes")) return;
      const ta = h("textarea", { rows: 5, placeholder: "Jot something down…", "aria-label": "Dashboard notes" });
      ta.value = s.notes || "";
      const saved = h("span", { class: "commons-saved", "aria-live": "polite" });
      let t;
      ta.addEventListener("input", () => { saved.textContent = ""; clearTimeout(t); t = setTimeout(async () => { await Commons.save({ notes: ta.value }); saved.textContent = "Saved"; }, 400); });
      root.append(h("section", { class: "commons-notes commons-widget", "aria-label": "Notes" },
        h("header", { class: "commons-widget__head" }, h("h2", {}, "Notes"), saved), ta));
    },
    cleanup() { document.querySelector(".commons-notes")?.remove(); },
  });

  // ---------- Focus timer ----------
  let timer = null;
  feature("focus-timer", {
    keys: ["focusTimer"],
    match: (p) => p.isDashboard,
    enabled: (s) => s.focusTimer,
    async run(s) {
      await waitFor("#right-side, .Sidebar__TodoListContainer", 10000);
      const root = host(); if (!root || root.querySelector(".commons-focus")) return;
      let total = (s.focusMinutes || 25) * 60, left = total, running = false;
      const face = h("div", { class: "commons-focus__face", role: "timer", "aria-live": "off" });
      const bar = h("div", { class: "commons-focus__bar" }, h("span"));
      const btn = h("button", { type: "button", class: "commons-btn wide" }, "Start focusing");
      const paint = () => {
        face.textContent = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
        bar.firstChild.style.width = `${100 - (left / total) * 100}%`;
        btn.textContent = running ? "Pause" : left === total ? "Start focusing" : "Resume";
      };
      const presets = h("div", { class: "commons-seg", role: "group", "aria-label": "Session length" },
        ...[25, 45, 60].map((m) => h("button", { type: "button", "aria-pressed": String(m * 60 === total), onclick: (e) => {
          clearInterval(timer); running = false; total = left = m * 60; Commons.save({ focusMinutes: m });
          presets.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); paint();
        } }, `${m} min`)));
      btn.addEventListener("click", () => {
        running = !running;
        clearInterval(timer);
        if (running) timer = setInterval(() => {
          left = Math.max(0, left - 1); paint();
          if (!left) {
            clearInterval(timer); running = false; left = total; paint();
            chrome.runtime.sendMessage({ type: "notify", title: "Focus session done", message: "Nice work. Take a short break." }).catch?.(() => {});
          }
        }, 1000);
        paint();
      });
      const reset = h("button", { type: "button", class: "commons-link-btn", onclick: () => { clearInterval(timer); running = false; left = total; paint(); } }, "Reset");
      paint();
      root.append(h("section", { class: "commons-focus commons-widget", "aria-label": "Focus timer" },
        h("header", { class: "commons-widget__head" }, h("h2", {}, "Focus"), reset), face, bar, presets, btn));
    },
    cleanup() { clearInterval(timer); document.querySelector(".commons-focus")?.remove(); },
  });

  // ---------- Week strip ----------
  feature("week-calendar", {
    keys: ["weekCalendar"],
    match: (p) => p.isDashboard,
    enabled: (s) => s.weekCalendar,
    async run() {
      await waitFor("#right-side, .Sidebar__TodoListContainer", 10000);
      if (!items.length) await load();
      const root = host(); if (!root) return;
      root.querySelector(".commons-week")?.remove();
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const days = [...Array(7)].map((_, i) => new Date(today.getTime() + i * 864e5));
      const strip = h("div", { class: "commons-week__days" }, ...days.map((d) => {
        const count = items.filter((it) => it.plannable_date && new Date(it.plannable_date).toDateString() === d.toDateString()).length;
        return h("a", { class: `commons-week__day ${d.getTime() === today.getTime() ? "is-today" : ""}`, href: `/calendar#view_name=week&view_start=${d.toISOString().slice(0, 10)}`, title: `${count} due` },
          h("span", {}, d.toLocaleDateString([], { weekday: "narrow" })), h("strong", {}, String(d.getDate())),
          h("i", { class: "commons-week__dots" }, ...[...Array(Math.min(count, 3))].map(() => h("b"))));
      }));
      const todo = root.querySelector(".commons-todo");
      const sec = h("section", { class: "commons-week commons-widget", "aria-label": "This week" },
        h("header", { class: "commons-widget__head" }, h("h2", {}, today.toLocaleDateString([], { month: "long", year: "numeric" }))), strip);
      todo ? todo.after(sec) : root.prepend(sec);
    },
    cleanup() { document.querySelector(".commons-week")?.remove(); },
  });
})();
