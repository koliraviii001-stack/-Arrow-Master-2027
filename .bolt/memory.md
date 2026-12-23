# Project memory

## Product intent & audience

- **Arrow-Master-2027**: a web-based game delivered as a Vite + React app.
- Ships as a PWA: offline support and service-worker/PWA assets are generated at build time.
- Distributed as a zip archive; project source must be extracted before tooling works (missing `package.json` errors prior to extraction are expected, not real issues).

## Brand personality & voice

- No explicit brand/voice guidance provided yet.

## Visual design & UX direction

- No design specifics observed yet; details pending inspection of app source.

## Decisions, constraints & rationale

- Project name in tooling: **Arrow-Master-2027**.
- Build stack: Vite + React; dev server run via `npm run dev`, preview shown in the Preview panel.
- **Constraint:** pinned `esbuild` version conflicted with the Vite version's peer requirement; resolved by upgrading esbuild in `package.json`. Do not downgrade esbuild back.
- Bundle is small (~111 KB compressed), including PWA/offline assets — lightweight, fast-loading game footprint.
- Type checking passes; treat type errors as regressions if they reappear.

## Open questions & assumptions

- Gameplay mechanics, theme, and target audience details are unknown (only inferred from the name that it's archery/arrow-related).
- No design system, styling approach, or color/typography direction confirmed yet.
- Assumption: PWA/offline capability is intentional and should be preserved through changes.
- Deployment target and hosting preferences not yet specified.