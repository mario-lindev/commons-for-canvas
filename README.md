# Commons for Canvas

A free Chrome extension that gives Canvas a calmer, faster home: one to-do list for everything that's due, a what-if grade calculator, a GPA calculator, a focus timer, notes and themes that cover every Canvas page. No account, no paywall, no tracking.

## Download

**[⬇ Download the latest build (Commons-for-Canvas.zip)](https://github.com/mario-lindev/commons-for-canvas/releases/latest/download/Commons-for-Canvas.zip)**

The zip is rebuilt automatically every time the extension changes, so this link always gives you the newest version.

## Install

1. Unzip the download into a folder you'll keep. Chrome runs the extension from it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick the unzipped folder (the one with `manifest.json` in it).
4. Open your school's Canvas. Addresses ending in `instructure.com` work straight away; for any other address, click the Commons toolbar icon and connect it.

## Update

Download the zip again, replace the folder's contents with it, then press ↻ on the Commons card in `chrome://extensions` and refresh Canvas.

## What's inside

- **Home:** what's due today, coming up and done, with check-off that syncs to Canvas, steps, time estimates and notes on any task.
- **Grades:** what-if scores for every assignment, the average you need to hit a goal, and an unweighted, weighted and cumulative GPA calculator.
- **Focus:** a focus timer with breaks that keeps running while you move around Canvas.
- **Themes:** light and dark themes applied to Canvas's own pages, not just the sidebar.
- **Shorter course names, a cleaner sidebar and ⌘K search** across tasks, courses and pages.

## Repo layout

- `commons/`: the extension itself (Manifest V3, plain JavaScript, no build step).
- `scripts/build-zip.sh`: packs `commons/` into `dist/Commons-for-Canvas.zip`.
- `.github/workflows/release.yml`: runs the build on every push to `main` and replaces the **latest** release.
- `test-harness/`: a small local mock of Canvas for trying changes (`node test-harness/server.mjs`, then open `http://localhost:5178`).

Commons is an independent, clean-room project written against the public Canvas API. It is not affiliated with Instructure, BetterCanvas or BetterCampus.
