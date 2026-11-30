# Saidfolio

Voice-first notes for iPhone, iPad and Mac. The website uses the app’s forest green accent, original icon and approved screenshots.

## Content fundamentals

Lead with recording, then show how to find a quote, revisit the original audio and edit a separate copy. Apple speech recognition runs on-device. Language resources may require a download. Manual notes are available on every supported device. Optional generation requires a compatible, ready Apple model and language. Personal iCloud copies are optional. Label the quote demo as illustrative. Keep the first-release status visible until launch is confirmed.

## Visual foundations

`canvas`, `surface-subtle`, `mint` and `paper` set the cadence of the light sections. `ink` and `muted` carry text. `brand` identifies actions, `record` identifies capture and `signal` indicates release status alongside a written label. `deep` and `deep-card` anchor the privacy section, paired with `paper`, `on-deep` and `brand-bright`. `line` and `line-strong` are decorative. Controls also use a distinct readable outline, fill or text treatment. Atmospheric gradients use token colors mixed with transparency. The privacy section mixes `brand-bright` with 12% `paper` to meet the 8.5:1 highlight target on `deep`.

Use the system sans stack for interface and editorial text, with distinct `display`, `thesis`, `section` and document scales. Keep prose around 65 characters wide. CJK gains line height, long Germanic and Romance words can wrap, and Arabic and Indic scripts use natural tracking. Set time codes, formats and OS versions in isolated LTR with the system mono stack.

Controls use at least 44px targets and a visible focus ring. Use `radius-pill` for navigation and segments, `radius-control` for buttons, `radius-sheet` for paper, `radius-stage` for stages and `radius-device` for the phone housing. Light shadows delineate floating navigation and paper. Hardware gets deeper, layered shadows. Use `ease-out` with the control and scene durations. Preserve native details, zoom, keyboard navigation and a static reduced-motion layout.

## Iconography and real assets

Use the original PNG app icon. Show native App captures in CSS frames at their actual aspect ratios. Use thin inline SVG for functional icons and workflow miniatures. Mirror directional arrows with reading direction. Demo photography indicators and transcript examples are illustrative. No stock portraits or fabricated product screenshots.

## Inventory and consumption

The website build reads `tokens.json` to emit fingerprinted CSS variables. It defines 16 semantic colors, eight text styles, an eight-step spacing scale, five radii, three shadows and motion primitives. The cover is a portable preview of those foundations. The site uses native HTML with one local interaction script. Local design and browser checks are scoped to the website implementation.
