/* Fake chrome.* + Canvas API for testing content scripts outside the extension. */
(function () {
  const mem = { sync: JSON.parse(localStorage.getItem("shim-sync") || "{}"), local: JSON.parse(localStorage.getItem("shim-local") || "{}") };
  const listeners = [];
  const area = (name) => ({
    async get(keys) { if (keys == null) return { ...mem[name] }; const ks = typeof keys === "string" ? [keys] : Array.isArray(keys) ? keys : Object.keys(keys); return Object.fromEntries(ks.filter((k) => k in mem[name]).map((k) => [k, mem[name][k]])); },
    async set(obj) { const changes = {}; for (const [k, v] of Object.entries(obj)) { changes[k] = { oldValue: mem[name][k], newValue: v }; mem[name][k] = v; } localStorage.setItem("shim-" + name, JSON.stringify(mem[name])); listeners.forEach((l) => l(changes, name)); },
    async remove(keys) { for (const k of [].concat(keys)) delete mem[name][k]; localStorage.setItem("shim-" + name, JSON.stringify(mem[name])); },
    async clear() { mem[name] = {}; localStorage.removeItem("shim-" + name); },
  });
  window.chrome = {
    storage: { sync: area("sync"), local: area("local"), onChanged: { addListener: (f) => listeners.push(f) } },
    runtime: { getURL: (p) => "/commons/" + p, getManifest: () => ({ version: "2.0.0" }), sendMessage: async (m) => { (window.__sent ||= []).push(m); }, onMessage: { addListener() {} } },
  };
  window.__setSettings = (patch) => chrome.storage.sync.set(patch);

  const now = Date.now(), H = 3600e3, D = 864e5;
  const at = (ms) => new Date(now + ms).toISOString();
  const courses = [
    { id: "101", name: "ACCELERATED ALGEBRA 2 - 004114 - Guo - SM1", course_code: "ACCELERATED ALGEBRA 2 - 004114 - Guo - SM1", term: { id: 9, name: "2026/2027 SM1", end_at: "2027-01-29T08:00:00Z" }, enrollments: [{ type: "student", computed_current_score: 94.2, computed_current_grade: "A" }] },
    { id: "102", name: "Biology (H) P4 Sem1 2026-27", course_code: "Biology (H) P4 Sem1 2026-27", term: { id: 9, name: "2026/2027 SM1", end_at: "2027-01-29T08:00:00Z" }, enrollments: [{ type: "student", computed_current_score: 88.5, computed_current_grade: null }] },
    { id: "103", name: "Introduction to Ethnic Studies - 006150 - Gillis - Period 2 & 6", course_code: "Introduction to Ethnic Studies - 006150 - Gillis", term: { id: 9, name: "2026/2027 SM1", end_at: "2027-01-29T08:00:00Z" }, enrollments: [{ type: "student", computed_current_score: 96.8, computed_current_grade: "A" }] },
    { id: "104", name: "Clase 3 Español 3 SM1 2026", course_code: "SPANISH 3 - 002572 - Gutierrez", term: { id: 9, name: "2026/2027 SM1", end_at: "2027-01-29T08:00:00Z" }, enrollments: [{ type: "student", computed_current_score: 79.1, computed_current_grade: "C+" }] },
    { id: "105", name: "LELAND HIGH - ASB Student Activities '26-27", course_code: "LELAND HIGH - ASB Student Activities '26-27", term: { id: 9, name: "2026/2027 SM1", end_at: "2027-01-29T08:00:00Z" }, enrollments: [{ type: "student" }] },
    { id: "106", name: "PE - Ray - Periods 1,3,5,2,4 - SM1", course_code: "PE COURSE 1 - 005042 - Ray", term: { id: 9, name: "2026/2027 SM1", end_at: "2027-01-29T08:00:00Z" }, enrollments: [{ type: "student", computed_current_score: 94.2, computed_current_grade: "A" }] },
  ];
  const p = (id, cid, title, ms, extra = {}) => ({ plannable_id: id, plannable_type: "assignment", course_id: cid, context_name: courses.find((c) => c.id === cid).name, plannable_date: at(ms), html_url: `/courses/${cid}/assignments/${id}`, plannable: { title, points_possible: 20, details: "<p>Read chapters 4 and 5 and write a one-page reflection connecting both to this week's lecture.</p>" }, submissions: { submitted: false }, ...extra });
  const planner = [
    p("1", "101", "Design a little less, but better", 5 * H),
    p("2", "102", "Problem set 06: Trees & graphs", 1 * D + 3 * H),
    p("3", "103", "Chapter 8: Memory & cognition quiz", 2 * D, { plannable_type: "quiz" }),
    p("4", "101", "Usability study plan", 4 * D),
    p("5", "104", "Museum visit response", 6 * D),
    p("6", "102", "Lab 7: Heaps", 9 * D),
    p("7", "102", "Lab 5: Linked lists", -2 * D, { submissions: { submitted: true } }),
  ];
  const missing = [{ id: "90", name: "Reading response 3", course_id: "104", due_at: at(-3 * D), html_url: "/courses/104/assignments/90", points_possible: 10 }];
  const groups = [
    { id: "g1", name: "Homework", group_weight: 30, rules: { drop_lowest: 1 }, assignments: [
      { id: "a1", name: "HW 1", points_possible: 10, submission: { score: 9 }, html_url: "#" },
      { id: "a2", name: "HW 2", points_possible: 10, submission: { score: 6 }, html_url: "#" },
      { id: "a3", name: "HW 3", points_possible: 10, submission: { score: 10 }, html_url: "#" },
      { id: "a4", name: "HW 4", points_possible: 10, submission: {}, html_url: "#" } ] },
    { id: "g2", name: "Exams", group_weight: 50, rules: {}, assignments: [
      { id: "a5", name: "Midterm", points_possible: 100, submission: { score: 82 }, html_url: "#" },
      { id: "a6", name: "Final", points_possible: 100, submission: {}, html_url: "#" } ] },
    { id: "g3", name: "Participation", group_weight: 20, rules: {}, assignments: [
      { id: "a7", name: "Participation", points_possible: 20, submission: { score: 19 }, html_url: "#" },
      { id: "a8", name: "Bonus reflection", points_possible: 5, submission: { excused: true }, html_url: "#" } ] },
  ];
  const routes = [
    [/\/api\/v1\/users\/self$/, { id: 1, name: "Alex Rivera", short_name: "Alex", avatar_url: "/images/messages/avatar-50.png" }],
    [/\/api\/v1\/dashboard\/dashboard_cards/, courses.map((c) => ({ id: c.id, shortName: c.name, courseCode: c.course_code }))],
    [/\/api\/v1\/conversations\/unread_count/, { unread_count: "3" }],
    [/\/api\/v1\/announcements/, [{ id: 5, title: "Midterm review session moved to Thursday", context_code: "course_102", posted_at: at(-1 * D), html_url: "/courses/102/discussion_topics/5", message: "<p>We'll meet in room 204 at 4pm. Bring your questions on trees and heaps.</p>" }]],
    [/\/api\/v1\/courses\/\d+\/tabs/, [{ id: "home", label: "Home", type: "internal", html_url: "/courses/102" }, { id: "modules", label: "Modules", type: "internal", html_url: "/courses/102/modules" }, { id: "assignments", label: "Assignments", type: "internal", html_url: "/courses/102/assignments" }, { id: "grades", label: "Grades", type: "internal", html_url: "/courses/102/grades" }]],
    [/\/api\/v1\/courses\/\d+\/assignments\/\d+/, { id: 2, description: "<h3>Trees &amp; graphs</h3><p>Implement BFS and DFS. <a href=\"https://example.com\">Starter code</a></p><script>alert(1)</script><img src=x onerror=alert(2)>" }],
    [/\/api\/v1\/courses\/\d+\/assignment_groups/, (u) => {
      // Different, dated scores per course so trend lines have shape.
      const cid = Number((u.match(/courses\/(\d+)/) || [])[1]) || 101;
      const seed = (n) => ((cid * 9301 + n * 49297) % 233280) / 233280;
      return groups.map((g, gi) => ({ ...g, assignments: g.assignments.map((a, ai) => {
        const k = gi * 4 + ai, day = -70 + k * 9;
        const sub = a.submission.score == null ? a.submission : { ...a.submission, score: Math.round(a.points_possible * (0.68 + seed(k) * 0.32)), graded_at: at(day * D) };
        return { ...a, id: `${cid}-${a.id}`, due_at: at(day * D), submission: sub };
      }) }));
    }],
    [/\/api\/v1\/courses\/\d+$/, { id: "102", apply_assignment_group_weights: true }],
    [/\/api\/v1\/courses\?/, courses],
    [/\/api\/v1\/planner\/items/, planner],
    [/\/api\/v1\/users\/self\/missing_submissions/, missing],
    [/\/api\/v1\/users\/self\/colors$/, { custom_colors: { course_101: "#c9826b", course_102: "#7b6fc4", course_103: "#5e9a6e", course_104: "#c59a3c" } }],
  ];
  const realFetch = window.fetch;
  window.fetch = async (url, opts = {}) => {
    const u = String(url);
    if (!u.includes("/api/v1/")) return realFetch(url, opts);
    (window.__api ||= []).push(`${opts.method || "GET"} ${u.replace(location.origin, "")}`);
    if ((opts.method || "GET") !== "GET") return new Response("{}", { status: 200 });
    const hit = routes.find(([re]) => re.test(u.split("?")[0] + (u.includes("?") && /courses\?/.test(u) ? "?" : "")));
    const route = hit || routes.find(([re]) => re.test(u));
    await new Promise((r) => setTimeout(r, 80));
    const body = route && typeof route[1] === "function" ? route[1](u) : route ? route[1] : [];
    return new Response("while(1);" + JSON.stringify(body), { status: route ? 200 : 404, headers: { "Content-Type": "application/json" } });
  };
})();
