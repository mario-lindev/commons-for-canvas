/* Options page controller. */
(async function () {
  const { h, control } = CommonsUI;
  const ICONS = {
    palette: '<path d="M10 2a8 8 0 1 0 0 16c1 0 1.5-.6 1.5-1.3 0-.4-.2-.7-.4-1-.2-.3-.4-.6-.4-1 0-.7.6-1.2 1.3-1.2H14a4 4 0 0 0 4-4C18 5.3 14.4 2 10 2Z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="6" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="5.8" r="1.2" fill="currentColor"/><circle cx="13" cy="6.5" r="1.2" fill="currentColor"/>',
    grid: '<rect x="3" y="3" width="6" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="11" y="3" width="6" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="3" y="11" width="6" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="11" y="11" width="6" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    cap: '<path d="M2 7.5 10 4l8 3.5-8 3.5Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M5.5 9.2V13c0 1 2 2.3 4.5 2.3s4.5-1.3 4.5-2.3V9.2" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    bell: '<path d="M5 13V9a5 5 0 0 1 10 0v4l1.5 2h-13Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8.3 17a1.8 1.8 0 0 0 3.4 0" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    spark: '<path d="M10 2.5 11.6 8 17 10l-5.4 2L10 17.5 8.4 12 3 10l5.4-2Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    layers: '<path d="m10 3 7.5 4L10 11 2.5 7Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="m2.5 10.5 7.5 4 7.5-4M2.5 13.8l7.5 4 7.5-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    globe: '<circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M2.5 10h15M10 2.5c2.2 2.2 2.2 12.8 0 15M10 2.5c-2.2 2.2-2.2 12.8 0 15" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  };
  const RERENDER = new Set(["themeSchedule", "cardGrades", "cardAssignments", "betterTodo"]);
  let settings = await CommonsSettings.getAll();
  CommonsUI.current = () => settings;

  async function save(patch, rerender) {
    Object.assign(settings, patch);
    await CommonsSettings.set(patch);
    CommonsUI.toast("Saved");
    if (rerender || Object.keys(patch).some((k) => RERENDER.has(k))) render(false);
  }

  const nav = document.getElementById("nav");
  for (const s of CommonsSchema.SECTIONS) {
    nav.append(h("li", {}, (() => {
      const a = h("a", { href: `#${s.id}`, "data-id": s.id });
      const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">${ICONS[s.icon] || ""}</svg>`, "image/svg+xml");
      a.append(document.importNode(doc.documentElement, true));
      a.append(h("span", {}, s.title));
      return a;
    })()));
  }

  function render(focus) {
    const id = location.hash.slice(1) || (settings.canvasUrl ? "appearance" : "connect");
    const sec = CommonsSchema.SECTIONS.find((x) => x.id === id) || CommonsSchema.SECTIONS[0];
    nav.querySelectorAll("a").forEach((a) => (a.dataset.id === sec.id ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    document.getElementById("title").textContent = sec.title;
    document.getElementById("intro").textContent = sec.intro;
    const groups = document.getElementById("groups");
    const y = window.scrollY;
    groups.replaceChildren(...sec.groups.map((g) => h("section", { class: "card", "aria-label": g.title },
      h("h2", {}, g.title),
      ...g.controls.filter((c) => !c.showIf || c.showIf(settings)).map((c) => control(c, settings, save)))));
    if (focus) document.getElementById("main").focus({ preventScroll: true }); else window.scrollTo(0, y);
    document.title = `${sec.title} · Commons settings`;
  }
  window.addEventListener("hashchange", () => render(true));
  CommonsSettings.onChange((patch) => { Object.assign(settings, patch); });
  render(false);
})();
