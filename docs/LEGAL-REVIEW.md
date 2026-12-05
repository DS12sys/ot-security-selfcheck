---
type: legal-review
created: 2026-12-05
tags: [legal, ot-checklist, v0.1.0]
---

# Legal Review: OT Security Self-Check v0.1.0

Reviewed by Legal (counsel), 5 December 2026, against `PLAN.md`. **I am not a lawyer.** This is issue-spotting, not legal advice. Items marked **[Attorney]** need a licensed attorney to confirm.

## 1. Reuse of NIST text

- **Status:** NIST says works by its employees "are not subject to Copyright protection within the United States," while "foreign rights are reserved" ([NIST copyright, fair use and licensing statements](https://www.nist.gov/open/copyright-fair-use-and-licensing-statements-srd-data-software-and-technical-series-publications)). This follows 17 U.S.C. 105.
- **Third-party caveat:** The same page warns some NIST works "may have been written by third parties and may be subject to copyright protection." SP 800-82r3 quotes and reproduces outside material. Use only NIST-authored control IDs and titles.
- **Paraphrase, don't quote.** Keep summaries original and under 250 characters, as the plan says. Short control titles are fine.
- **Citation:** "Source: NIST. Controls selected from SP 800-53 Rev. 5 for OT use, with guidance from SP 800-82 Rev. 3 (September 2023). Summaries are paraphrased by this project." (softer wording approved by the maintainer on 5 December 2026, replacing the Appendix F citation) If any NIST text appears verbatim, add "Republished courtesy of the National Institute of Standards and Technology," as NIST asks.
- **No endorsement:** "This project is not affiliated with, reviewed by, or endorsed by NIST or the U.S. Government."
- **No NIST logo** or NIST-style branding anywhere. I couldn't find a general NIST logo policy online, so treat the logo as off-limits.

## 2. IEC 62443 exclusion

IEC 62443 is copyrighted and sold by IEC and ISA, and buyers get it under a restrictive license. Too close means:
- copying or closely paraphrasing requirement text
- reproducing its numbering structure (FR/SR/RE identifiers, security levels SL 1-4)
- publishing NIST-to-62443 mapping tables taken from the standard
- using ISA or IEC marks

Naming the standard factually ("not covered") is fine. Any future mapping needs a license review. **[Attorney]**

## 3. Disclaimers

**Banner (every page):**
> Self-assessment aid only. This is not a compliance determination, audit, certification, or attestation, and it is not endorsed by NIST.

**Footer:**
> Free, open-source self-check tool. Control summaries are paraphrased from NIST SP 800-82 Rev. 3 and SP 800-53 Rev. 5; read the official publications for authoritative text. Not affiliated with or endorsed by NIST. Provided "as is" without warranty.

**README:**
> This software and its content are provided "as is," without warranty of any kind, express or implied, including accuracy, completeness, or fitness for a particular purpose. Using it does not establish compliance with any law, regulation, or standard. To the fullest extent permitted by law, the authors are not liable for any damages arising from its use.

## 4. Code license

MIT is short and universally compatible but has no patent or trademark terms. Apache-2.0 adds a patent grant and withholds trademark rights, but it's longer and needs a NOTICE file. **Recommendation: MIT.** It suits a small static app with no patents. Switch to Apache-2.0 if outside contributors become common.

**Data file:** Put the following in `source.note` and in a `NOTICE` section of the README:
> Control identifiers and titles: NIST SP 800-53 Rev. 5 / SP 800-82 Rev. 3, U.S. Government works not subject to U.S. copyright. Summaries and OT notes: original paraphrases, licensed under MIT with the code.

## 5. Hosting

- **Vercel Hobby:** "personal or non-commercial use" only ([Vercel Terms](https://vercel.com/legal/terms), Section 4). "Commercial" isn't defined. A tool published by a company could count as commercial. Avoid.
- **GitHub Pages:** Not for running "your online business," or for sites "primarily directed at" commercial transactions or SaaS ([GitHub Additional Product Terms](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features); [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits): 1 GB site, 100 GB/month soft bandwidth). A free open-source project showcase is the intended use.
- **Cloudflare Pages:** The [Self-Serve Subscription Agreement](https://www.cloudflare.com/terms/) (updated 12 September 2025) has no non-commercial limit. It bars collecting card data on free properties and falsely implying Cloudflare sponsorship.

**Recommendation: GitHub Pages.** Keep the site free with no sales and no paywall. Use Cloudflare Pages as the fallback if it ever links to paid services.

## 6. Privacy

No Florida or federal law I found requires a notice when nothing is collected. Florida's Digital Bill of Rights covers controllers with over $1 billion in revenue. **[Attorney]** to confirm. Still publish one, because the host logs visitor IP addresses:

> This tool collects no data. Your entries stay in your browser's local storage until you clear them; the hosting provider may keep standard server logs under its own privacy policy.

## 7. Risk register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| User treats output as a compliance verdict | Medium | High | Banner, no scoring, README disclaimer |
| Implied NIST endorsement | Low | Medium | No logo, no-endorsement line |
| Third-party or 62443 text slips in | Low | High | Paraphrase-only rule, review of the data file before release |
| Wrong or outdated control content | Medium | Medium | Say "selected from SP 800-53 Rev. 5 for OT use", check titles against OSCAL, version the data file |
| Sensitive plant details in exported files | Medium | High | Warning, CSP, clear button, README guidance |
| Host terms breached if the project goes commercial | Low | Medium | Stay free; move to Cloudflare if monetized |
| Liability claim after an incident | Low | High | MIT as-is terms, README limitation; **[Attorney]** on whether to publish under the company or an LLC |

## Recommendation

**GO**, on these conditions:
1. Use the banner, footer, README and privacy text above word for word.
2. Make sure the data file has no verbatim third-party or IEC text.
3. Publish under MIT on GitHub Pages, with no paywall or sales.
4. The maintainer asks an attorney one question: "Does publishing this free tool under my company, rather than personally, adequately limit my liability, and are the disclaimers enforceable in Florida?"
