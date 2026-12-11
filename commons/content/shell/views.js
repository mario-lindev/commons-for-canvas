/* Commons app views. Each view is a function(ctx) returning an element.
 * Anything that exists in Canvas (courses, announcements, assignments, calendar) links straight to Canvas;
 * the app only owns what Canvas lacks: the to-do list, GPA and notes. */
(function () {
  const { h } = Commons;
  const K = CommonsUIKit;
  const S = () => Commons.settings;
  const st = () => CommonsStore;
  const SVG = "http://www.w3.org/2000/svg";

  // ---------------- shared pieces ----------------
  const color = (id) => st().color(id);
  const dot = (id) => h("span", { class: "cdot", style: { "--dot": id ? color(id) : "var(--c-muted)" } });
  const visibleCourses = () => st().data.courses.filter((c) => !(S().hiddenCourses || []).includes(String(c.id)));

  function checkMark() {
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 18 18"); svg.setAttribute("aria-hidden", "true");
    const ring = document.createElementNS(SVG, "circle");
    ring.setAttribute("class", "ring"); ring.setAttribute("cx", "9"); ring.setAttribute("cy", "9"); ring.setAttribute("r", "8");
    const tick = document.createElementNS(SVG, "path");
    tick.setAttribute("class", "tick"); tick.setAttribute("d", "M5.4 9.3l2.4 2.4 4.8-5.2");
    svg.append(ring, tick);
    return svg;
  }

  // Short, friendly due text. Old overdue work shows its date, not "36 days ago".
  function dueText(d) {
    if (!d) return { text: "", tone: "" };
    const diff = K.dayDiff(d);
    const past = new Date(d) < Date.now();
    const time = K.time(d);
    if (diff < -6) return { text: new Date(d).toLocaleDateString([], { month: "short", day: "numeric" }), tone: "late" };
    if (diff < 0) return { text: diff === -1 ? "Yesterday" : `${-diff} days ago`, tone: "late" };
    if (diff === 0) return { text: `Today ${time}`, tone: past ? "late" : "today" };
    if (diff === 1) return { text: `Tomorrow ${time}`, tone: "" };
    if (diff < 7) return { text: `${new Date(d).toLocaleDateString([], { weekday: "short" })} ${time}`, tone: "" };
    return { text: new Date(d).toLocaleDateString([], { month: "short", day: "numeric" }), tone: "" };
  }

  // Inline details under a to-do: steps, a time estimate and a note. Saved per task, works for Canvas items too.
  function taskDetail(row, ctx, li) {
    const s = st();
    const meta = { subtasks: [...(row.meta?.subtasks || [])], minutes: row.meta?.minutes || "", notes: row.meta?.notes || "" };
    const save = (patch) => { Object.assign(meta, patch); s.saveMeta(row, patch); paintBadges(); };
    const steps = h("ul", { class: "steps" });
    const paintSteps = () => steps.replaceChildren(...meta.subtasks.map((t, i) => {
      const cb = h("input", { type: "checkbox", checked: !!t.done, "aria-label": `Step done: ${t.title}` });
      cb.addEventListener("change", () => save({ subtasks: meta.subtasks.map((x, j) => (j === i ? { ...x, done: cb.checked } : x)) }) || paintSteps());
      return h("li", { class: `step${t.done ? " done" : ""}` }, h("label", {}, cb, h("span", {}, t.title)),
        h("button", { class: "iconbtn", type: "button", "aria-label": `Remove step ${t.title}`, onclick: () => { save({ subtasks: meta.subtasks.filter((_, j) => j !== i) }); paintSteps(); } }, K.icon("close", 13)));
    }));
    paintSteps();
    const stepIn = h("input", { class: "input", placeholder: "Add a step and press Enter", "aria-label": "New step", autocomplete: "off" });
    stepIn.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || !stepIn.value.trim()) return;
      e.preventDefault();
      save({ subtasks: [...meta.subtasks, { title: stepIn.value.trim(), done: false }] }); stepIn.value = ""; paintSteps();
    });
    const est = h("div", { class: "chips", role: "radiogroup", "aria-label": "Time estimate" });
    const paintEst = () => est.replaceChildren(...[15, 30, 45, 60, 90, 120].map((m) =>
      h("button", { type: "button", class: "chip", role: "radio", "aria-checked": String(Number(meta.minutes) === m), onclick: () => { save({ minutes: Number(meta.minutes) === m ? "" : m }); paintEst(); } }, K.minutes(m))));
    paintEst();
    const note = h("textarea", { class: "input", rows: 3, placeholder: "Notes, links, what the teacher said…", "aria-label": "Notes" });
    note.value = meta.notes;
    let nt; note.addEventListener("input", () => { clearTimeout(nt); nt = setTimeout(() => save({ notes: note.value }), 400); });
    const paintBadges = () => {
      const b = li.querySelector(".row__badges");
      if (!b) return;
      const done = meta.subtasks.filter((x) => x.done).length;
      b.replaceChildren(meta.subtasks.length ? h("span", { class: "badge" }, `${done}/${meta.subtasks.length}`) : null,
        meta.minutes ? h("span", { class: "badge" }, K.minutes(Number(meta.minutes))) : null,
        meta.notes ? h("span", { class: "badge", title: "Has notes" }, K.icon("notes", 12)) : null);
    };
    return h("div", { class: "detail" },
      h("div", { class: "detail__col" }, h("span", { class: "detail__label" }, "Steps"), steps, stepIn),
      h("div", { class: "detail__col" }, h("span", { class: "detail__label" }, "Time it takes"), est,
        h("span", { class: "detail__label" }, "Notes"), note,
        h("div", { class: "detail__actions" },
          h("button", { class: "btn small ghost", type: "button", onclick: () => ctx.go("focus", { task: row.key }) }, K.icon("clock", 14), "Focus on this"),
          row.url ? h("a", { class: "btn small ghost", href: row.url }, "Open in Canvas") : null)));
  }

  function taskRow(row, ctx, { timeOnly } = {}) {
    const due = dueText(row.due);
    if (timeOnly && row.due) due.text = K.time(row.due);
    const late = !row.done && due.tone === "late";
    const m = row.meta || {};
    const stepsDone = (m.subtasks || []).filter((x) => x.done).length;
    const check = h("button", { class: "check", type: "button", role: "checkbox", "aria-checked": String(!!row.done), "aria-label": `${row.title}: mark ${row.done ? "not done" : "done"}` }, checkMark());
    const title = h("div", { class: "row__title" }, h("span", {}, row.title), row.missing && !row.done ? h("span", { class: "pill missing" }, "Missing") : null);
    const meta = h("div", { class: "row__meta" },
      row.courseId ? [dot(row.courseId), h("span", {}, st().short(row.courseId))] : h("span", {}, "My task"),
      due.text ? [h("span", { class: "sep" }, "·"), h("span", { class: due.tone }, due.text)] : null,
      h("span", { class: "row__badges" },
        m.subtasks?.length ? h("span", { class: "badge" }, `${stepsDone}/${m.subtasks.length}`) : null,
        m.minutes ? h("span", { class: "badge" }, K.minutes(Number(m.minutes))) : null,
        m.notes ? h("span", { class: "badge", title: "Has notes" }, K.icon("notes", 12)) : null));
    const text = row.url ? h("a", { class: "row__text", href: row.url }, title, meta) : h("div", { class: "row__text" }, title, meta);
    const open = ctx.state.detailKey === row.key;
    const more = h("button", { class: "iconbtn row__more", type: "button", "aria-expanded": String(open), "aria-label": `Details for ${row.title}`, title: "Steps, time and notes" }, K.icon("chevron", 15));
    const li = h("li", { class: `row${row.done ? " done" : ""}${late ? " late" : ""}${open ? " open" : ""}`, "data-key": row.key },
      check, text,
      row.kind === "custom" ? h("button", { class: "iconbtn row__del", type: "button", "aria-label": `Delete ${row.title}`, onclick: (e) => { e.stopPropagation(); ctx.removeTask(row, li); } }, K.icon("trash", 15)) : null,
      more);
    const toggle = () => {
      const isOpen = li.classList.toggle("open");
      more.setAttribute("aria-expanded", String(isOpen));
      ctx.state.detailKey = isOpen ? row.key : null;
      li.parentNode?.querySelectorAll(".row.open").forEach((o) => { if (o !== li) { o.classList.remove("open"); o.querySelector(".row__more")?.setAttribute("aria-expanded", "false"); o.querySelector(".detail")?.remove(); } });
      if (isOpen) { const d = taskDetail(row, ctx, li); li.append(d); ctx.reveal?.(d); } else li.querySelector(".detail")?.remove();
    };
    more.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); toggle(); });
    if (open) li.append(taskDetail(row, ctx, li));
    check.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); ctx.checkOff(row, li, check); });
    if (row.url) li.addEventListener("click", (e) => { if (!e.target.closest("a,button,input,textarea,label,.detail")) location.href = row.url; });
    else li.addEventListener("click", (e) => { if (!e.target.closest("a,button,input,textarea,label,.detail")) toggle(); });
    return li;
  }

  function statusBanner() {
    const s = st();
    if (s.status !== "error") return null;
    return h("div", { class: "banner error", role: "alert" }, h("span", { style: { flex: 1 } }, "Couldn't reach Canvas. You may need to sign in again."),
      h("button", { class: "btn small ghost", onclick: () => s.load(true) }, "Try again"));
  }

  const skeletonRows = (n = 4) => h("ul", { class: "rows" }, ...[...Array(n)].map(() => h("li", { class: "row", "aria-hidden": "true" }, h("div", { class: "skeleton", style: { height: "20px", flex: "1" } }))));

  // ---------------- mini calendar (days open Canvas's calendar) ----------------
  function miniCalendar(state, tasks) {
    const box = h("section", { class: "card mcal", "aria-label": "Calendar" });
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const byDay = new Map();
    for (const t of tasks) if (t.due && !t.done) { const k = new Date(t.due).toDateString(); const v = byDay.get(k) || { n: 0, late: false }; v.n++; v.late ||= new Date(t.due) < Date.now(); byDay.set(k, v); }
    const paint = () => {
      const m = state.month;
      const first = new Date(m.getFullYear(), m.getMonth(), 1);
      const start = new Date(first); start.setDate(1 - first.getDay());
      const days = [...Array(42)].map((_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
      const cells = days[35].getMonth() !== m.getMonth() ? days.slice(0, 35) : days;
      const today = new Date().toDateString();
      const nav = (n) => () => { state.month = new Date(m.getFullYear(), m.getMonth() + n, 1); paint(); };
      box.replaceChildren(
        h("div", { class: "mcal__head" }, h("span", {}, m.toLocaleDateString([], { month: "long", year: "numeric" })),
          h("span", {}, h("button", { class: "iconbtn", "aria-label": "Previous month", onclick: nav(-1) }, K.icon("left", 16)),
            h("button", { class: "iconbtn", "aria-label": "Next month", onclick: nav(1) }, K.icon("chevron", 16)))),
        h("div", { class: "mcal__grid" }, ...["S", "M", "T", "W", "T", "F", "S"].map((d) => h("span", { class: "mcal__dow", "aria-hidden": "true" }, d)),
          ...cells.map((d) => {
            const info = byDay.get(d.toDateString());
            return h("a", { class: `mcal__day${d.getMonth() !== m.getMonth() ? " other" : ""}${d.toDateString() === today ? " today" : ""}`,
              href: `/calendar#view_name=month&view_start=${iso(d)}`, "aria-label": `${d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}${info ? `, ${info.n} due` : ""}` },
              h("span", {}, String(d.getDate())), info ? h("b", { class: info.late ? "late" : "" }) : null);
          })));
    };
    paint();
    return box;
  }

  // ---------------- home ----------------
  const views = {};

  views.overview = function (ctx) {
    const s = st();
    const all = s.tasks();
    const now = Date.now();
    const open = all.filter((t) => !t.done);
    const overdue = open.filter((t) => t.due && new Date(t.due) < now && K.dayDiff(t.due) < 0);
    const today = open.filter((t) => t.due && K.dayDiff(t.due) === 0);
    const upcoming = open.filter((t) => !t.due || (K.dayDiff(t.due) > 0 && K.dayDiff(t.due) <= 14));
    const done = all.filter((t) => t.done && (!t.due || K.dayDiff(t.due) > -14)).reverse().slice(0, 20);
    const state = ctx.state.overview ||= { tab: "today", more: false, month: new Date(new Date().getFullYear(), new Date().getMonth(), 1) };

    const groups = {
      today: [["Overdue", overdue, "late"], ["Today", today, ""]],
      upcoming: [["Tomorrow", upcoming.filter((t) => t.due && K.dayDiff(t.due) === 1), ""],
        ["This week", upcoming.filter((t) => t.due && K.dayDiff(t.due) > 1 && K.dayDiff(t.due) <= 7), ""],
        ["Next week", upcoming.filter((t) => t.due && K.dayDiff(t.due) > 7), ""],
        ["No date", upcoming.filter((t) => !t.due), ""]],
      done: [["Recently done", done, ""]],
    };
    const counts = { today: overdue.length + today.length, upcoming: upcoming.length, done: 0 };

    const list = h("ul", { class: "rows" });
    const ink = h("span", { class: "tabs__ink", "aria-hidden": "true" });
    const tabs = h("div", { class: "tabs ink", role: "tablist", "aria-label": "To-do" });
    const addForm = h("form", { class: "addrow", hidden: true, onsubmit: async (e) => {
      e.preventDefault();
      const title = addForm.elements.title.value.trim();
      if (!title) return addForm.elements.title.focus();
      const due = addForm.elements.due.value;
      await s.addTask({ title, due: due ? new Date(`${due}T23:59`).toISOString() : null, courseId: "" });
      addForm.reset(); addForm.elements.title.focus();
    } },
      h("input", { class: "input", name: "title", placeholder: "Task name", "aria-label": "Task name", autocomplete: "off" }),
      h("input", { class: "input", name: "due", type: "date", "aria-label": "Due date" }),
      h("button", { class: "btn", type: "submit" }, "Add task"),
      h("button", { class: "btn ghost", type: "button", onclick: () => { addForm.hidden = true; addBtn.hidden = false; } }, "Cancel"));
    const addBtn = h("button", { class: "addrow-btn", type: "button", onclick: () => { addForm.hidden = false; addBtn.hidden = true; addForm.elements.title.focus(); } }, K.icon("plus", 16), "Add task");

    const paint = () => {
      tabs.replaceChildren(...[["today", "Today"], ["upcoming", "Upcoming"], ["done", "Done"]].map(([k, l]) =>
        h("button", { class: "tab", role: "tab", type: "button", "aria-selected": String(state.tab === k), onclick: () => { if (state.tab !== k) { state.tab = k; state.more = false; paint(); } } },
          l, counts[k] ? h("span", { class: "count" }, String(counts[k])) : null)), ink);
      ctx.slideInk(tabs, ink);
      const out = [];
      for (const [label, rows, tone] of groups[state.tab]) {
        if (!rows.length) continue;
        const cap = label === "Overdue" && !state.more ? 5 : 50;
        out.push(h("li", { class: `group-label${tone ? " " + tone : ""}` }, label, h("span", {}, String(rows.length))));
        const timeOnly = label === "Today" || label === "Tomorrow";
        out.push(...rows.slice(0, cap).map((r) => taskRow(r, ctx, { timeOnly })));
        if (rows.length > cap) out.push(h("li", {}, h("button", { class: "addrow-btn", type: "button", onclick: () => { state.more = true; paint(); } }, K.icon("chevron", 16), `Show ${rows.length - cap} more`)));
      }
      if (!out.length) out.push(h("li", { class: "empty" }, h("strong", {}, state.tab === "done" ? "Nothing checked off yet" : state.tab === "today" ? "Nothing due today" : "Nothing coming up"),
        h("span", {}, state.tab === "today" && upcoming.length ? `${upcoming.length} coming up in the next two weeks.` : "You're all caught up.")));
      list.replaceChildren(...out);
    };
    paint();

    const subParts = [new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })];
    if (today.length) subParts.push(h("b", {}, `${today.length} due today`));
    if (overdue.length) subParts.push(h("span", { class: "late" }, `${overdue.length} overdue`));

    const graded = visibleCourses().map((c) => ({ c, g: s.grade(c.id) })).filter((x) => x.g);
    const anns = s.data.announcements.slice(0, 3);

    return h("div", { class: "page" },
      statusBanner(),
      h("div", { class: "hero" }, h("div", {},
        h("h1", {}, `${K.greeting()}, ${s.firstName()}`),
        h("p", { class: "sub" }, ...subParts.flatMap((p, i) => (i ? [h("span", { class: "dotsep", "aria-hidden": "true" }, "·"), p] : [p]))))),
      h("div", { class: "grid-main" },
        h("section", { "aria-label": "To-do" }, tabs, s.status === "loading" ? skeletonRows() : list, state.tab !== "done" ? [addBtn, addForm] : null),
        h("aside", { class: "stack", "aria-label": "At a glance" },
          miniCalendar(state, all),
          graded.length ? h("section", { class: "card", "aria-label": "Grades" },
            h("div", { class: "card__head" }, h("h3", {}, "Grades"), h("button", { class: "linkbtn", type: "button", onclick: () => ctx.go("grades") }, "What-if", K.icon("chevron", 14))),
            h("div", { class: "card__body" }, ...graded.map(({ c, g }) => {
              const letter = g.letter || Commons.letterFor(g.pct, S().gpaScale)?.letter || "";
              return h("button", { class: "gl", type: "button", onclick: () => ctx.go("grades", { course: c.id }) },
                h("div", { class: "gl__row" }, dot(c.id), h("span", {}, s.short(c.id)), h("b", {}, letter), h("em", {}, `${g.pct.toFixed(1)}%`)));
            }))) : null,
          anns.length ? h("section", { class: "card", "aria-label": "Announcements" },
            h("div", { class: "card__head" }, h("h3", {}, "Announcements")),
            h("div", { class: "card__body" }, ...anns.map((a) => {
              const cid = (a.context_code || "").replace("course_", "");
              return h("a", { class: "announce", href: a.html_url },
                h("strong", {}, a.title),
                h("span", { class: "row__meta" }, dot(cid), s.short(cid), h("span", { class: "sep" }, "·"), new Date(a.posted_at || a.created_at).toLocaleDateString([], { month: "short", day: "numeric" })));
            }))) : null)));
  };

  // ---------------- Grades: what-if + goal per course, and GPA ----------------
  const wiCache = new Map(); // courseId -> Promise<{ groups, weighted }>
  function loadCourseGrades(cid) {
    if (!wiCache.has(cid)) {
      wiCache.set(cid, Promise.all([CanvasAPI.assignmentGroups(cid), CanvasAPI.request(`/courses/${cid}`)])
        .then(([groups, course]) => ({ groups: groups || [], weighted: !!course?.apply_assignment_group_weights }))
        .catch((e) => { wiCache.delete(cid); throw e; }));
    }
    return wiCache.get(cid);
  }
  const fmtPct = (n) => (n == null ? "–" : `${n.toFixed(1)}%`);
  const letterOf = (n) => (n == null ? "" : Commons.letterFor(n, S().gpaScale)?.letter || "");

  function whatIfPanel(cid, state) {
    const G = window.CommonsGrades;
    const s = st();
    const ov = (state.overrides[cid] ||= {});
    const box = h("section", { class: "card wi__panel", "aria-label": `What-if for ${s.short(cid)}` },
      h("div", { class: "card__body" }, ...[...Array(5)].map(() => h("div", { class: "skeleton", style: { height: "28px", margin: "8px 0" } }))));
    loadCourseGrades(cid).then(({ groups, weighted }) => {
      if (!box.isConnected && box.parentNode == null) return;
      const real = G.totalScore(groups, weighted);
      const nowEl = h("strong", { class: "wi__big" });
      const nowSub = h("span", { class: "wi__sub" });
      const projEl = h("strong", { class: "wi__big" });
      const projSub = h("span", { class: "wi__sub" });
      const goalIn = h("input", { class: "input wi__goal", type: "number", min: 0, max: 150, step: 0.5, placeholder: "90", value: state.goal[cid] ?? "", "aria-label": "Goal percent" });
      const goalOut = h("p", { class: "wi__answer", role: "status" });
      const reset = h("button", { class: "linkbtn", type: "button", hidden: true, onclick: () => {
        for (const k of Object.keys(ov)) delete ov[k];
        box.querySelectorAll(".wi__score").forEach((i) => { i.value = ""; i.closest(".wi__row").classList.remove("edited"); });
        groupEls.forEach((f) => f()); paint();
      } }, "Clear changes");
      const paint = () => {
        const t = G.totalScore(groups, weighted, ov);
        const edited = Object.keys(ov).length > 0;
        nowEl.textContent = fmtPct(real); nowSub.textContent = letterOf(real) || "No grades yet";
        projEl.textContent = edited ? fmtPct(t) : "–";
        const diff = edited && t != null && real != null ? t - real : 0;
        projSub.textContent = edited ? `${letterOf(t)}${Math.abs(diff) > 0.005 ? `  ${diff > 0 ? "+" : ""}${diff.toFixed(1)}` : ""}` : "Type scores below";
        projSub.className = `wi__sub${diff > 0.005 ? " up" : diff < -0.005 ? " down" : ""}`;
        reset.hidden = !edited;
        const target = Number(goalIn.value);
        state.goal[cid] = goalIn.value;
        if (!goalIn.value) { goalOut.textContent = "Set a goal to see what you need on the work that's left."; goalOut.className = "wi__answer"; return; }
        const r = G.neededFor(target, groups, weighted, ov);
        goalOut.className = `wi__answer ${r.impossible ? "bad" : "good"}`;
        goalOut.textContent = r.none ? (edited ? (t >= target ? `With these scores you'd reach ${target}%.` : `With these scores you'd finish at ${fmtPct(t)}, short of ${target}%.`) : "Everything is graded, so this one is locked in.")
          : r.impossible ? `Out of reach: even 100% on the ${r.count} assignments left won't get you to ${target}%.`
          : r.pct === 0 ? `You've already locked in ${target}%.`
          : `Average ${r.pct.toFixed(1)}% on the ${r.count} assignment${r.count === 1 ? "" : "s"} left.`;
      };
      goalIn.addEventListener("input", paint);

      const groupEls = [];
      const groupsBox = h("div", { class: "wi__groups" });
      for (const g of groups) {
        const items = (g.assignments || []).filter((a) => !a.omit_from_final_grade);
        if (!items.length) continue;
        const gp = h("span", { class: "wi__gpct" });
        const upd = () => { gp.textContent = fmtPct(G.totalScore([g], false, ov)); };
        groupEls.push(upd); upd();
        groupsBox.append(h("div", { class: "wi__group" },
          h("div", { class: "wi__ghead" }, h("strong", {}, g.name), weighted && g.group_weight ? h("span", { class: "muted" }, `${g.group_weight}% of grade`) : null, gp),
          h("ul", { class: "wi__rows" }, ...items.map((a) => {
            const sub = a.submission || {};
            const graded = sub.score != null;
            const input = h("input", { class: "input wi__score", type: "number", step: "any", min: 0, inputmode: "decimal",
              placeholder: sub.excused ? "Ex" : graded ? String(+Number(sub.score).toFixed(2)) : "–", value: ov[a.id] ?? "", disabled: !!sub.excused,
              "aria-label": `What-if score for ${a.name}, out of ${a.points_possible ?? 0}` });
            const li = h("li", { class: `wi__row${a.id in ov ? " edited" : ""}${graded ? "" : " ungraded"}` },
              h("a", { href: a.html_url, class: "wi__name" }, a.name),
              h("span", { class: "wi__state" }, sub.excused ? "Excused" : graded ? "" : "Not graded"),
              h("span", { class: "wi__out" }, input, h("span", {}, `/ ${a.points_possible ?? 0}`)));
            input.addEventListener("input", () => {
              if (input.value === "") delete ov[a.id]; else ov[a.id] = Number(input.value);
              li.classList.toggle("edited", input.value !== "");
              upd(); paint();
            });
            return li;
          }))));
      }
      paint();
      box.replaceChildren(
        h("div", { class: "card__head" }, h("h3", {}, dot(cid), s.short(cid)), h("a", { class: "linkbtn", href: `/courses/${cid}/grades` }, "Canvas grades", K.icon("external", 13))),
        h("div", { class: "wi__summary" },
          h("div", { class: "wi__stat" }, h("span", {}, "Now"), nowEl, nowSub),
          h("div", { class: "wi__stat" }, h("span", {}, "What-if"), projEl, projSub),
          h("label", { class: "wi__stat wi__goalbox" }, h("span", {}, "Goal"), h("span", { class: "wi__goalin" }, goalIn, "%"), goalOut)),
        h("div", { class: "wi__hint" }, h("span", {}, `Type any score to try it. ${weighted ? "Category weights" : "Total points"} count like Canvas; nothing is sent.`), reset),
        groupsBox.childNodes.length ? groupsBox : h("p", { class: "empty" }, "No assignments in this course yet."));
    }).catch(() => {
      box.replaceChildren(h("div", { class: "banner error" }, h("span", { style: { flex: 1 } }, "Couldn't load this course's assignments."),
        h("a", { class: "btn small ghost", href: `/courses/${cid}/grades` }, "Open in Canvas")));
    });
    return box;
  }

  function gpaPanel() {
    const s = st();
    const cfg = S();
    const rows = visibleCourses().map((c) => {
      const id = String(c.id), g = s.grade(id);
      const l = g ? Commons.letterFor(g.pct, cfg.gpaScale) : null;
      return { id, name: s.short(id), pct: g?.pct ?? null, letter: g?.letter || l?.letter, points: g ? l?.points : null,
        weight: cfg.gpaWeights?.[id] || "regular", credits: cfg.gpaCredits?.[id] ?? 1 };
    });
    const stats = h("div", { class: "stat-row" });
    const paintStats = () => {
      const r = window.CommonsGrades.computeGpa(rows, S());
      const f = (n) => (n == null ? "—" : n.toFixed(2));
      stats.replaceChildren(
        h("div", { class: "stat" }, h("span", {}, "Unweighted"), h("strong", {}, f(r.term))),
        h("div", { class: "stat" }, h("span", {}, "Weighted"), h("strong", {}, f(r.weighted))),
        h("div", { class: "stat" }, h("span", {}, "Cumulative"), h("strong", {}, f(r.cumulative))));
    };
    paintStats();
    const prior = cfg.gpaPrior || { gpa: 0, credits: 0 };
    const pg = h("input", { class: "input", type: "number", min: 0, max: 5, step: 0.01, value: prior.gpa, style: { width: "80px" }, "aria-label": "GPA before this term" });
    const pc = h("input", { class: "input", type: "number", min: 0, step: 1, value: prior.credits, style: { width: "80px" }, "aria-label": "Credits before this term" });
    const savePrior = () => Commons.save({ gpaPrior: { gpa: Number(pg.value) || 0, credits: Number(pc.value) || 0 } }).then(paintStats);
    pg.addEventListener("change", savePrior); pc.addEventListener("change", savePrior);
    return h("div", { class: "gpa" },
      stats,
      h("section", { class: "card", "aria-label": "Courses" },
        h("table", { class: "table" },
          h("thead", {}, h("tr", {}, h("th", {}, "Course"), h("th", {}, "Grade"), h("th", {}, "Credits"), h("th", {}, "Level"))),
          h("tbody", {}, ...rows.map((r) => {
            const credits = h("input", { class: "input", type: "number", min: 0, max: 10, step: 0.5, value: r.credits, style: { width: "72px" }, "aria-label": `${r.name} credits` });
            credits.addEventListener("change", () => { r.credits = Number(credits.value) || 0; Commons.save({ gpaCredits: { ...S().gpaCredits, [r.id]: r.credits } }).then(paintStats); });
            const lvl = h("select", { class: "select", "aria-label": `${r.name} level` }, ...[["regular", "Regular"], ["honors", "Honors"], ["ap", "AP / IB"], ["none", "Not counted"]].map(([v, l]) => h("option", { value: v, ...(v === r.weight ? { selected: true } : {}) }, l)));
            lvl.addEventListener("change", () => { r.weight = lvl.value; Commons.save({ gpaWeights: { ...S().gpaWeights, [r.id]: r.weight } }).then(paintStats); });
            return h("tr", {},
              h("td", {}, h("a", { class: "gpa-course", href: `/courses/${r.id}/grades` }, dot(r.id), r.name)),
              h("td", {}, r.pct == null ? h("span", { class: "muted" }, "—") : h("strong", {}, `${r.letter || ""} ${r.pct.toFixed(1)}%`)),
              h("td", {}, credits), h("td", {}, lvl));
          })))),
      h("section", { class: "card" }, h("div", { class: "field" },
        h("div", { class: "field__text" }, h("strong", {}, "Before this term"), h("span", {}, "Your GPA and credits so far, for the cumulative number.")),
        h("div", { style: { display: "flex", gap: "8px", alignItems: "center" } }, pg, h("span", { class: "small muted" }, "GPA over"), pc, h("span", { class: "small muted" }, "credits")))));
  }

  views.grades = function (ctx) {
    const s = st();
    const courses = visibleCourses();
    const state = ctx.state.grades ||= { tab: "whatif", course: null, overrides: {}, goal: {} };
    if (ctx.params.course) { state.course = String(ctx.params.course); state.tab = "whatif"; ctx.params.course = null; }
    if (!state.course || !courses.some((c) => String(c.id) === state.course)) state.course = courses[0] ? String(courses[0].id) : null;
    const ink = h("span", { class: "tabs__ink", "aria-hidden": "true" });
    const tabs = h("div", { class: "tabs ink", role: "tablist", "aria-label": "Grades" });
    const body = h("div");
    const paint = () => {
      tabs.replaceChildren(...[["whatif", "What-if"], ["gpa", "GPA"]].map(([k, l]) =>
        h("button", { class: "tab", role: "tab", type: "button", "aria-selected": String(state.tab === k), onclick: () => { if (state.tab !== k) { state.tab = k; paint(); } } }, l)), ink);
      ctx.slideInk(tabs, ink);
      if (state.tab === "gpa") { body.replaceChildren(gpaPanel()); return; }
      if (!courses.length) { body.replaceChildren(s.status === "loading" ? skeletonRows() : h("p", { class: "empty" }, "No courses yet.")); return; }
      const list = h("nav", { class: "wi__courses", "aria-label": "Courses" }, ...courses.map((c) => {
        const id = String(c.id), g = s.grade(id), edited = Object.keys(state.overrides[id] || {}).length;
        return h("button", { type: "button", class: "wi__course", "aria-current": id === state.course ? "true" : null, onclick: () => { state.course = id; paint(); } },
          dot(id), h("span", { class: "wi__cname" }, s.short(id)), edited ? h("span", { class: "wi__dotedit", title: "Has what-if changes" }) : null,
          h("span", { class: "wi__cgrade" }, g ? (g.letter || letterOf(g.pct) || fmtPct(g.pct)) : "–"));
      }));
      body.replaceChildren(h("div", { class: "wi" }, list, whatIfPanel(state.course, state)));
    };
    paint();
    return h("div", { class: "page" }, statusBanner(),
      h("div", { class: "hero" }, h("div", {}, h("h1", {}, "Grades"), h("p", { class: "sub" }, "Try scores before they happen, and see what you need to hit your goal."))),
      tabs, body);
  };

  // ---------------- focus timer ----------------
  views.focus = function (ctx) {
    const F = ctx.focus;
    const f = F.get();
    if (ctx.params.task) { F.task(ctx.params.task); ctx.params.task = null; }
    const open = st().tasks().filter((t) => !t.done);
    const current = open.find((t) => t.key === f.task);
    const R = 108, C = 2 * Math.PI * R;
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 240 240"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("class", "ring");
    const mk = (cls) => { const c = document.createElementNS(SVG, "circle"); c.setAttribute("class", cls); c.setAttribute("cx", "120"); c.setAttribute("cy", "120"); c.setAttribute("r", String(R)); svg.append(c); return c; };
    mk("ring__track"); const prog = mk("ring__prog");
    prog.style.strokeDasharray = String(C);
    const time = h("strong", { class: "focus__time", role: "timer", "aria-live": "off" });
    const paintRing = () => {
      const left = F.remaining(), total = F.total();
      time.textContent = F.clock(left);
      prog.style.strokeDashoffset = String(C * (1 - (total ? (total - left) / total : 0)));
    };
    paintRing();
    if (F.running()) { const iv = setInterval(() => { if (!time.isConnected) return clearInterval(iv); paintRing(); }, 1000); }
    const pick = h("select", { class: "select", "aria-label": "What are you working on?" },
      h("option", { value: "" }, "Nothing picked"),
      ...open.slice(0, 40).map((t) => h("option", { value: t.key, ...(t.key === f.task ? { selected: true } : {}) }, `${t.title}${t.courseId ? " · " + st().short(t.courseId) : ""}`)));
    pick.addEventListener("change", () => { F.task(pick.value); ctx.go("focus"); });
    const mins = h("input", { class: "input", type: "number", min: 5, max: 120, step: 5, value: S().focusMinutes || 25, style: { width: "72px" }, "aria-label": "Focus length in minutes" });
    mins.addEventListener("change", () => { const m = Math.min(120, Math.max(5, Number(mins.value) || 25)); Commons.save({ focusMinutes: m }).then(() => { if (f.mode === "focus" && !F.running()) F.reset(); }); });
    const running = F.running();
    return h("div", { class: "page" },
      h("div", { class: "hero" }, h("div", {}, h("h1", {}, "Focus"), h("p", { class: "sub" }, f.done ? `${f.done} session${f.done === 1 ? "" : "s"} done today` : "Work in short rounds with breaks between."))),
      h("div", { class: "focus" },
        h("div", { class: "seg", role: "radiogroup", "aria-label": "Timer mode" }, ...Object.entries(F.MODES).map(([k, m]) =>
          h("button", { type: "button", role: "radio", "aria-checked": String(f.mode === k), onclick: () => F.mode(k) }, m.label))),
        h("div", { class: "focus__dial" }, svg, h("div", { class: "focus__center" }, time, h("span", {}, current ? current.title : F.MODES[f.mode].label))),
        h("div", { class: "focus__controls" },
          h("button", { class: "btn big", type: "button", onclick: () => (running ? F.pause() : F.start()) }, K.icon(running ? "pause" : "play", 16), running ? "Pause" : F.remaining() < F.total() ? "Resume" : "Start"),
          h("button", { class: "btn ghost big", type: "button", onclick: () => F.reset(), disabled: !running && F.remaining() === F.total() }, "Reset")),
        h("section", { class: "card focus__opts" },
          h("label", { class: "field" }, h("span", { class: "field__text" }, h("strong", {}, "Working on")), pick),
          h("label", { class: "field" }, h("span", { class: "field__text" }, h("strong", {}, "Focus length")), h("span", { class: "inline" }, mins, h("span", { class: "muted small" }, "min"))),
          current?.url ? h("div", { class: "field" }, h("span", { class: "field__text" }, h("span", {}, "The timer keeps going while you work in Canvas.")), h("a", { class: "btn small ghost", href: current.url }, "Open assignment")) : null)));
  };

  // ---------------- notes ----------------
  views.notes = function (ctx) {
    const s = st();
    let notes = [...(S().notesList || [])].sort((a, b) => b.updated - a.updated);
    const blank = () => ({ id: "n" + Date.now(), title: "", body: "", courseId: "", updated: Date.now() });
    if (!notes.length) { notes = [blank()]; Commons.save({ notesList: notes }); }
    let current = notes.find((n) => n.id === ctx.params.id) || notes[0];
    const listBox = h("div", { class: "notes__items" });
    const search = h("input", { class: "input", type: "search", placeholder: "Search notes", "aria-label": "Search notes" });
    const editor = h("div", { class: "notes__editor" });
    const saved = h("span", { class: "small muted", "aria-live": "polite" });
    let t;
    const persist = () => { clearTimeout(t); t = setTimeout(() => { Commons.save({ notesList: notes }); saved.textContent = "Saved"; }, 400); };
    const paintList = () => {
      const q = search.value.toLowerCase();
      listBox.replaceChildren(...notes.filter((n) => !q || (n.title + n.body).toLowerCase().includes(q)).map((n) =>
        h("button", { class: "note-item", type: "button", "aria-current": String(n === current), onclick: () => { current = n; paintList(); paintEditor(); } },
          h("strong", {}, n.title || "Untitled"), h("span", { class: "small muted" }, `${n.courseId ? s.short(n.courseId) + " · " : ""}${new Date(n.updated).toLocaleDateString([], { month: "short", day: "numeric" })}`))));
    };
    const paintEditor = () => {
      if (!current) { editor.replaceChildren(h("div", { class: "empty" }, h("strong", {}, "No note selected"))); return; }
      const title = h("input", { class: "notes__title", value: current.title, placeholder: "Untitled", "aria-label": "Note title" });
      const body = h("textarea", { class: "notes__body", placeholder: "Start writing", "aria-label": "Note" });
      body.value = current.body;
      const course = h("select", { class: "select", "aria-label": "Course" }, h("option", { value: "" }, "No course"),
        ...visibleCourses().map((c) => h("option", { value: c.id, ...(String(c.id) === current.courseId ? { selected: true } : {}) }, s.short(c.id))));
      const upd = () => { Object.assign(current, { title: title.value, body: body.value, courseId: course.value, updated: Date.now() }); saved.textContent = ""; persist(); paintList(); };
      title.addEventListener("input", upd); body.addEventListener("input", upd); course.addEventListener("change", upd);
      editor.replaceChildren(h("div", { style: { display: "flex", gap: "8px", alignItems: "center" } }, course, h("span", { style: { flex: 1 } }), saved,
        h("button", { class: "iconbtn", type: "button", "aria-label": "Delete note", onclick: () => { notes = notes.filter((n) => n !== current); current = notes[0]; Commons.save({ notesList: notes }); paintList(); paintEditor(); } }, K.icon("trash", 16))),
        title, body);
    };
    search.addEventListener("input", paintList);
    paintList(); paintEditor();
    return h("div", { class: "page" },
      h("div", { class: "hero" }, h("h1", {}, "Notes"),
        h("button", { class: "btn", type: "button", onclick: () => { const n = blank(); notes.unshift(n); current = n; Commons.save({ notesList: notes }); paintList(); paintEditor(); editor.querySelector(".notes__title")?.focus(); } }, K.icon("plus", 15), "New note")),
      h("section", { class: "card notes" }, h("div", { class: "notes__list" }, search, listBox), editor));
  };

  // ---------------- settings popup ----------------
  function settingsDialog(ctx, startTab = "look") {
    const T = CommonsThemes.THEMES;
    let tab = startTab;
    const body = h("div", { class: "modal__body" });
    const tabsEl = h("div", { class: "tabs", role: "tablist" });
    const sw = (key, label, hint) => {
      const el = h("input", { type: "checkbox", class: "switch", ...(S()[key] ? { checked: true } : {}) });
      el.addEventListener("change", () => Commons.save({ [key]: el.checked }));
      return h("label", { class: "field" }, h("span", { class: "field__text" }, h("strong", {}, label), hint ? h("span", {}, hint) : null), el);
    };
    const paint = () => {
      const cfg = S();
      const active = CommonsThemes.resolve(cfg);
      tabsEl.replaceChildren(...[["look", "Appearance"], ["general", "General"]].map(([k, l]) =>
        h("button", { class: "tab", role: "tab", type: "button", "aria-selected": String(tab === k), onclick: () => { tab = k; paint(); } }, l)));
      if (tab === "look") {
        const auto = cfg.themeSchedule === "system";
        const gallery = h("div", { class: "themes", role: "radiogroup", "aria-label": "Theme" }, ...Object.entries(T).map(([id, t]) =>
          h("button", { type: "button", role: "radio", class: "theme", "aria-checked": String(!auto && cfg.theme === id), "aria-label": t.name,
            onclick: () => Commons.save({ theme: id, themeSchedule: "fixed" }),
            style: { "--pv-bg": t.bg, "--pv-rail": t.rail, "--pv-surface": t.surface, "--pv-accent": t.accent, "--pv-line": t.line } },
            h("span", { class: "theme__pv" }, h("i"), h("div", {}, h("b"), h("b"), h("b"))), h("span", { class: "theme__name" }, t.name))));
        const autoEl = h("input", { type: "checkbox", class: "switch", ...(auto ? { checked: true } : {}) });
        autoEl.addEventListener("change", () => Commons.save({ themeSchedule: autoEl.checked ? "system" : "fixed" }));
        const accent = h("input", { type: "color", value: cfg.accentColor || active.accent, "aria-label": "Accent colour" });
        accent.addEventListener("change", () => Commons.save({ accentColor: accent.value }));
        // Fonts grouped by feel. Anything typed on the full settings page (any Google Font) shows as "Other".
        const TF = CommonsThemes;
        const cur = TF.fontInfo(cfg.customFont).name;
        const groups = [...new Set(TF.FONTS.map((f) => f.group))];
        const font = h("select", { class: "select", "aria-label": "Font" },
          ...groups.map((g) => h("optgroup", { label: g }, ...TF.FONTS.filter((f) => f.group === g).map((f) =>
            h("option", { value: f.name === "Inter" ? "" : f.name, ...(cur === f.name ? { selected: true } : {}) }, f.name)))),
          TF.FONTS.some((f) => f.name === cur) ? null : h("optgroup", { label: "Other" }, h("option", { value: cfg.customFont, selected: true }, cur)));
        const info = TF.fontInfo(cfg.customFont);
        const sample = h("span", { class: "font-sample", style: { fontFamily: TF.fontFamily(cfg.customFont) } }, "Homework 12 is due tomorrow at 11:59 PM");
        font.addEventListener("change", () => { TF.loadFont(font.value, document); sample.style.fontFamily = TF.fontFamily(font.value); Commons.save({ customFont: font.value }); });
        body.replaceChildren(gallery,
          h("div", { class: "card" },
            h("label", { class: "field" }, h("span", { class: "field__text" }, h("strong", {}, "Match my device"), h("span", {}, "Light by day, dark when your device is dark.")), autoEl),
            h("div", { class: "field" }, h("span", { class: "field__text" }, h("strong", {}, "Accent colour")),
              h("span", { style: { display: "flex", gap: "8px", alignItems: "center" } }, cfg.accentColor ? h("button", { class: "linkbtn", type: "button", onclick: () => Commons.save({ accentColor: "" }) }, "Reset") : null, accent)),
            h("div", { class: "field" }, h("span", { class: "field__text" }, h("strong", {}, "Font"), sample, info.note ? h("span", { class: "font-note" }, info.note) : null), font)));
      } else {
        body.replaceChildren(
          h("div", { class: "card" },
            sw("takeover", "Commons sidebar on every Canvas page"),
            sw("openOnHome", "Open Commons on the Canvas home page"),
            sw("reminders", "Due-soon reminders", "A small note on Canvas pages when work is due within a day."),
            sw("reminderNotifications", "Desktop notifications")),
          h("div", { class: "card" },
            sw("cardGrades", "Grades on Canvas course cards"),
            sw("whatIfGrades", "What-if scores on Canvas grade pages"),
            sw("autoExpandModules", "Expand all modules"),
            sw("linkNewTab", "Open outside links in a new tab")));
      }
    };
    paint();
    const el = h("div", { class: "modal", role: "dialog", "aria-modal": "true", "aria-label": "Settings", onclick: (e) => { if (e.target === el) ctx.closeSettings(); } },
      h("div", { class: "modal__box" },
        h("div", { class: "modal__head" }, h("h2", {}, "Settings"), h("button", { class: "iconbtn", type: "button", "aria-label": "Close settings", onclick: () => ctx.closeSettings() }, K.icon("close", 18))),
        tabsEl, body,
        h("div", { class: "modal__foot" },
          h("button", { class: "linkbtn", type: "button", onclick: () => chrome.runtime.sendMessage({ type: "open-options" }) }, "More settings", K.icon("external", 14)),
          h("button", { class: "btn", type: "button", onclick: () => ctx.closeSettings() }, "Done"))));
    el.repaint = paint;
    return el;
  }

  window.CommonsViews = { views, settingsDialog, dueText };
})();
