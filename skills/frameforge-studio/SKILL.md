---
name: frameforge-studio
description: Open the Frameforge studio to preview compositions with sound, see the production process, tune declared variables and request renders. Use when the user wants to look at or tweak a film.
---

# Studio

On MCP hosts, call `studio_start` (default port 4317) to start the studio and get its `http://127.0.0.1:<port>/` URL, and `studio_stop` when done. From a repository clone: `VIDEO_ENTRY=examples/samples/index.tsx npm run dev` then open http://127.0.0.1:4317 (another entry file works too). The rail lists compositions; the stage plays with sound (derived effects included); the inspector shows the brief, the process log (`process.json`), tunable `variables` with overrides, and render jobs. Stop the server when done. Stills without the studio: `contact_sheet` or `still` on MCP hosts (CLI: `npm run render -- <entry.tsx> <Id> <sheet.png> --frames 30,120,240`, setting `FRAMEFORGE_PORT` to a free port when another render is running).
