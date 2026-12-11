/* Dark mode, accent colour, fonts, roundness, layout width and custom CSS. */
(function () {
  const { feature, styleTag } = Commons;

  // ---------- Theme: skin Canvas's own pages with the active theme ----------
  let mql;
  let scheduleTimer;
  let lastKey = "";
  function applyTheme() {
    const s = Commons.settings;
    if (!s) return;
    const t = CommonsThemes.resolve(s);
    // The theme always reaches Canvas's own pages: one look everywhere, not just inside Commons.
    const key = JSON.stringify(t);
    if (key === lastKey) return;
    lastKey = key;
    styleTag("commons-theme", CommonsThemes.canvasSkin(t));
    const root = document.documentElement;
    root.classList.add("commons-themed");
    root.classList.toggle("commons-dark", t.mode === "dark");
    window.dispatchEvent(new CustomEvent("commons:theme", { detail: t }));
  }
  window.CommonsApplyTheme = () => { lastKey = ""; applyTheme(); };


  // ---------- Dark themes: repaint whatever Canvas still draws light ----------
  // Canvas has hundreds of white surfaces (calendar cells, InstUI views, inline styles in course pages).
  // Rather than chase every selector, look at what actually renders light and tag it.
  const SKIP = new Set(["IMG", "VIDEO", "CANVAS", "IFRAME", "svg", "SVG", "PICTURE", "SOURCE", "SCRIPT", "STYLE", "LINK", "META", "BR", "HR", "OPTION"]);
  let seen = new WeakSet();
  let darkOn = false, mo = null, headMo = null, pending = [], scanTimer = 0, rescanTimer = 0, laterTimers = [];
  function rgb(str) {
    const m = str && str.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { r, g, b, a };
  }
  const lum = (c) => (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255;
  const chroma = (c) => Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
  function paint(el) {
    if (seen.has(el) || SKIP.has(el.tagName) || el.id === "commons-shell-host" || el.closest?.("#commons-shell-host")) return;
    seen.add(el);
    const cs = getComputedStyle(el);
    const bg = rgb(cs.backgroundColor);
    const img = cs.backgroundImage;
    const isLight = (c) => c.a < 0.4 || (lum(c) > 0.78 && chroma(c) < 40);
    let lightBg = false, level = 0;
    if (img === "none" || (img.includes("gradient") && !img.includes("url("))) {
      if (bg && bg.a > 0.4) {
        const L = lum(bg), C = chroma(bg);
        if (L > 0.9 && (C < 40 || L > 0.96)) level = 1;
        else if (L > 0.78 && C < 30) level = 2;
      }
      // Canvas paints the mini calendar and buttons with light gradients, which sit on top of any background colour.
      if (img !== "none") {
        const stops = (img.match(/rgba?\([^)]+\)/g) || []).map(rgb).filter(Boolean);
        if (stops.length && stops.every(isLight) && stops.some((c) => c.a >= 0.4)) level = level || (stops.every((c) => c.a < 0.4 || lum(c) > 0.9) ? 1 : 2);
        else if (stops.length) level = 0; // a real coloured gradient: leave it
      }
      if (level) { el.dataset.cmBg = String(level); lightBg = true; }
    }
    if (lightBg || cs.textShadow !== "none") el.dataset.cmShadow = "1";
    const fg = rgb(cs.color);
    if (fg && chroma(fg) < 60 && (lightBg || !bg || bg.a < 0.4)) {
      const L = lum(fg);
      if (L < 0.3) el.dataset.cmInk = "1";
      else if (L < 0.55) el.dataset.cmInk = "2";
    }
    const bc = rgb(cs.borderTopColor) || rgb(cs.borderLeftColor);
    if (bc && bc.a > 0.3 && lum(bc) > 0.7 && chroma(bc) < 40 && (parseFloat(cs.borderTopWidth) || parseFloat(cs.borderLeftWidth) || parseFloat(cs.borderBottomWidth))) el.dataset.cmLine = "1";
  }
  function scan(roots) {
    const t0 = performance.now();
    while (roots.length) {
      const r = roots.pop();
      if (!r.isConnected || r.nodeType !== 1) continue;
      paint(r);
      const all = r.getElementsByTagName("*");
      for (let i = 0; i < all.length; i++) paint(all[i]);
      if (performance.now() - t0 > 40 && roots.length) { scanTimer = setTimeout(() => scan(roots), 16); return; }
    }
  }
  function queue(nodes) {
    pending.push(...nodes);
    clearTimeout(scanTimer);
    scanTimer = setTimeout(() => { const r = pending; pending = []; scan(r); }, 60);
  }
  // Canvas loads page CSS late (the calendar's stylesheet arrives after the page), so look again once styles land.
  function rescanAll() {
    clearTimeout(rescanTimer);
    rescanTimer = setTimeout(() => { if (!darkOn) return; seen = new WeakSet(); queue([document.body]); }, 120);
  }
  function startDarkFix() {
    if (darkOn || !document.body) return;
    darkOn = true;
    document.documentElement.classList.add("commons-darkfix");
    queue([document.body]);
    if (document.readyState !== "complete") window.addEventListener("load", rescanAll, { once: true });
    laterTimers = [800, 2500, 6000].map((ms) => setTimeout(rescanAll, ms));
    document.querySelectorAll('link[rel="stylesheet"]').forEach((l) => { if (!l.sheet) l.addEventListener("load", rescanAll, { once: true }); });
    headMo = new MutationObserver((muts) => {
      for (const m of muts) for (const n of m.addedNodes) {
        if (n.tagName === "STYLE" && !String(n.id).startsWith("commons")) rescanAll();
        else if (n.tagName === "LINK" && /stylesheet/.test(n.rel)) n.addEventListener("load", rescanAll, { once: true });
      }
    });
    headMo.observe(document.head || document.documentElement, { childList: true });
    mo = new MutationObserver((muts) => {
      const add = [];
      for (const m of muts) {
        if (m.type === "attributes") { if (m.target.nodeType === 1 && !m.target.closest("#commons-shell-host")) { seen.delete(m.target); add.push(m.target); } continue; }
        for (const n of m.addedNodes) if (n.nodeType === 1) add.push(n);
      }
      if (add.length) queue(add);
    });
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class"] });
  }
  function stopDarkFix() {
    if (!darkOn) return;
    darkOn = false;
    mo?.disconnect(); mo = null; headMo?.disconnect(); headMo = null; clearTimeout(scanTimer); clearTimeout(rescanTimer); laterTimers.forEach(clearTimeout); pending = [];
    document.documentElement.classList.remove("commons-darkfix");
    document.querySelectorAll("[data-cm-bg],[data-cm-ink],[data-cm-line],[data-cm-shadow]").forEach((el) => { delete el.dataset.cmBg; delete el.dataset.cmInk; delete el.dataset.cmLine; delete el.dataset.cmShadow; });
    seen = new WeakSet();
  }
  window.addEventListener("commons:theme", (e) => {
    const dark = e.detail?.mode === "dark";
    if (dark) document.body ? (stopDarkFix(), startDarkFix()) : document.addEventListener("DOMContentLoaded", startDarkFix, { once: true });
    else stopDarkFix();
  });

  feature("theme", {
    early: true,
    keys: ["theme", "themeSchedule", "themeLight", "themeDark", "themeFrom", "themeTo", "customTheme", "accentColor"],
    run(s) {
      lastKey = "";
      applyTheme();
      clearInterval(scheduleTimer);
      if (s.themeSchedule === "time") scheduleTimer = setInterval(applyTheme, 60e3);
      if (!mql) { mql = matchMedia("(prefers-color-scheme: dark)"); mql.addEventListener("change", applyTheme); }
    },
    cleanup() { styleTag("commons-theme", ""); clearInterval(scheduleTimer); lastKey = ""; },
  });

  feature("accent-font-shape", {
    early: true,
    keys: ["accentColor", "customFont", "fontScale", "roundness", "fullWidth", "hideSidebarLogo", "hideGlobalNavBadges", "smoothScroll", "hideRecentFeedback", "hideComingUp"],
    run(s) {
      let css = "";
      if (false) { // accent is part of the Canvas skin now
        css += `:root{--ic-brand-primary:${s.accentColor};--ic-brand-button--primary-bgd:${s.accentColor};--ic-link-color:${s.accentColor};}
.btn-primary,.Button--primary,button.btn-primary{background:${s.accentColor}!important;border-color:${s.accentColor}!important;}\n`;
      }
      if (s.customFont) {
        const fam = s.customFont.replace(/[^\w\s-]/g, "");
        let link = document.getElementById("commons-font");
        const href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fam).replace(/%20/g, "+")}:wght@400;500;600;700&display=swap`;
        if (!link) {
          link = document.createElement("link");
          link.id = "commons-font"; link.rel = "stylesheet";
          (document.head || document.documentElement).append(link);
        }
        if (link.href !== href) link.href = href;
        css += `body, button, input, select, textarea, h1, h2, h3, h4, h5, h6, [class*="css-"] { font-family: "${fam}", "Lato Extended", Lato, system-ui, sans-serif !important; }\n`;
      } else document.getElementById("commons-font")?.remove();
      if (s.fontScale && s.fontScale !== 100) css += `html { font-size: ${s.fontScale}% !important; } body { zoom: ${s.fontScale / 100}; }\n`;
      if (s.roundness !== 8) {
        const r = Math.max(0, Math.min(28, Number(s.roundness) || 0));
        css += `.ic-DashboardCard, .ic-DashboardCard__header_hero, .context_module, .ig-header, .btn, .Button, .ic-Input, .commons-card { border-radius: ${r}px !important; }
.ic-DashboardCard__header_hero, .ic-DashboardCard__header_image { border-radius: ${r}px ${r}px 0 0 !important; }\n`;
      }
      if (s.fullWidth) css += `#main, .ic-Layout-wrapper, #wrapper, .ic-Layout-contentMain { max-width: none !important; }\n`;
      if (s.hideSidebarLogo) css += `.ic-app-header__logomark-container { display: none !important; }\n`;
      if (s.hideGlobalNavBadges) css += `.ic-app-header .menu-item__badge { display: none !important; }\n`;
      if (s.smoothScroll) css += `html { scroll-behavior: smooth; }\n`;
      if (s.hideRecentFeedback) css += `.recent_feedback, #right-side .recent_feedback { display: none !important; }\n`;
      if (s.hideComingUp) css += `.events_list.coming_up, #right-side .coming_up { display: none !important; }\n`;
      styleTag("commons-appearance", css);
    },
    cleanup() { styleTag("commons-appearance", ""); },
  });

  feature("custom-css", {
    early: true,
    keys: ["customCss"],
    run(s) { styleTag("commons-custom-css", s.customCss || ""); },
    cleanup() { styleTag("commons-custom-css", ""); },
  });
})();
