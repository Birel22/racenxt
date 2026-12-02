# Racenxt

Race Hub pages for athletes: one link with their season, live schedules in each fan's time zone, where to watch, car and sponsors.

## Structure

- `docs/` – the website (served by GitHub Pages)
  - `index.html` – landing page
  - `404.html` – fan page; any address like `/racenxt/<athlete>` shows that athlete's Race Hub
  - `fan.css`, `fan.js` – the fan page styles and code, shared by 404.html and every athlete page (test any page with `404.html?a=<athlete>`)
  - `admin.html` – admin space (championships, races, sessions, circuits, vehicles, review queue, athletes)
  - `rnx-data.js` – loads an athlete's data from the database
  - `config.js` – public database address and key
- `supabase/migrations/` – database structure and security rules
- `supabase/functions/ics/` – calendar files (add sessions, subscribe)
- `supabase/seed/` – starter data

Spec: Racenxt – V1 Product Spec (Claude doc).
