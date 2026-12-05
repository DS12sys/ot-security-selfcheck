# Plan: OT Security Self-Check (v0.1.0)

Written by `build:planner` on 5 December 2026. This is the first build: a test run for all six departments.

**Goal:** A browser-only checklist for marking the status of a starter set of NIST SP 800-82 Rev. 3 OT controls, with notes, export and import. No data leaves the browser.

**Done when:** A user can:
- open the site and mark about 20 controls
- reload and still see their work
- export to CSV and JSON
- import the JSON in another browser
- wipe everything with one button

The page always shows "Self-assessment aid, not a compliance determination."

## Scope

**In for v1:**
- About 21 controls selected from SP 800-53 Rev. 5 for OT use, with guidance from SP 800-82r3.
- Each control gets a status (not started, partial, done, not applicable) and an optional note.
- Progress counts by family and overall.
- Autosave to localStorage.
- CSV and JSON export, JSON import, and "Clear all data".
- A warning that notes may hold sensitive details.
- Works on phone and desktop, and by keyboard.

**Out for v1:**
- Accounts, a backend, sync or analytics.
- IEC 62443 or any other paid standard.
- Baseline filtering (Low, Moderate, High) and the full overlay.
- Scoring, risk ratings or any "compliant" verdict.
- PDF reports, more than one assessment, or evidence uploads.
- Rev. 4 content. Only the way to swap it in later is built now.
- Other languages, offline install (PWA).

New ideas go on a v0.2 list.

**Starter controls (11 families):**
- AC-2, AC-3, AC-17
- AU-2, AU-6
- CM-2, CM-7, CM-8
- CP-9, CP-10
- IA-2, IA-5
- IR-4, IR-8
- PE-3
- RA-5
- SC-7, SC-8
- SI-2, SI-3, SI-4

Check each ID and title against the OSCAL SP 800-53 Rev. 5 catalog.

## Data model

**Control file:** `src/data/controls.nist-sp800-82r3.v1.json`
- Top level: `schemaVersion: 1`, `controlSetId: "nist-sp800-82r3-starter"`, `controlSetVersion: "1.0.0"`.
- `source`: `{ title, revision: "Rev. 3", published: "2023-09", url, baseCatalog: "SP 800-53 Rev. 5", note }`.
- `families`: `[{ id, name }]`.
- `controls`: `[{ id, family, title, summary, otConsideration?, sourceUrl }]`.
- `summary` is our own paraphrase, under 250 characters. No long quotes.

**Saved state:** localStorage key `otcheck:v1`
- `{ schemaVersion: 1, controlSetId, controlSetVersion, updatedAt, entries: { "AC-2": { status, note, updatedAt } } }`.
- Entries are keyed by control ID, so Rev. 4 only needs a new data file and a config line.
- Entries whose control isn't in the current set are kept and shown as "not in this control set". They're never dropped silently.

**OSCAL:**
- NIST publishes OSCAL for the SP 800-53 Rev. 5 catalog and its baselines.
- There's no OSCAL version of the 800-82r3 overlay.
- So the control file is written by hand and checked against the catalog.

## Stack

Vite + TypeScript, with no UI framework. Vitest for unit tests and Playwright for end-to-end tests. The output is plain static files with very few dependencies.

## Milestones

1. **Checklist with autosave.**
   - Load the control file and group controls by family.
   - Set status and notes, autosave, show progress counts.
   - Show the disclaimer banner and the sensitivity warning.
   - Unit tests: validator, state, storage round-trip.
   - E2E test: mark 3 controls, reload, they're still marked.
2. **Export and import.**
   - CSV with formula-injection escaping and a UTF-8 BOM.
   - JSON export.
   - JSON import with schema validation, a 1 MB cap, confirmation before it overwrites anything, and handling for unknown controls.
   - Unit tests: CSV escaping and import rejection.
   - E2E test: export, clear, import, and the state matches.
3. **Privacy hardening, clear data, responsive layout.**
   - Clear all data, with a confirmation.
   - Production CSP `default-src 'self'; connect-src 'none'`. No CDNs.
   - Notes are rendered only through `textContent`.
   - Layouts at 375 px and 1280 px, plus keyboard access.
   - E2E tests: localStorage is empty after clear, and the page makes zero outside requests.
4. **Review and release.** Each step waits for the maintainer's OK.
   - Set up CI.
   - Codex review, then fixes.
   - Create the repo, open a PR, tag v0.1.0.
   - Deploy.

## Top risks

- **Reads as a compliance verdict or NIST endorsement.** Fixed disclaimer, and Legal reviews the wording.
- **Sensitive plant details in notes.** Warning in the UI, CSP, one-click clear, and README guidance on protecting exports.
- **Wrong or extra controls.** Check the IDs against OSCAL, and say "selected for OT use" rather than claiming the official overlay.
- **Scope creep.** Stick to the out-of-scope list.

## Decisions for the maintainer

- **Host:** The planner recommends GitHub Pages. It's free and has no non-commercial clause.
- **Repo:** The planner recommends a public repo named `ot-security-selfcheck`, with an MIT license for the code.
- **Control list review:** Settled 5 December 2026. The maintainer approved the wording "selected from SP 800-53 Rev. 5 for OT use" instead of claiming Appendix F.

## Sources

- NIST SP 800-82r3: https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-82r3.pdf
- OT overlay page: https://csrc.nist.gov/projects/risk-management/sp800-53-controls/overlay-repository/nist-developed-overlay-submissions/operational-technology
- OSCAL 800-53 Rev. 5: https://github.com/usnistgov/oscal-content/tree/main/nist.gov/SP800-53/rev5/json
