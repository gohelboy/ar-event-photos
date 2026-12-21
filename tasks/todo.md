# Task

## Objective

Stop the production admin crash after deploy, and let the deployed admin page read static event files.

## Understanding

On Vercel there is no `/api/events`. The SPA rewrite returns `index.html` with status 200. `listEvents()` then treats that as success, `data.events` is missing, and AdminApp crashes on `events.length`.

## Relevant Files

- `src/lib/api.js`
- `src/admin/AdminApp.jsx`
- `server/eventStore.js`
- `vercel.json`
- `public/events/index.json`

## Root Cause / Requirements

- Production admin must not crash when the local API is missing.
- Deployed admin should list prepared events and show QR codes from static files.
- Create, upload, prepare, and delete stay local-only.

## Plan

- [ ] Reject non-JSON API responses
- [ ] Write and read a static `events/index.json`
- [ ] Fall back to static event files in production admin
- [ ] Guard missing `events` / `photos` arrays
- [ ] Verify with a static host that has no API

## Verification

- [ ] Production-like static host: admin list loads without crash
- [ ] Guest page still loads from static event files
- [ ] Local admin API still works

## Review
