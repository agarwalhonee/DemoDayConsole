# Demo-Day Stage & Q&A Console

A dark-mode live-ops console for pacing startup pitches, managing a speaker queue, and capturing panel Q&A notes—built with pure HTML5, CSS3, and vanilla JavaScript.

## Live Demo
`https://<your-username>.github.io/<console-repo-name>/`

## Key Features
- **Pitch & Q&A Countdown Timer:** Switches between 3:00 pitch and 2:00 Q&A slots, with amber final-minute warnings and red overtime tracking.
- **Speaker Queue:** Click any startup to load it on stage, add new teams on the fly, or remove entries.
- **Live Q&A Notes:** Per-startup notes auto-save to `localStorage`, with one-click summary copy and full `.txt` export.
- **Keyboard Shortcuts:**
  - `Space` — Start / Pause timer
  - `Q` — Switch Pitch / Q&A slot
  - `N` — Next startup
  - `R` — Reset timer

## Architecture & Scope
- **Timer State Management:** Uses `setInterval` / `clearInterval` with input-focus guards so shortcuts do not fire while typing notes or adding startups.
- **Local Storage Only:** Queue edits and Q&A notes stay in the current browser via `localStorage` (no backend or multi-user sync).
