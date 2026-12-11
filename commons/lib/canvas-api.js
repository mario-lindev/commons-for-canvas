/* Commons for Canvas — tiny Canvas REST client.
 * Runs inside the Canvas tab, so requests are same-origin and use the student's
 * existing session. No tokens are stored and nothing leaves the Canvas host. */
(function (root) {
  const cache = new Map();
  const TTL = 60 * 1000;

  function csrf() {
    const m = document.cookie.match(/(?:^|;\s*)_csrf_token=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : "";
  }

  function parse(text) {
    // Canvas prefixes JSON with `while(1);` to block JSON hijacking.
    return JSON.parse(text.replace(/^while\(1\);/, ""));
  }

  function nextLink(header) {
    if (!header) return null;
    for (const part of header.split(",")) {
      const m = part.match(/<([^>]+)>;\s*rel="next"/);
      if (m) return m[1];
    }
    return null;
  }

  // Firefox: a content script's own fetch runs with the extension's identity; content.fetch runs as the page,
  // which is what Canvas expects (its cookies, its origin). Chrome has no `content`, so it uses fetch.
  const pageFetch = (() => {
    try { if (typeof content !== "undefined" && content && typeof content.fetch === "function") return content.fetch.bind(content); } catch {}
    return (...a) => fetch(...a);
  })();

  async function request(path, { method = "GET", body, all = true, fresh = false } = {}) {
    const url = path.startsWith("http") ? path : `${location.origin}/api/v1${path}`;
    const key = method + url;
    if (method === "GET" && !fresh) {
      const hit = cache.get(key);
      if (hit && Date.now() - hit.t < TTL) return hit.p;
    }
    const p = (async () => {
      let out = [];
      let next = url;
      let first = true;
      while (next) {
        const res = await pageFetch(next, {
          method,
          credentials: "same-origin",
          headers: {
            Accept: "application/json+canvas-string-ids, application/json",
            ...(body ? { "Content-Type": "application/json" } : {}),
            ...(method !== "GET" ? { "X-CSRF-Token": csrf() } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
        });
        if (!res.ok) throw new Error(`Canvas API ${res.status} for ${path}`);
        const text = await res.text();
        const data = text ? parse(text) : null;
        if (!Array.isArray(data)) return data;
        out = out.concat(data);
        next = all ? nextLink(res.headers.get("Link")) : null;
        if (first && next && !next.includes("per_page")) next += (next.includes("?") ? "&" : "?") + "per_page=100";
        first = false;
      }
      return out;
    })();
    if (method === "GET") {
      cache.set(key, { t: Date.now(), p });
      p.catch(() => cache.delete(key));
    }
    return p;
  }

  const iso = (d) => new Date(d).toISOString();

  const CanvasAPI = {
    request,
    self: () => request("/users/self"),
    courses: () =>
      request("/courses?enrollment_state=active&include[]=total_scores&include[]=current_grading_period_scores&include[]=term&include[]=course_image&include[]=favorites&per_page=100"),
    dashboardCards: () => request("/dashboard/dashboard_cards"),
    colors: () => request("/users/self/colors"),
    setColor: (courseId, hex) => request(`/users/self/colors/course_${courseId}`, { method: "PUT", body: { hexcode: hex.replace("#", "") } }),
    setNickname: (courseId, nickname) =>
      nickname
        ? request(`/users/self/course_nicknames/${courseId}`, { method: "PUT", body: { nickname } })
        : request(`/users/self/course_nicknames/${courseId}`, { method: "DELETE" }),
    planner: (startDays = -14, endDays = 28) => {
      const now = Date.now();
      const start = iso(now + startDays * 864e5);
      const end = iso(now + endDays * 864e5);
      return request(`/planner/items?start_date=${start}&end_date=${end}&per_page=100&order=asc`);
    },
    markPlannerDone: (item, done) => {
      if (item.planner_override) {
        return request(`/planner/overrides/${item.planner_override.id}`, { method: "PUT", body: { marked_complete: done } });
      }
      return request(`/planner/overrides`, {
        method: "POST",
        body: { plannable_type: item.plannable_type, plannable_id: item.plannable_id, marked_complete: done },
      });
    },
    assignmentGroups: (courseId) =>
      request(`/courses/${courseId}/assignment_groups?include[]=assignments&include[]=submission&include[]=score_statistics`),
    enrollments: () => request("/users/self/enrollments?state[]=active&include[]=current_points"),
    missing: () => request("/users/self/missing_submissions?include[]=planner_overrides&filter[]=submittable"),
    clear: () => cache.clear(),
  };

  root.CanvasAPI = CanvasAPI;
})(typeof self !== "undefined" ? self : globalThis);
