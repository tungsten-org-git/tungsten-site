---
title: Tungsten Site
emoji: 🌐
colorFrom: blue
colorTo: indigo
sdk: static
license: mit
pinned: false
short_description: Tungsten suite landing page, guides and free mirror site
---

# Tungsten Site

The landing page, guides and free mirror site for the Tungsten suite.

- **Live site (Freebuff Sites, Cloudflare):** https://tungsten-suite-p2h5ie.freebuff.site/
- **GitHub mirror:** https://github.com/tungsten-org-git/tungsten-site
- **Hugging Face Space:** https://huggingface.co/spaces/tungsten-org/tungsten-site

## What is here

```text
index.html          suite landing page, tool cards, backup helper, privacy notes
style.css           shared styles for the landing page and guides
guides/             four short guides, one per search question
worker.js           site worker: serves static files and counts anonymous events in D1
robots.txt          allows crawling, points to sitemap.xml
sitemap.xml         public URLs of the site
```

The live site also hosts copies of the apps under `/xray/`, `/write/`, `/calc/` and `/openpolyglot/`, plus single-file HTML downloads under `/downloads/`. A small build step copies `version-a/` from each app repo into the deployed site; those copies are not committed here.

## Anonymous counter

`worker.js` stores one row per day, app and event in D1 (`page_view`, `return_visit`, `scan_started`, `scan_finished`, `task_done`). It stores no cookies, IDs or IP addresses. Read the totals as JSON at `/api/stats`.

## Backup

Every app keeps its data in `localStorage`. The landing page can export and restore all Tungsten keys on this origin in one JSON file:

```json
{ "app": "tungsten-suite", "version": 1, "state": { "xray:free-scans:v1": "...", "calc.history": "..." } }
```

This covers data saved while using the apps on the suite site. The Hugging Face copies and the single-file builds keep their own data and have their own Settings → Backup & reset.

## Design

Part of the Tungsten suite. Shared rules live in `AGENTS.md`.

Built by **Tungsten Fern** — X: [@TungstenFern](https://x.com/TungstenFern) — contact: **contact.enforced387@passinbox.com**

MIT License.
