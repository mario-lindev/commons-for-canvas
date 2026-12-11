/* Commons themes: one token set drives the overlay app, the rail and the skin on Canvas's own pages. */
(function (root) {
  const THEMES = {
    commons:  { name: "Commons",       mode: "light", bg: "#ffffff", surface: "#ffffff", raised: "#f6f7f9", line: "#e6e8eb", ink: "#1f2328", ink2: "#424a53", muted: "#656d76", accent: "#3b6cf6", accentInk: "#ffffff", soft: "#eef3fe", rail: "#f6f7f9", railInk: "#1f2328", railMuted: "#656d76" },
    paper:    { name: "Paper",         mode: "light", bg: "#f6f5f1", surface: "#ffffff", raised: "#f0efea", line: "#e6e3dc", ink: "#24221d", ink2: "#3c3a33", muted: "#6d6a61", accent: "#3a5bd9", accentInk: "#ffffff", soft: "#ecf0fd", rail: "#1f2228", railInk: "#f1f1ef", railMuted: "#9ea2aa" },
    sky:      { name: "Sky",           mode: "light", bg: "#f1f5fa", surface: "#ffffff", raised: "#eaf0f8", line: "#dde6f1", ink: "#1b2a3d", ink2: "#33445a", muted: "#5c6b7e", accent: "#2563b0", accentInk: "#ffffff", soft: "#e3edf9", rail: "#14304f", railInk: "#eef4fb", railMuted: "#9db3cc" },
    lavender: { name: "Lavender",      mode: "light", bg: "#f5f3fa", surface: "#ffffff", raised: "#efecf7", line: "#e4dfef", ink: "#2a2340", ink2: "#423a5a", muted: "#6c6582", accent: "#6a4fc2", accentInk: "#ffffff", soft: "#eee9fb", rail: "#2b2347", railInk: "#f3f0fb", railMuted: "#aba3c6" },
    sakura:   { name: "Sakura",        mode: "light", bg: "#fbf4f5", surface: "#ffffff", raised: "#f7ecee", line: "#efdfe2", ink: "#3a1f27", ink2: "#56363f", muted: "#86656d", accent: "#b23a63", accentInk: "#ffffff", soft: "#fbe7ed", rail: "#4a1e2d", railInk: "#fbeff2", railMuted: "#c79aa7" },
    sand:     { name: "Sand",          mode: "light", bg: "#f7f3ec", surface: "#fffdf9", raised: "#f1ebe0", line: "#e8dfd0", ink: "#3a2f22", ink2: "#54473a", muted: "#7f7262", accent: "#a5571f", accentInk: "#ffffff", soft: "#f7e8da", rail: "#3a2b1d", railInk: "#f7efe5", railMuted: "#bfa98f" },
    midnight: { name: "Midnight",      mode: "dark",  bg: "#0f1714", surface: "#17211d", raised: "#1f2b26", line: "#2c3b34", ink: "#eef4f0", ink2: "#c8d5ce", muted: "#8fa198", accent: "#8fd3a8", accentInk: "#0f1714", soft: "#1d2c25", rail: "#0a110e", railInk: "#e3ece6", railMuted: "#7f948a" },
    graphite: { name: "Graphite",      mode: "dark",  bg: "#121212", surface: "#1c1c1e", raised: "#252527", line: "#323235", ink: "#f2f2f2", ink2: "#d0d0d2", muted: "#949498", accent: "#7ab7ff", accentInk: "#0d1420", soft: "#1f2733", rail: "#0a0a0a", railInk: "#e8e8e8", railMuted: "#8a8a8e" },
    ocean:    { name: "Ocean",         mode: "dark",  bg: "#0b1320", surface: "#121d2f", raised: "#19273d", line: "#24375a", ink: "#e8f0fb", ink2: "#c4d3e8", muted: "#8496b3", accent: "#6cb6ff", accentInk: "#081222", soft: "#152740", rail: "#070d17", railInk: "#dbe6f5", railMuted: "#7d8fab" },
    dusk:     { name: "Dusk",          mode: "dark",  bg: "#15111c", surface: "#1f1829", raised: "#291f36", line: "#3a2e4b", ink: "#f1ebf8", ink2: "#d4c9e3", muted: "#9a8cae", accent: "#c79bff", accentInk: "#1a1024", soft: "#2a1f3a", rail: "#0e0a14", railInk: "#e7def2", railMuted: "#8e80a3" },
    ember:    { name: "Ember",         mode: "dark",  bg: "#18110e", surface: "#221915", raised: "#2d211b", line: "#3f2e25", ink: "#f8ede6", ink2: "#e0cfc4", muted: "#ad9586", accent: "#ffa66b", accentInk: "#22140b", soft: "#33231a", rail: "#100b09", railInk: "#f0e3da", railMuted: "#9c8576" },
    nord:     { name: "Nord",          mode: "dark",  bg: "#242933", surface: "#2e3440", raised: "#363d4b", line: "#434c5e", ink: "#eceff4", ink2: "#d8dee9", muted: "#a3adbf", accent: "#88c0d0", accentInk: "#1d2129", soft: "#34404e", rail: "#1e222a", railInk: "#e5e9f0", railMuted: "#8c96a8" },
    oled:     { name: "OLED",          mode: "dark",  bg: "#000000", surface: "#0b0b0b", raised: "#151515", line: "#242424", ink: "#ffffff", ink2: "#d9d9d9", muted: "#9a9a9a", accent: "#5ec2ff", accentInk: "#00121c", soft: "#0f1a22", rail: "#000000", railInk: "#f5f5f5", railMuted: "#8a8a8a" },
  };

  const TOKEN_KEYS = ["bg", "surface", "raised", "line", "ink", "ink2", "muted", "accent", "accentInk", "soft", "rail", "railInk", "railMuted"];
  const TOKEN_LABELS = {
    bg: "Page background", surface: "Cards & panels", raised: "Hover & raised", line: "Borders", ink: "Main text", ink2: "Secondary text",
    muted: "Muted text", accent: "Accent", accentInk: "Text on accent", soft: "Accent tint", rail: "Navigation", railInk: "Navigation text", railMuted: "Navigation muted",
  };

  function inSchedule(from, to, d = new Date()) {
    const mins = d.getHours() * 60 + d.getMinutes();
    const toMin = (s) => { const [h, m] = String(s || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
    const a = toMin(from), b = toMin(to);
    return a <= b ? mins >= a && mins < b : mins >= a || mins < b;
  }

  function wantsDark(s) {
    if (s.themeSchedule === "system") return typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
    if (s.themeSchedule === "time") return inSchedule(s.themeFrom, s.themeTo);
    return null; // fixed: use s.theme as chosen
  }

  /* The tokens currently in force. */
  function resolve(s) {
    const dark = wantsDark(s);
    let id = s.theme;
    if (dark === true) id = s.themeDark;
    if (dark === false) id = s.themeLight;
    let t = id === "custom" && s.customTheme?.bg ? { name: "Custom", mode: s.customTheme.mode || "dark", ...s.customTheme } : THEMES[id] || THEMES.commons;
    t = { ...t, id };
    if (s.accentColor) t.accent = s.accentColor;
    return t;
  }

  function cssVars(t, prefix = "--c-") {
    return TOKEN_KEYS.map((k) => `${prefix}${k}:${t[k]};`).join("") + `color-scheme:${t.mode};`;
  }

  /* Skin applied to Canvas's own pages so they match the active theme. */
  function canvasSkin(t) {
    // One ground (bg) for every page container; surface only for things that float or hold input.
    return `
:root{${cssVars(t, "--cm-")}--ic-link-color:${t.accent};--ic-brand-primary:${t.accent};--ic-brand-button--primary-bgd:${t.accent};--ic-brand-font-color-dark:${t.ink};
--ic-brand-global-nav-bgd:${t.rail};--ic-brand-global-nav-ic-icon-svg-fill:${t.railInk};--ic-brand-global-nav-menu-item__text-color:${t.railInk};}
html,body{background:var(--cm-bg)!important;color:var(--cm-ink)!important;-webkit-font-smoothing:antialiased;}
body,body :not(i):not([class*="icon"]):not(code):not(pre):not(kbd):not(.fa):not([class*="Icon"]){font-family:var(--cm-font,"Inter",system-ui,-apple-system,"Segoe UI",sans-serif)!important;}
#application,#wrapper,#main,#content,#content-wrapper,#not_right_side,#right-side-wrapper,#right-side,#left-side,.ic-Layout-contentMain,.ic-app-main-content,
.ic-app-nav-toggle-and-crumbs,.ic-app-crumbs,#breadcrumbs,#section-tabs,.section-tabs,#course_show_secondary,.ic-Dashboard-header__layout,#dashboard_header_container,
.ic-Dashboard-header,.planner-app,#dashboard-planner,.PlannerApp,.PlannerHeader,.ic-Layout-wrapper,.ic-Layout-columns,#modules,#course_home_content,
.tool_content_wrapper,.ef-main,.ef-directory,.ef-folder-content,#calendar-app,.ic-Layout-watermark,.list-view,.ic-announcement-row,.ic-item-row,
.discussion-entry,.ig-row,.ig-header,.item-group-container,.context_module,.context_module .header,.student_assignment,#grades_summary tr,
table.ic-Table,.ic-Table td,.ic-Table th,table.summary,.summary td,.summary th,.quiz-header,.ef-item-row,.ui-tabs,.ui-tabs-panel,.ui-tabs-nav,
.PlannerItem-styles__root,.Day-styles__root,.Grouping-styles__root,.events_list,.todo-list,.recent_feedback,.ic-Action-header,.Sidebar__TodoListContainer,
.fc-view-container,.fc-widget-content,.agenda-wrapper,.context-list,.course-list-table-row,
[class*="css-"][class*="-view"]:not([class*="-view--inline"]):not([role="dialog"]):not([class*="-tray"]):not([class*="-popover"]){
background-color:transparent!important;color:var(--cm-ink)!important;border-color:var(--cm-line)!important;box-shadow:none!important;}
.ic-DashboardCard,.ui-dialog,.ui-dialog-content,.ui-menu,.dropdown-menu,.popover,.al-options,.question,.mini_calendar,
[class*="css-"][class*="-tray"],[class*="css-"][class*="-modal"],[class*="css-"][class*="-popover"],[class*="css-"][class*="-menu"],[role="dialog"]{
background-color:var(--cm-surface)!important;color:var(--cm-ink)!important;border-color:var(--cm-line)!important;}
input[type=text],input[type=search],input[type=email],input[type=number],input[type=password],input[type=date],input[type=url],textarea,select,
[class*="css-"][class*="-textInput"],[class*="css-"][class*="-select"] input,.tox-toolbar,.tox-toolbar__primary,.tox-menubar,.tox-statusbar{
background-color:var(--cm-surface)!important;color:var(--cm-ink)!important;border-color:var(--cm-line)!important;border-radius:8px!important;}
.btn,.Button,.ui-button,button[class*="css-"][class*="-baseButton"] [class*="-baseButton__content"]{background-color:var(--cm-surface)!important;color:var(--cm-ink)!important;border-color:var(--cm-line)!important;border-radius:8px!important;}
.btn-primary,.Button--primary,button.btn-primary{background:var(--cm-accent)!important;border-color:var(--cm-accent)!important;color:var(--cm-accentInk)!important;}
.ic-Table tr:hover td,.ig-row:hover,.context_module_item:hover,.Button:hover,.btn:hover{background-color:var(--cm-raised)!important;}
hr,.ic-Table td,.ic-Table th,.ig-row,.context_module,.border,.border-b,.border-t,#grades_summary td,#grades_summary th,.ic-DashboardCard,.ic-announcement-row,.ic-item-row{border-color:var(--cm-line)!important;}
h1,h2,h3,h4,h5,h6,.ic-Dashboard-header__title,.ig-title,.ic-DashboardCard__header-title,.title,.name,label,legend,th,strong,b,.item_name{color:var(--cm-ink)!important;letter-spacing:-.01em;}
.ic-DashboardCard__header-subtitle,.ic-DashboardCard__header-term,.muted,.text-muted,.ig-details,.status-description,.context_module_sub_header,small,.fine-print{color:var(--cm-muted)!important;}
a,a:link,a:visited,.btn-link,.Button--link{color:var(--cm-accent)!important;text-decoration:none!important;}
a:hover{text-decoration:underline!important;text-underline-offset:3px;}
.user_content a,.show-content a,.message.user_content a{text-decoration:underline!important;text-underline-offset:3px;}
h1 a,h2 a,h3 a,.ig-title,.ic-item-row a,.ic-announcement-row a,[class*="css-"] h3 a{color:var(--cm-ink)!important;}
/* course menu: same look as the Commons sidebar */
#section-tabs{padding:0!important;margin:0!important;}
#section-tabs li{margin:0 0 2px!important;}
#section-tabs li a{display:block!important;padding:6px 10px!important;border:0!important;border-radius:6px!important;color:var(--cm-ink2)!important;font-size:14px!important;font-weight:500!important;line-height:20px!important;text-decoration:none!important;}
#section-tabs li a:hover{background:var(--cm-raised)!important;color:var(--cm-ink)!important;}
#section-tabs li a.active{background:var(--cm-raised)!important;color:var(--cm-ink)!important;font-weight:600!important;border:0!important;box-shadow:none!important;}
#section-tabs li a.active::before,#section-tabs li a::before{display:none!important;}
#section-tabs-header-subtitle,.ellipsis.section-tabs-header-subtitle{color:var(--cm-muted)!important;font-size:12px!important;font-style:normal!important;padding:0 10px!important;}
/* breadcrumb bar */
.ic-app-nav-toggle-and-crumbs{border-color:var(--cm-line)!important;}
.ic-app-crumbs,#breadcrumbs{font-size:14px!important;}
#breadcrumbs li a,#breadcrumbs li a span,.ic-app-crumbs a{color:var(--cm-muted)!important;}
#breadcrumbs li:last-child,#breadcrumbs li:last-child span{color:var(--cm-ink)!important;font-weight:600!important;}
#header.ic-app-header,.ic-app-header,.ic-app-header__main-navigation,.ic-app-header__menu-list,.ic-app-header__secondary-navigation,.ic-app-header__logomark-container{background-color:var(--cm-rail)!important;}
.ic-app-header__menu-list-link,.ic-app-header__menu-list-link .menu-item__text,.ic-app-header__menu-list-link svg{color:var(--cm-railInk)!important;fill:var(--cm-railInk)!important;}
::-webkit-scrollbar{width:10px;height:10px;background:var(--cm-bg);}
::-webkit-scrollbar-thumb{background:var(--cm-line);border-radius:6px;border:2px solid var(--cm-bg);}
::selection{background:color-mix(in oklab,var(--cm-accent) 25%,transparent);}
.user_content iframe,.tool_content_wrapper iframe{background:#fff;}
/* calendar (Canvas uses FullCalendar plus its own gradients and !important rules) */
#calendar-app,.fc,.fc-view,.fc-view-container,.fc-head,.fc-body,.fc-row,.fc-bg,.fc-bg td,.fc-bg table,.fc-content-skeleton,.fc-content-skeleton td,.fc-widget-content,.fc-day,.fc-day-top,.fc-head-container,.fc-day-grid,.fc-scroller,
#calendar-list-holder,#other-calendars-list-holder,#undated-events,.calendar_header,.header-bar,#calendar_header,.agenda-wrapper,.agenda-container,.agenda-day,.agenda-event__item,
#right-side .rs-section,#right-side .accordion,#right-side .ui-accordion-content,#right-side .context_list,#right-side .context_list li,#right-side .context-list-toggle-box{background-color:transparent!important;background-image:none!important;border-color:var(--cm-line)!important;}
.fc-unthemed th,.fc-unthemed td,.fc-unthemed thead,.fc-unthemed tbody,.fc-unthemed .fc-divider,.fc-unthemed .fc-row,.fc-unthemed .fc-content,.fc-unthemed .fc-popover,.fc td,.fc th{border-color:var(--cm-line)!important;}
.fc-day-header,.fc-widget-header,.fc-widget-header th,thead.fc-head th{background:var(--cm-surface)!important;color:var(--cm-muted)!important;border-color:var(--cm-line)!important;font-weight:500!important;font-size:12px!important;letter-spacing:.04em;}
.fc-unthemed td.fc-today,.fc-day.fc-today,.fc-bg td.fc-today{background:color-mix(in oklab,var(--cm-accent) 10%,transparent)!important;}
.fc-day-number,.fc-day-top .fc-day-number{color:var(--cm-ink2)!important;opacity:1!important;}
.fc-day-top.fc-today .fc-day-number{color:var(--cm-accent)!important;font-weight:700!important;}
.fc-other-month .fc-day-number,.fc-day-top.fc-other-month{opacity:.45!important;}
.fc-event,a.fc-event,.fc-day-grid-event{background-color:color-mix(in oklab,var(--cm-surface) 85%,transparent)!important;color:var(--cm-ink)!important;border-radius:6px!important;}
.fc-event .fc-content,.fc-event .fc-title,.fc-event .fc-time{color:inherit!important;background:transparent!important;}
.fc-event:hover{background-color:var(--cm-raised)!important;}
.fc-popover,.fc-popover .fc-header{background:var(--cm-surface)!important;color:var(--cm-ink)!important;border-color:var(--cm-line)!important;}
/* header buttons: Today, arrows, Week / Month / Agenda, + */
.fc-button,.fc-state-default,.calendar_header .btn,.calendar_view_buttons .btn,.calendar_header button,.header-bar .btn{background:var(--cm-surface)!important;background-image:none!important;color:var(--cm-ink)!important;border:1px solid var(--cm-line)!important;box-shadow:none!important;text-shadow:none!important;}
.fc-state-active,.fc-state-down,.calendar_view_buttons .btn.active,.calendar_view_buttons .btn[aria-pressed="true"],.calendar_view_buttons .btn[aria-selected="true"]{background:var(--cm-raised)!important;color:var(--cm-ink)!important;font-weight:600!important;}
.fc-button:hover,.calendar_header .btn:hover{background:var(--cm-raised)!important;}
.calendar_header .navigation_title,.calendar_header h2,.calendar_header .navigation_title-text{color:var(--cm-ink)!important;text-decoration:none!important;font-weight:600!important;}
/* mini calendar */
#minical,#minical .fc-widget-content,#minical .fc-other-month,#minical .fc-header,#minical td,#minical th,#minical table{background:transparent!important;background-image:none!important;text-shadow:none!important;border-color:transparent!important;box-shadow:none!important;}
#minical .fc-toolbar,#minical .fc-header-toolbar{background:transparent!important;color:var(--cm-ink)!important;}
#minical .fc-toolbar h2,#minical .fc-header h2{color:var(--cm-ink)!important;}
#minical .fc-day-number,#minical td{color:var(--cm-ink2)!important;}
#minical .fc-other-month .fc-day-number,#minical .fc-other-month{color:var(--cm-muted)!important;opacity:.6!important;}
#minical .fc-today,#minical td.fc-today .fc-day-number,#minical .fc-today .fc-day-number{color:var(--cm-accent)!important;font-weight:700!important;}
#minical .fc-state-highlight,#minical td.fc-today{background:color-mix(in oklab,var(--cm-accent) 14%,transparent)!important;border-radius:6px!important;}
#minical .slot-available{background:var(--cm-raised)!important;color:var(--cm-accent)!important;}
#minical .event .fc-day-content{border-color:transparent var(--cm-accent) var(--cm-accent) transparent!important;}
/* calendar list in the right sidebar */
#right-side .context_list .context-list-toggle-box,#right-side .context_list li:hover{background:transparent!important;}
#right-side .context_list li{color:var(--cm-ink)!important;}
#right-side .context_list .calendar-color,#right-side .context-list-toggle-box .group_color{border-color:transparent!important;}
#right-side .accordion-head,#right-side .element_toggler,#right-side h2,#right-side .rs-section h2{color:var(--cm-muted)!important;background:transparent!important;border-color:var(--cm-line)!important;}
/* dark repaint (tagged by the content script from what actually renders light; ids in :not() outrank Canvas's !important rules) */
html.commons-darkfix [data-cm-bg="1"]:not(#_cm_):not(#_cm_){background-color:var(--cm-surface)!important;background-image:none!important;}
html.commons-darkfix [data-cm-bg="2"]:not(#_cm_):not(#_cm_){background-color:var(--cm-raised)!important;background-image:none!important;}
html.commons-darkfix [data-cm-ink="1"]:not(#_cm_):not(#_cm_){color:var(--cm-ink)!important;}
html.commons-darkfix [data-cm-ink="2"]:not(#_cm_):not(#_cm_){color:var(--cm-muted)!important;}
html.commons-darkfix [data-cm-line]:not(#_cm_):not(#_cm_){border-color:var(--cm-line)!important;}
html.commons-darkfix [data-cm-shadow]:not(#_cm_):not(#_cm_){text-shadow:none!important;}
html.commons-darkfix body,html.commons-darkfix #application,html.commons-darkfix #wrapper,html.commons-darkfix #main,html.commons-darkfix #content{background-color:var(--cm-bg)!important;}
html.commons-darkfix input::placeholder,html.commons-darkfix textarea::placeholder{color:var(--cm-muted)!important;}
`;
  }


  /* ---------- fonts ----------
   * One list for the app, Canvas pages, the popup and the settings page.
   * kind: google / fontshare (free, loaded on demand), system (already on the device, nothing to load),
   * local (a font you may own; falls back to a free look-alike that is loaded). */
  const G = "google", FS = "fontshare", SYS = "system", LOCAL = "local";
  const FONTS = [
    { name: "Inter", group: "Clean", kind: G },
    { name: "San Francisco", group: "Clean", kind: SYS, stack: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "SF Pro", "Helvetica Neue"', note: "Apple's own font. Shows on Mac, iPhone and iPad; other computers use their system font." },
    { name: "Geist", group: "Clean", kind: G },
    { name: "Satoshi", group: "Clean", kind: FS, slug: "satoshi" },
    { name: "General Sans", group: "Clean", kind: FS, slug: "general-sans" },
    { name: "Switzer", group: "Clean", kind: FS, slug: "switzer" },
    { name: "Helvetica", group: "Clean", kind: SYS, stack: '"Helvetica Neue", Helvetica, Arial' },
    { name: "Segoe UI", group: "Clean", kind: SYS, stack: '"Segoe UI Variable Text", "Segoe UI"', note: "Windows' own font. Other computers use their system font." },
    { name: "Roc Grotesk", group: "Bold & modern", kind: LOCAL, stack: '"Roc Grotesk", "roc-grotesk"', fallback: "Cabinet Grotesk", note: "Roc Grotesk is a paid font: it's used if it's installed on your computer, otherwise the free Cabinet Grotesk, which looks close." },
    { name: "Cabinet Grotesk", group: "Bold & modern", kind: FS, slug: "cabinet-grotesk" },
    { name: "Clash Grotesk", group: "Bold & modern", kind: FS, slug: "clash-grotesk" },
    { name: "Space Grotesk", group: "Bold & modern", kind: G },
    { name: "Bricolage Grotesque", group: "Bold & modern", kind: G },
    { name: "Instrument Sans", group: "Bold & modern", kind: G },
    { name: "Plus Jakarta Sans", group: "Friendly", kind: G },
    { name: "Manrope", group: "Friendly", kind: G },
    { name: "Figtree", group: "Friendly", kind: G },
    { name: "Outfit", group: "Friendly", kind: G },
    { name: "Poppins", group: "Friendly", kind: G },
    { name: "DM Sans", group: "Friendly", kind: G },
    { name: "Nunito", group: "Friendly", kind: G },
    { name: "Lexend", group: "Easy to read", kind: G },
    { name: "Atkinson Hyperlegible", group: "Easy to read", kind: G },
    { name: "IBM Plex Sans", group: "Easy to read", kind: G },
    { name: "Source Serif 4", group: "Serif", kind: G },
    { name: "Newsreader", group: "Serif", kind: G },
    { name: "Fraunces", group: "Serif", kind: G },
    { name: "JetBrains Mono", group: "Mono", kind: G },
    { name: "Geist Mono", group: "Mono", kind: G },
  ];
  const FONT_BY_NAME = Object.fromEntries(FONTS.map((f) => [f.name.toLowerCase(), f]));
  const TAIL = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const clean = (n) => String(n || "").replace(/[^\w\s-]/g, "").trim();
  function fontInfo(name) {
    const n = clean(name) || "Inter";
    return FONT_BY_NAME[n.toLowerCase()] || { name: n, kind: G }; // anything typed in is tried as a Google Font
  }
  function fontFamily(name) {
    const f = fontInfo(name);
    if (f.kind === SYS) return `${f.stack}, ${TAIL}`;
    if (f.kind === LOCAL) return `${f.stack}, "${f.fallback}", ${TAIL}`;
    return `"${f.name}", ${TAIL}`;
  }
  function fontHref(name) {
    let f = fontInfo(name);
    if (f.kind === LOCAL) f = fontInfo(f.fallback);
    if (f.kind === SYS) return null;
    if (f.kind === FS) return `https://api.fontshare.com/v2/css?f[]=${f.slug}@400,500,600,700&display=swap`;
    return `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f.name).replace(/%20/g, "+")}:wght@400;500;600;700&display=swap`;
  }
  /* Load (or drop) the stylesheet for a font in a document. */
  function loadFont(name, doc = document, id = "commons-font") {
    const href = fontHref(name);
    let link = doc.getElementById(id);
    if (!href) { link?.remove(); return; }
    if (!link) { link = doc.createElement("link"); link.id = id; link.rel = "stylesheet"; (doc.head || doc.documentElement).append(link); }
    if (link.getAttribute("href") !== href) link.setAttribute("href", href);
  }

  root.CommonsThemes = { THEMES, TOKEN_KEYS, TOKEN_LABELS, resolve, cssVars, canvasSkin, wantsDark, inSchedule, FONTS, fontInfo, fontFamily, fontHref, loadFont };
})(typeof self !== "undefined" ? self : globalThis);
