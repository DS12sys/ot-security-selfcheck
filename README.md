# OT Security Self-Check

**A private, 21-control OT security self-check that runs in your browser.**

OT Security Self-Check is a free, open-source checklist for a starter set of 21 controls selected from SP 800-53 Rev. 5 for OT use. Mark each control's status, add notes and track progress by family. Everything stays in your browser: no accounts, no server, no analytics. Export to CSV or JSON. It is a self-assessment aid, not a compliance determination.

## What it does

- Lists 21 starter controls selected from SP 800-53 Rev. 5 for OT use, with guidance from NIST SP 800-82 Rev. 3, grouped into 10 families.
- For each control, mark a status (not started, partial, done, not applicable) and add an optional note.
- Shows progress by family and overall. Saves automatically in your browser.
- Exports to CSV and JSON, imports a JSON export, and clears everything with one button.

It does not score you, rate risk or give any "compliant" verdict. For a full assessment, use a tool such as CISA CSET or a qualified assessor.

## Disclaimer

**Self-assessment aid only. This is not a compliance determination, audit, certification, or attestation, and it is not endorsed by NIST.**

This software and its content are provided "as is," without warranty of any kind, express or implied, including accuracy, completeness, or fitness for a particular purpose. Using it does not establish compliance with any law, regulation, or standard. To the fullest extent permitted by law, the authors are not liable for any damages arising from its use.

## Privacy

This tool collects no data. Your entries stay in your browser's local storage until you clear them; the hosting provider may keep standard server logs under its own privacy policy.

The production build sets a Content Security Policy (`default-src 'self'; connect-src 'none'`) so the page cannot send data anywhere, and it loads nothing from other sites.

## Protect your exports

CSV and JSON exports are **plain-text files**. They are not encrypted. Anyone who can open the file can read every status and note in it. Store and share them the way you would any other sensitive document about your site.

Notes can easily end up holding sensitive details. Don't put passwords, IP addresses or other plant details in them. Use **Clear all data** when you are done on a shared computer.

## Source and attribution

Source: NIST. Controls selected from SP 800-53 Rev. 5 for OT use, with guidance from SP 800-82 Rev. 3 (September 2023). Summaries are paraphrased by this project.

- NIST SP 800-82 Rev. 3: https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-82r3.pdf
- NIST SP 800-53 Rev. 5: https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final

This project is not affiliated with, reviewed by, or endorsed by NIST or the U.S. Government.

Control titles were checked against the NIST OSCAL SP 800-53 Rev. 5 catalog (version 5.2.0). The starter set is selected from SP 800-53 Rev. 5 for OT use by this project. It is not NIST's official OT overlay. IEC 62443 is not covered.

## NOTICE

Control identifiers and titles: NIST SP 800-53 Rev. 5 / SP 800-82 Rev. 3, U.S. Government works not subject to U.S. copyright. Summaries and OT notes: original paraphrases, licensed under MIT with the code.

## Run it

Needs Node.js 24 (or 22.22 and later) and npm.

```sh
npm ci            # install the pinned dependencies
npm run dev       # start a local dev server
npm test          # run the unit tests
npm run build     # type-check and build static files into dist/
npm run preview   # serve the built files locally
```

To build for a GitHub Pages project site, set the base path first:

```sh
BASE_PATH=/your-repo-name/ npm run build
```

In Git Bash on Windows, prefix the command with `MSYS_NO_PATHCONV=1` so the path is not rewritten.

To run the end-to-end tests against a GitHub Pages-style build served under `/ot-security-selfcheck/`:

```sh
npm run test:e2e:pages
```

## Deploy

The site is hosted on GitHub Pages at `https://<user>.github.io/ot-security-selfcheck/`.

1. In the GitHub repo, open **Settings → Pages** and set **Source** to **GitHub Actions**. Do this once.
2. Push to `main`, or run the **Deploy to GitHub Pages** workflow by hand from the Actions tab.

The workflow (`.github/workflows/pages.yml`) installs with `npm ci`, runs the unit tests, builds with `BASE_PATH=/ot-security-selfcheck/` and publishes `dist/`. If the repo is renamed, change `BASE_PATH` in that file to match. No `.nojekyll` file is needed, because the Actions deploy does not run Jekyll.

The control list lives in `src/data/controls.nist-sp800-82r3.v1.json`. Saved answers are keyed by control ID, so a later revision only needs a new data file and a one-line change in `src/main.ts`.

## License

Code and original summaries: [MIT](LICENSE), copyright 2026 OT Self-Check contributors. See NOTICE above for the NIST material.
