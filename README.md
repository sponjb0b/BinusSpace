# BinusSpace

A website for finding and booking campus rooms. Browse rooms, inspect each room's weekly class schedule on a timeline, and book free slots. See `../REQUIREMENTS.md` for the full spec.

Built with **React + TypeScript + Vite**, function components only, no `any`.

## Install & run

```bash
npm install
npm run dev      # start dev server
npm run build    # type-check (tsc -b) + production build
npm run preview  # serve the production build
```

Open the URL printed by `npm run dev` (default `http://localhost:5173`).

## Libraries

| Library | Purpose |
|---|---|
| `react`, `react-dom` | UI framework (function components only). |
| `react-router-dom` | Client-side routing (`/rooms`, `/rooms/:id`, `/my-bookings`, 404). Required by the spec. |
| `vite`, `@vitejs/plugin-react`, `typescript` | Build tooling and type checking. |
| `tsx` *(dev only)* | Runs the `*.selfcheck.ts` logic checks outside the browser. Not imported by the app. |

No UI framework is used — styling is plain CSS implementing a Minimalist Swiss / International Typographic Style system (`src/index.css`). Data is fetched with the native `fetch` API (no Axios / TanStack Query needed).

## Design system

Swiss/International Typographic Style:
- Strict grid, generous negative space, flat surfaces, 0px border radius, 1px hairline dividers (`#E5E5E0`).
- Palette: warm paper `#F7F6F2`, white/stone surfaces, charcoal ink `#111111`, muted gray `#666666`, International Orange `#FF3B00` accent used only for primary CTAs / active states / focus.
- Type: Inter (neo-grotesque) for text with tight tracking on oversized headlines, JetBrains Mono for numbers, tags, labels, and times.
- Motion: 150ms ease-out color inversions only.
- Responsive: the multi-column grid collapses to a clean single column; the sidebar becomes a top bar on narrow viewports.

## Project structure

```
src/
  lib/          time, api fetch, storage, booking validation, timeline builder, helpers
  store/        app context + provider (dataset, bookings, toasts)
  components/   Layout, Sidebar, Toasts, Modal, BookingForm, EditTimeModal, CancelModal
  pages/        RoomsPage, RoomDetailPage, MyBookingsPage, NotFoundPage
  types.ts      data + domain types
```

## Technical decisions

- **Data as an API.** `db.json` lives in `public/data/db.json` and is fetched over HTTP from `/data/db.json`; it is never imported into code, matching the requirement. TypeScript types are hand-written in `src/types.ts`.
- **Bookings in the browser.** User bookings persist in `localStorage` (`binusspace.bookings.v1`). The sidebar expand/minimize state also persists (`binusspace.sidebar.minimized`).
- **Single validation source.** All 8 booking rules live in `src/lib/booking.ts` and are reused by the booking form, the Edit-time modal, and drag-and-drop, so every entry point enforces the same rules. Errors show on blur or on Confirm, never while typing; Confirm is disabled while any rule fails.
- **Filters in the URL.** Search (300ms debounce), building, min capacity, facilities, and sort all live in the query string via `useSearchParams` with `replace`, so a filtered view is shareable by link without stacking history.
- **Drag-and-drop** uses the native HTML5 drag API (no library). Only the user's own, not-yet-past bookings are draggable; the drop position snaps to 30-minute slots, duration is preserved, and rules 1–7 are re-validated — on failure the booking stays put and an error toast appears. An **Edit time** button provides the same move without a mouse.
- **Logic self-checks.** `src/lib/booking.selfcheck.ts` (14 assertions) and `src/lib/timeline.selfcheck.ts` (10 assertions) verify the core rules and timeline math. Run with `npx tsx src/lib/booking.selfcheck.ts`. They are excluded from the build via `tsconfig.app.json` and are not part of the bundle.

## Known limitations

- Only one implicit user; there is no auth or multi-user separation (per the spec, bookings are per-browser).
- Drag-and-drop uses the native HTML5 API, which has no touch support, so moving a booking by drag works with a mouse only. The keyboard-accessible **Edit time** button covers touch/keyboard users.
- Mobile/tablet layout is provided as a courtesy (single-column collapse) but the spec only targets desktop/laptop.
- No virtualization on the timeline or room grid; fine for the provided dataset size.
