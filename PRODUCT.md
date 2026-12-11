# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

High school students whose school uses Canvas, often on a school Chromebook or laptop, opening Canvas between classes and at home in the evening. Their job: find out what is due next, get it done, and check it off. Many short assignments across six or seven courses; GPA matters with honors/AP weighting.

## Product Purpose

Commons for Canvas is a free Chrome extension that lays a calmer, faster workspace over the student's own Canvas. Success: a student opens Canvas and knows within seconds what is due today and next, and can mark work done without hunting through Canvas pages.

## Positioning

Every feature that comparable extensions sell as Pro (what-if grades, grade goals, theme rotation, calendar export, custom focus lengths) is free, with no account and no tracking. It runs entirely in the student's Canvas tab against their own Canvas session; nothing is sent elsewhere.

## Operating Context

Runs on `*.instructure.com` and school custom Canvas domains the student allows. Takes over Canvas's left navigation on every page, opens as a full-screen app on the Canvas home page, and leaves Canvas's own pages usable underneath ("Canvas page" / "Classic dashboard").

## Capabilities and Constraints

- Plain JavaScript Chrome MV3 extension, no build step; UI renders in a Shadow DOM so Canvas CSS cannot reach it.
- Data from the Canvas REST API: courses and grades, planner items, missing submissions, announcements, colours, unread inbox count.
- Views: overview, tasks, calendar, courses and course detail (what-if and goals), grades and GPA, notes, appearance (13 themes plus custom), settings, task detail panel, command palette.
- Checking off Canvas work writes a planner override to Canvas.
- Must stay readable on low-spec Chromebooks; motion must respect reduced-motion.

## Brand Commitments

Name: "Commons". The previous forest-green "Study Commons" look is not a commitment and has been replaced.

Standing preference (chosen 2026-12-10): the familiar productivity-app look, played straight, at the craft level of Todoist, Linear and Things 3. No novelty world; polish, precision and one delightful check-off moment.

## Evidence on Hand

No real student data, testimonials or usage numbers. The test harness uses synthetic courses and assignments.

## Product Principles

1. What's due next comes first, always.
2. Free means free: no locked features, no upsell surfaces.
3. Never lose Canvas: the real page is one click away.
4. Calm under load: a heavy week should still read at a glance.

## Accessibility & Inclusion

Keyboard-operable throughout, visible focus, reduced-motion respected, WCAG AA contrast in every theme.
