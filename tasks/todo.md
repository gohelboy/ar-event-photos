# Task

## Objective

Store events in `public/events` so guest QR pages work from static files on Vercel.

## Plan

- [ ] Write event files and guest `event.json` into `public/events`
- [ ] Load guest pages from static event files
- [ ] Add Vercel SPA rewrite and README notes
- [ ] Verify local guest load, production build output, and camera page

## Verification

- [ ] Local guest page loads a prepared event from `/events/:id/event.json`
- [ ] `npm run build` copies event files into `dist/events`
- [ ] Guest camera page still opens

## Review
