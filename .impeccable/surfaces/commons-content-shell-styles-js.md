---
version: 1
slug: "commons-content-shell-styles-js"
primary_target: "commons/content/shell/styles.js"
related_targets: ["commons/content/shell/views.js","commons/content/shell/shell.js"]
---

# Commons overlay (shell)

Scope: the Commons app drawn over Canvas: rail, top bar, overview, tasks, calendar, courses, course detail, grades, notes, appearance, settings, task detail, command palette.
Mode: operate. Audience: high school students on Chromebooks and laptops. Job: know what's due next and check it off.
Constraints: plain JS, Shadow DOM, theme tokens (--c-*) drive every colour so all 13 themes still work; GSAP 3 vendored at commons/lib/vendor; reduced motion respected.

## Direction contract

THESIS: The category standard executed at Todoist/Linear/Things 3 craft. Refuses the decorated student-dashboard (pastel tile shelf, greeting hero, widget soup); the task list is the page.

OWN-WORLD: White content surface, cool grey #f6f7f9 sidebar, ink #1f2328, muted #656d76, 1px #e6e8eb hairlines, one blue #3b6cf6 for primary action, selection and today; red #d1242f only for overdue/missing. Inter at a 12/13/14/16/20/28 scale, tabular numerals. Round Todoist-style check circles, 6-8px control radius, 12px card radius, 1.75-stroke line icons.

STORY: The student opens Canvas, sees today's work grouped Overdue / Due today / Next 7 days, checks one off (it fills, ticks, and slides away with Undo), opens a task for details, jumps anywhere with Cmd-K.

FIRST VIEWPORT: 240px grey sidebar (nav, courses, inbox/settings, user); 56px top bar (title, search with Cmd-K, blue "Canvas page"); main column with H1 greeting plus one date/count line, Today/Upcoming/Completed tabs, grouped task rows with an inline "Add task" row; 320px right column: month calendar card, grades card with course bars, focus timer.

FORM: The usual (standing exit, canon), chosen by the user; seed:e5a729db9cba22da. Benchmarks: Todoist, Linear, Things 3.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

Signature motion: the check-off (circle fill + tick draw + row collapse, Undo toast), built with GSAP; tab underline slides between tabs.
