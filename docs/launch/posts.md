# LinkedIn drafts: OT Security Self-Check

Drafts, 5 December 2026. Not posted. The maintainer publishes, after the checks below.

## Before posting (from docs/POSITIONING.md)

- [ ] v0.1.0 has shipped and the public repo is live with the MIT license file. Replace `[repo link]`.
- [x] Citation settled: "selected from SP 800-53 Rev. 5 for OT use" (approved 5 December 2026).
- [ ] The CSP test and the zero-outside-requests E2E test pass on the release build (backs "nothing leaves your browser").
- [ ] Attach `social-card-1200x627.png` (alt text below) or `screenshot-desktop-1280x800.png`.

Neither draft claims the tool is compliant, certified, complete or NIST-approved, or promises to "secure your plant". Draft A uses "compliant" only to say the tool does not give that verdict. Both carry the not-endorsed line.

---

## Draft A: portfolio announcement (about 120 words)

I built a free, open-source OT security self-check. It runs in your browser, and nothing leaves it.

What it does:
- 21 starter controls selected from SP 800-53 Rev. 5 for OT use, in 10 families
- Four statuses per control: not started, partial, done, not applicable
- Progress by family and overall
- CSV and JSON export

What it does not do: score you, rate risk or call anything compliant. It is a self-assessment aid, not an audit. For a full assessment, use CISA CSET or a qualified assessor.

Built for small OT operators with no security staff, consultants starting an engagement, and students learning how SP 800-53 controls apply to Operational Technology.

MIT license. Not affiliated with or endorsed by NIST.

[repo link]

---

## Draft B: what I learned building it (about 140 words)

The most important feature in my OT security self-check is one you cannot see. It sends nothing.

Plant operators will not type site details into a tool that phones home, and they should not. So every answer stays in the browser.

Three decisions hold that line:
- No accounts, no server, no analytics.
- A Content Security Policy with connect-src 'none', so the page cannot send data anywhere.
- An end-to-end test that fails if the page makes a single request to another site.

Two lessons for me:
- Privacy is a build rule, not a settings page. Write the test first.
- Saying less is a feature. No score, no compliance verdict. 21 controls is a first look, not an assessment.

Exports are plain text, so the app tells you to store them like any sensitive document.

Not endorsed by NIST.

[repo link]

---

## Alt text for the social card

OT Security Self-Check. A private, 21-control OT security self-check that runs in your browser. Free and open source under MIT. Sample rows show AC-2 done, AC-3 partial, CM-2 done and SC-7 not started. Footer: self-assessment aid, not a compliance determination, not endorsed by NIST.
