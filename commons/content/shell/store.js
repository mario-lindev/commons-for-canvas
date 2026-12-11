/* Commons app data: one place that loads Canvas data, caches it and derives tasks. */
(function () {

  // ---------- course-name shortening ----------
  const TERM = /^(?:s(?:em(?:ester)?)?\s?\d|sm\d|q\d|t\d|tri\d|fy|full\s?year|fall|spring|summer|winter|'?\d{2}(?:[-/]'?\d{2,4})?|\d{4}(?:[-/]\d{2,4})?|per(?:iod)?s?\s*[\d,&\s]+|p\d+(?:[-/,&]\d+)*|blk\s?\d|block\s?\d|sec(?:tion)?\s?\d+|\d{3,}|[A-Z]?\d{4,}[A-Z]?)$/i;
  const TRAIL = /(?:\s+(?:s(?:em)?\s?\d|sm\d|q\d|t\d|fy|'?\d{2}[-/]'?\d{2,4}|\d{4}(?:[-/]\d{2,4})?|per(?:iod)?s?\s*[\d,&\s]+|p\d+(?:[-/,&]\d+)*|\(\d+\)|sec(?:tion)?\s?\d+|\d{4,}))+\s*$/i;
  const SCHOOL = /\b(high|high school|hs|middle|ms|elementary|academy|school|district)$/i;
  const SMALL = new Set(["a", "an", "and", "of", "the", "to", "in", "for", "on", "at", "y", "de", "la"]);
  const KEEP = /^(?:[A-Z]{2,4}|I{1,3}|IV|VI{0,3}|AP|IB|ELA|ELD|ASB|AVID|CTE|PE|US|STEM|CS|HL|SL)$/;
  function titleCase(str) {
    const letters = str.replace(/[^A-Za-z]/g, "");
    if (!letters || letters !== letters.toUpperCase()) return str; // only fix SHOUTING names
    if (!/\s/.test(str.trim()) && letters.length <= 6) return str; // a lone acronym: APUSH, AVID
    return str.toLowerCase().split(/(\s+|-|\/)/).map((w, i) => {
      const up = w.toUpperCase();
      if (KEEP.test(up) && (up.length <= 3 || /^(ASB|AVID|STEM|ELA|ELD|CTE)$/.test(up))) return up;
      if (i && SMALL.has(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join("");
  }
  function pickShort(c) {
    const fromName = shortName(c.name), fromCode = shortName(c.course_code);
    // A course code only wins when it reads like words, not like "CHEM-H-101" or "APUSH".
    const codeOk = fromCode && /\s/.test(fromCode) && !/\d{3,}|[A-Za-z]+-[A-Za-z]-/.test(fromCode);
    return (codeOk && (!fromName || fromCode.length < fromName.length) ? fromCode : fromName || fromCode) || c.name || "Course";
  }
  function shortName(raw) {
    if (!raw) return "";
    let parts = String(raw).split(/\s+[-–—|:]\s+|\s*\|\s*/).map((p) => p.trim()).filter(Boolean);
    parts = parts.filter((p, i) => !TERM.test(p) && !(i > 0 && /^(mr|mrs|ms|dr|mx)\.?\s/i.test(p)));
    if (parts.length > 1 && SCHOOL.test(parts[0])) parts.shift();
    let out = (parts[0] || "").replace(TRAIL, "").replace(/\s*\((?:\d+|[A-Z]\d+)\)\s*$/, "").trim();
    // "PE COURSE 1" style codes: drop a trailing "Course N".
    out = out.replace(/\s+course\s+\d+$/i, "").replace(/^introduction to\s+/i, "Intro to ");
    return titleCase(out).replace(/\s{2,}/g, " ").trim();
  }
  const listeners = new Set();
  const CACHE_KEY = "commonsCache:" + location.host;

  const Store = {
    status: "idle", // idle | loading | ready | error
    error: null,
    loadedAt: 0,
    data: { self: null, courses: [], colors: {}, planner: [], missing: [], announcements: [], unread: 0 },

    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    emit() { for (const fn of listeners) try { fn(); } catch (e) { console.warn("[Commons]", e); } },

    async hydrate() {
      try {
        const raw = sessionStorage.getItem(CACHE_KEY) || localStorage.getItem(CACHE_KEY);
        if (!raw) return;
        const cached = JSON.parse(raw);
        if (cached?.data) { this.data = cached.data; this.loadedAt = cached.t; this.status = "ready"; this.emit(); }
      } catch {}
    },

    async load(force = false) {
      if (this.status === "loading") return this._p;
      if (!force && this.status === "ready" && Date.now() - this.loadedAt < 60e3) return;
      if (force) CanvasAPI.clear();
      const wasReady = this.status === "ready";
      this.status = wasReady ? "ready" : "loading";
      this.refreshing = true;
      this.emit();
      this._p = (async () => {
        try {
          const [self, courses, colors, planner, missing, unread, cards] = await Promise.all([
            CanvasAPI.self().catch(() => null),
            CanvasAPI.courses(),
            CanvasAPI.colors().catch(() => ({})),
            CanvasAPI.planner(-21, 75).catch(() => []),
            CanvasAPI.missing().catch(() => []),
            CanvasAPI.request("/conversations/unread_count").catch(() => ({ unread_count: 0 })),
            CanvasAPI.dashboardCards().catch(() => []),
          ]);
          const order = new Map((cards || []).map((c, i) => [String(c.id), i]));
          const studentCourses = courses
            .filter((c) => !c.access_restricted_by_date && c.name)
            .filter((c) => !order.size || order.has(String(c.id)))
            .sort((a, b) => (order.get(String(a.id)) ?? 999) - (order.get(String(b.id)) ?? 999));
          const ids = studentCourses.slice(0, 20).map((c) => `context_codes[]=course_${c.id}`).join("&");
          const start = new Date(Date.now() - 21 * 864e5).toISOString();
          const announcements = ids
            ? await CanvasAPI.request(`/announcements?${ids}&start_date=${start}&end_date=${new Date().toISOString()}&per_page=20`, { all: false }).catch(() => [])
            : [];
          this.data = {
            self, courses: studentCourses, colors: colors?.custom_colors || {}, planner, missing,
            announcements: (announcements || []).slice(0, 20), unread: Number(unread?.unread_count) || 0,
          };
          this.status = "ready"; this.error = null; this.loadedAt = Date.now();
          try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: this.loadedAt, data: this.data })); } catch {}
        } catch (err) {
          this.error = err;
          if (!wasReady) this.status = "error";
          console.warn("[Commons] load failed", err);
        } finally {
          this.refreshing = false;
          this.emit();
        }
      })();
      return this._p;
    },

    // ---------- lookups ----------
    course(id) { return this.data.courses.find((c) => String(c.id) === String(id)); },
    color(id) { return this.data.colors[`course_${id}`] || "#6b8f7e"; },
    // Short, human course name: "ACCELERATED ALGEBRA 2 - 004114 - Guo - SM1" -> "Accelerated Algebra 2".
    short(id) {
      const c = this.course(id);
      if (!c) return "";
      const nick = Commons.settings.cardNicknames?.[String(id)];
      if (nick) return nick;
      const k = `${c.id}|${c.name}|${c.course_code}`;
      if (this._short?.[k]) return this._short[k];
      const best = pickShort(c);
      (this._short ||= {})[k] = best;
      return best;
    },
    code(id) { return this.short(id); },
    // Courses the student hasn't hidden, in the order they dragged them into.
    visibleCourses() {
      const s = Commons.settings;
      const hid = new Set((s.hiddenCourses || []).map(String));
      const order = (s.courseOrder || []).map(String);
      const rank = (id) => { const i = order.indexOf(String(id)); return i < 0 ? 1e6 : i; };
      return this.data.courses.filter((c) => !hid.has(String(c.id))).map((c, i) => [c, i])
        .sort((a, b) => rank(a[0].id) - rank(b[0].id) || a[1] - b[1]).map((x) => x[0]);
    },
    orderedCourses() { // every course, visible first in order, for the settings list
      const vis = this.visibleCourses();
      return [...vis, ...this.data.courses.filter((c) => !vis.includes(c))];
    },
    name(id) { const c = this.course(id); return c ? c.name : ""; },
    grade(id) {
      const c = this.course(id);
      const e = c?.enrollments?.find((x) => x.type === "student") || c?.enrollments?.[0];
      if (!e) return null;
      const pct = e.computed_current_score ?? e.current_period_computed_current_score;
      const letter = e.computed_current_grade ?? e.current_period_computed_current_grade;
      return pct == null ? null : { pct: Number(pct), letter };
    },
    firstName() {
      const n = this.data.self?.short_name || this.data.self?.name || "";
      return n.split(/\s+/)[0] || "there";
    },

    // ---------- tasks ----------
    keyOf(it) { return `${it.plannable_type}_${it.plannable_id}`; },
    tasks() {
      const s = Commons.settings;
      const meta = s.taskMeta || {};
      const rows = [];
      const seen = new Set();
      for (const m of this.data.missing || []) {
        const key = `assignment_${m.id}`;
        seen.add(key);
        rows.push({ key, kind: "canvas", missing: true, type: "assignment", title: m.name, url: m.html_url, due: m.due_at,
          courseId: String(m.course_id), points: m.points_possible, done: !!s.todoDone?.[key], assignmentId: m.id, meta: meta[key] || {} });
      }
      for (const it of this.data.planner || []) {
        if (!it.plannable_date || it.plannable_type === "announcement") continue;
        const key = this.keyOf(it);
        if (seen.has(key)) continue;
        seen.add(key);
        const done = !!(it.planner_override?.marked_complete || it.submissions?.submitted || it.submissions?.graded || s.todoDone?.[key]);
        rows.push({ key, kind: "canvas", item: it, type: it.plannable_type, title: it.plannable?.title || "Untitled", url: it.html_url,
          due: it.plannable_date, courseId: String(it.course_id || ""), points: it.plannable?.points_possible, done,
          submitted: !!it.submissions?.submitted, assignmentId: it.plannable?.assignment_id || (it.plannable_type === "assignment" ? it.plannable_id : null),
          meta: meta[key] || {} });
      }
      for (const t of s.customTasks || []) {
        rows.push({ key: t.id, kind: "custom", type: "task", title: t.title, due: t.due, courseId: t.courseId || "", done: !!t.done, task: t,
          meta: { subtasks: t.subtasks || [], minutes: t.minutes, notes: t.notes } });
      }
      return rows.sort((a, b) => (a.due ? +new Date(a.due) : Infinity) - (b.due ? +new Date(b.due) : Infinity));
    },

    estimate(row) {
      if (row.meta?.minutes) return Number(row.meta.minutes);
      return { quiz: 30, discussion_topic: 20, wiki_page: 15, calendar_event: 0, planner_note: 15, task: 30 }[row.type] ?? 45;
    },

    async setDone(row, done) {
      const s = Commons.settings;
      if (row.kind === "custom") {
        await Commons.save({ customTasks: s.customTasks.map((t) => (t.id === row.key ? { ...t, done } : t)) });
      } else {
        const todoDone = { ...(s.todoDone || {}) };
        if (done) todoDone[row.key] = Date.now(); else delete todoDone[row.key];
        await Commons.save({ todoDone });
        if (row.item) {
          CanvasAPI.markPlannerDone(row.item, done).then((ov) => {
            if (ov && ov.id) row.item.planner_override = ov;
          }).catch(() => {});
          row.item.planner_override = { ...(row.item.planner_override || {}), marked_complete: done };
        }
      }
      window.dispatchEvent(new Event("commons:planner-changed"));
      this.emit();
    },

    async saveMeta(row, patch) {
      const s = Commons.settings;
      if (row.kind === "custom") {
        await Commons.save({ customTasks: s.customTasks.map((t) => (t.id === row.key ? { ...t, ...patch } : t)) });
      } else {
        const taskMeta = { ...(s.taskMeta || {}) };
        taskMeta[row.key] = { ...(taskMeta[row.key] || {}), ...patch };
        await Commons.save({ taskMeta });
      }
      this.emit();
    },

    async addTask(task) {
      const t = { id: "custom_" + Date.now(), done: false, subtasks: [], ...task };
      await Commons.save({ customTasks: [...(Commons.settings.customTasks || []), t] });
      this.emit();
      return t;
    },

    async removeTask(id) {
      await Commons.save({ customTasks: (Commons.settings.customTasks || []).filter((t) => t.id !== id) });
      this.emit();
    },
  };

  Store.shortName = shortName;
  Store.shortFor = pickShort;
  window.CommonsStore = Store;
})();
