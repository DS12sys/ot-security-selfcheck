# README image snippet

Paste below the intro paragraph in `README.md` (after the first paragraph, before "## What it does"). Paths are relative to the repo root.

```markdown
![OT Security Self-Check on a desktop browser: progress bar reading 3 of 21 done, 2 partial, 1 not applicable, above the Access Control family with AC-2 marked Done and a sample note.](docs/launch/screenshot-desktop-1280x800.png)

<img src="docs/launch/screenshot-mobile-375x812.png" width="250" alt="The same checklist on a 375-pixel phone screen: disclaimer banner, privacy note, progress, a 2-by-2 button grid and AC-2 marked Done.">

Screenshots use sample statuses and a harmless example note.
```

Notes:
- The mobile image is shown at 250 px wide so it doesn't dominate the page; GitHub renders the `<img>` tag.
- If the images move out of `docs/launch/` (for example to `docs/images/`), update both paths.
- Regenerate after UI changes: `npm run build`, start `npx vite preview --port 4399 --strictPort`, then `node docs/launch/source/screenshots.mjs`.
