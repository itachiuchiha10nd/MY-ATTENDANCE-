# MY ATTENDANCE (Batch A)
Offline-first PWA. No build step.
**Run:** `python3 -m http.server 8080` in this folder, open http://localhost:8080 (service workers need http/https, not file://).
**Install on phone:** host the folder on GitHub Pages / Netlify / Cloudflare Pages, open the URL in Chrome, Add to Home screen.
**Tests:** `node test.js` (core maths).
**Layout:** core.js (pure calculations) · app.js (UI + IndexedDB, one atomic state object) · sw.js (offline cache; bump `V` on each release).
**Data rules:** records reference subjects by stable id, so renaming never orphans history. Deleting a timetable slot keeps its records. Import validates the file and stores a restore point first.
