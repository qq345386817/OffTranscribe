# Saidfolio website

Independent product, support and privacy site for **Saidfolio: Voice Memo & Notes**. The production domain is `https://offtranscribe.luopeike.com/`. The native app source lives in the parent OfflineTranscribe repository. This repository builds and deploys independently.

## Product and site structure

The pre-release site supports eleven languages and preserves 33 canonical home, support and privacy routes. The homepage shows a recording-to-quote demonstration, a visual workflow, App captures from iPhone, iPad and Mac, and answers about editing, device resources and optional personal iCloud copies. The first release is free. Keep the pre-release status until public App Store availability is confirmed.

The metadata snapshot contains locally maintained iOS and macOS Fastlane copy. `src/content.mjs` uses it for feature sections, the default search description and selected support answers. Site-specific text and policy sections live in `src/locales/`. The Japanese home search description retains its dedicated text. Use the sync command below only when updating the snapshot from a checkout that contains the native app.

`design-system/tokens.json` supplies the website palette, typography, spacing, radii, shadows and motion. `scripts/check-design.mjs` checks the color pairs and CSS token references. `public/assets/interact.js` is a same-origin UI enhancement with a fingerprinted URL. It has no dependencies or network and storage APIs. With scripting disabled, all device images and quote examples remain readable, along with the native FAQ and language menu.

The eight WebP assets are reduced copies of the App’s English and Simplified Chinese UI captures using demo data. iPhone and iPad captures come from simulators, with iPad shown in landscape. The Mac capture comes from the native App. Other locales show the English captures with localized descriptions. Keep the dimensions of each slot when adding locale suffixes. The raw captures, QA screenshots, build output and local browser profiles stay outside the tracked site.

The site keeps its canonical paths, reciprocal language alternates, ownership tags, versioned CSS and JS, twelve policy fragments and a noindex 404. `deployment.json` identifies the build by Git commit and snapshot hash. Live publication is recorded in `DEPLOYMENT.md`.

## Build and preview

Requires Node 20+, no third-party packages or install step.

```sh
npm run build
npm run check
npm run preview
# Optional when checked out beside the native app:
node scripts/check.mjs ../ios/OfflineTranscribeValidation/Resources/Localizable.xcstrings
node scripts/sync-app-metadata.mjs .. --check
```

Content: `src/content.mjs` and `src/locales/`; locale registry: `src/languages.mjs`; page renderer: `scripts/build.mjs` and `src/home.mjs`; styles and original app icon: `public/assets/`. Output `dist/` is ignored. No models, dependencies, audio, credentials, or generated mockups are committed.

## Cloudflare Pages

- Git repository: `qq345386817/OffTranscribe`, production branch `main`.
- Framework: None; build command `npm run build`; output directory `dist`; repository root unchanged.
- Custom domain: `offtranscribe.luopeike.com`.
- No Pages Functions, analytics beacon, forms, cookies, external fonts, or browser storage.
- `_headers` supplies security headers. An account-level Cloudflare Bulk Redirect canonicalizes `offtranscribe.pages.dev` to the custom domain, preserving paths and queries; see `DEPLOYMENT.md`.
- `404.html` is a real not-found page. Sitemap contains 33 canonical pages with reciprocal language alternates in HTML.

For Google Search Console use the URL-prefix property `https://offtranscribe.luopeike.com/`, verify ownership, and submit `sitemap.xml`. Submission is not a promise of indexing. Store the public verification file/tag in `public/` when needed; never commit account credentials.

For Bing Webmaster Tools use the same canonical property and `https://offtranscribe.luopeike.com/sitemap.xml`. The renderer includes the public `msvalidate.01` ownership tag in the HTML head; retain it after verification. This does not require linking the Google account or granting access to other Search Console properties. Bing submission and indexing results are recorded separately in DEPLOYMENT.md.

## Publication checks

Run build/check before each push; inspect desktop and mobile in the browser. Verify live HTTPS pages, headers, 404 status, `robots.txt`, sitemap, and the deployed Git commit. Inspect changes in this Git root separately from the native app root.
