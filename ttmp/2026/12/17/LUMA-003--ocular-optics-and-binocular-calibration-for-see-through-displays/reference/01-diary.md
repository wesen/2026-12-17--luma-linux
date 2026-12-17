---
Title: Diary
Ticket: LUMA-003
Status: active
Topics:
    - stereoscopy
DocType: reference
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: ""
LastUpdated: 2026-12-17T13:43:06.304250884-05:00
WhatFor: ""
WhenToUse: ""
---

# Investigation diary

## Step 1. Reconstruct the observation and test identifiability

I traced two generations of the cross controls before choosing the model. The old display expressed a projection reference in metres. The current control expresses equal and opposite offsets in local CSS coordinates. The report needed to distinguish those two quantities from the directions and curvature of light at the pupils.

### Prompt Context

**User prompt (verbatim)**

> take all this information you wrote in the last couple of turns and  write a detailed project report for the obsidian vault as a deep dive technical analysis blog post using a textbook writing style (no analogies, see skill).
>  Commit and push the bsidian vault when done (go-go-parc vault).
>
> About the ocualr system, how ar/vr vergence blabla works, etc... with SVG diagrams and research external high quality resources and all that.

**Assistant interpretation** — Write a standalone, evidence-based explanation grounded in the running project.

**Inferred user intent** — Understand the +72 px observation and how to investigate the missing optical calibration.

**Commit (code)** — 18c2758, Extend stereo offsets, preserve alignment at zero depth and add plain text.

### What I did

- Checked the historical deb850d equation, the revised xr.js and the CSS for the target, HUD and game. Reviewed the earlier smoke-test evidence.
- Cross-checked visual physiology, controlled conflict studies, optical registration and clinical guidance. Collected 16 candidate abstracts via Europe PMC and read the SPAAM PDF. Fifteen PubMed studies appear among the 25 linked sources.
- Ran scripts/01-fit.py with Python and NumPy. Compared two sets of marker distances under exact, rounded and biased inputs, then calculated the expected intercept error under independent noise.

### Why

- A single perceived distance cannot identify the pixel scale, angular intercept and observer response. A synthetic system with known parameters permits a direct test of estimator bias.

### What worked

- The center projection gave 2321.1033 px. The +72 example gave 3.55346 degrees of total demand for parallel centers. At fixed observation count, wider marker spacing reduced the modeled intercept error from 1.242 to 0.433 px.
- Repeating the calculation and comparing standard output with sources/fit.txt produced no differences.

### What didn't work

- The NCBI Bookshelf web extraction returned “Checking your browser - reCAPTCHA”. I used the indexed textbook passages, the NEI page and public abstracts. The source ledger distinguishes the material consulted.
- Rounding the near-only measurements yielded an exact line through the wrong intersection. That negative result remains in the report.

### What I learned

- A constant two-pixel bias is invisible in the residuals when the intercept is free. Eye order and separate raw observations matter.

### What was tricky to build

- The sign of the intercept is opposite the default inward angular bias. I fixed the coordinate convention first and checked the zero at a 4 m physical marker with 4 m center rays.

### What warrants a second pair of eyes

- The optical projection assumes central symmetry, a nominal diagonal field and a 63 mm example separation. No fit to the attached hardware is claimed.

### What should be done in the future

- Measure marker registrations across repeated fittings and characterize focus separately. K mode remains a proposal.

### Code review instructions

- Compare xr.js stereoControls and createView with sections 5 and 6. Run `python3 scripts/01-fit.py | diff - sources/fit.txt` from this ticket.

### Technical details

- The trial fits X against inverse distance. It uses a covariance of 0.5 times the inverse normal matrix for independent per-eye errors with unit variance.

## Step 2. Generate, check and publish the complete illustrated article

I wrote a separate project report and generated seven original SVGs. I kept the previous article and project report intact and linked both from the new vault entry. The vault copy adds its project metadata and navigation to the complete ticket body.

### Prompt Context

**User prompt** — See Step 1. Additional request verbatim follows.

> save all scripts in thes cripts/ folder of the ticket btw, if you use some to create the SVG diagrams and stuff

**Assistant interpretation** — Keep the reproducible calculation, drawings, source index, proof and publication code together.

**Inferred user intent** — Regenerate or revise the illustrations and audit the published results later.

**Commit (vault)** — 42f8f57, Explain ocular optics, stereo rendering and Luma calibration with seven diagrams.

### What I did

- Stored all five programs in scripts/. Generated the focus, coupling, printed stereogram, conflict, pixels, registration and regression figures using scripts/02-figures.py.
- Generated sources/evidence.md with scripts/03-sources.py. Its optional fetch path preserves the collection procedure for use on a new checkout. Full retrieved sources stay in ignored sources/raw/.
- Rendered every SVG with rsvg-convert, inspected the montage and repeated the render using scripts/04-proof.sh. Parsed SVG XML and YAML and checked relative references with scripts/05-vault.py.
- Installed eight files in go-go-parc under Projects/2026/12/17. Inspected staged paths and whitespace, committed, pushed and checked refs/heads/main with git ls-remote.

### Why

- Generating SVG primitives directly keeps all plotted coordinates editable. A single report body prevents the vault and ticket explanations from diverging at publication.

### What worked

- A minimal SVG rendered with rsvg-convert 2.58.0. The YAML and XML probes returned the expected mapping and tag. Rebuilding the seven SVGs preserved every SHA-256 checksum.
- The publication check verified the eight files byte for byte and resolved both previous notes. The local commit, tracking branch and remote main all resolved to 42f8f5785226492a7c8dc5e51454fdcff40fc97b.

### What didn't work

- The CairoSVG import probe raised ModuleNotFoundError. The installed librsvg renderer handled the figures without additional packages.

### What I learned

- Keeping the full-width captions in Markdown leaves the diagrams readable at a narrower note width.

### What was tricky to build

- The right viewport has two origins. Figure 5 explicitly labels 888 locally and 2808 on the canvas. Figure 6 uses offsets from center instead of viewport coordinates.

### What warrants a second pair of eyes

- Rendering was checked using librsvg and file verification. The native Obsidian reader was not used. Unrelated untracked vault files under Research/2026/11/26 were left untouched.

### What should be done in the future

- If a measured dataset becomes available, preserve the synthetic experiment as a regression fixture and label the measured observations separately.

### Code review instructions

- From the ticket run `python3 scripts/02-figures.py`, `python3 scripts/03-sources.py`, `sh scripts/04-proof.sh` and `python3 scripts/05-vault.py /home/manuel/code/wesen/go-go-golems/go-go-parc`. The last command verifies existing files without changing them.

### Technical details

- scripts/05-vault.py uses PyYAML, ElementTree and exclusive creation when passed --write. Its publication path refuses to replace a different note. It never commits or pushes.

### Final validation

The initial docmgr doctor run reported “multiple_index — Multiple index.md files found (2), should be only one”. I renamed the evidence list to sources/evidence.md, updated its generator and both report references, then ran the validator again. All checks passed. The follow-up vault commit ca9354c changed one line. The eight-file comparison passed again and git ls-remote confirmed ca9354c35df009e81e42c7df0ca456a57546a441 on main.
