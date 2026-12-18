# WorkTime Frontend — React/Vite Phase 1

## What is included
- React + Vite + TypeScript app shell
- Original HTML body, CSS, and JavaScript preserved in `src/legacy/`
- A compatibility bridge mounts the existing UI in React and loads the legacy behavior after markup is inserted.
- Existing localStorage keys and UI behavior are intentionally retained.

## Run
1. Install Node.js LTS (npm included).
2. Open a terminal in this folder.
3. Run `npm install`
4. Run `npm run dev`
5. Open the local URL printed by Vite.

## Important migration note
This is a safe Phase 1 React/Vite bootstrap, **not yet a full component rewrite**.
The original UI logic still uses imperative DOM APIs. The next phase should convert
features incrementally (calendar, shift editor, settings, appointments, summary)
into React components/state, verifying each feature and preserving CSS.
Do not start backend integration until the frontend migration and behavior checks
are completed.
