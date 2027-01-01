import { mkdir, writeFile, readFile, cp, rm, access } from 'node:fs/promises';
import { appStoreUrl, content, origin, updated, github } from '../src/content.mjs';
import { languages } from '../src/languages.mjs';
import { arrow, escape, icon, renderFaq } from '../src/markup.mjs';
import { renderHome } from '../src/home.mjs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const release = JSON.parse(await readFile(new URL('../src/release.json', import.meta.url), 'utf8'));
const androidRelease = release.android;

async function stageAndroidApk(android, outDir) {
  const localPath = new URL(`../downloads/${android.fileName}`, import.meta.url);
  let bytes;
  try {
    await access(localPath);
    bytes = await readFile(localPath);
  } catch {
    const res = await fetch(android.artifactURL, { redirect: 'follow' });
    if (!res.ok) throw new Error(`Failed to fetch Android APK (${res.status}): ${android.artifactURL}`);
    bytes = Buffer.from(await res.arrayBuffer());
  }
  const MAX_PAGES_BYTES = 25 * 1024 * 1024;
  if (bytes.length > MAX_PAGES_BYTES) throw new Error(`Android APK exceeds 25 MiB Cloudflare Pages limit: ${bytes.length}`);
  if (bytes.length !== android.bytes) throw new Error(`Android APK byte length mismatch: got ${bytes.length}, expected ${android.bytes}`);
  const actualSha = createHash('sha256').update(bytes).digest('hex');
  if (actualSha !== android.sha256) throw new Error(`Android APK SHA-256 mismatch: got ${actualSha}, expected ${android.sha256}`);
  const dlDir = new URL('downloads/', outDir);
  await mkdir(dlDir, { recursive: true });
  await writeFile(new URL(android.fileName, dlDir), bytes);
}

const out = new URL('../dist/', import.meta.url);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(new URL('../public/', import.meta.url), out, { recursive: true });
await stageAndroidApk(androidRelease, out);
const tokens = JSON.parse(await readFile(new URL('../design-system/tokens.json', import.meta.url), 'utf8'));
const rules = [];
const darkRules = [];
for (const family of ['color', 'spacing', 'radius', 'shadow', 'motion']) {
  for (const token of tokens[family].tokens) {
    const lightVal = typeof token.value === 'string' ? token.value : token.value.light;
    rules.push(`--${token.name}:${lightVal.replace(/\{([\w-]+)\}/g, 'var(--$1)')}`);
    if (typeof token.value === 'object' && token.value.dark) {
      darkRules.push(`--${token.name}:${token.value.dark.replace(/\{([\w-]+)\}/g, 'var(--$1)')}`);
    }
  }
}
for (const [name, value] of Object.entries(tokens.type.families)) rules.push(`--font-${name}:${value}`);
for (const group of tokens.type.groups) for (const style of group.styles) {
  for (const [key, suffix] of [['fontSize','size'], ['lineHeight','leading'], ['fontWeight','weight'], ['letterSpacing','tracking']]) {
    if (style[key] !== undefined) rules.push(`--${suffix}-${style.name}:${style[key]}`);
  }
}
const darkBlock = darkRules.length ? `@media (prefers-color-scheme:dark){:root{color-scheme:dark;${darkRules.join(';')}}}\n` : '';
const tokenCSS = `/* Generated from design-system/tokens.json. */\n:root{color-scheme:light dark;${rules.join(';')}}\n${darkBlock}`;
const styleCSS = await readFile(new URL('../public/assets/style.css', import.meta.url), 'utf8');
const fingerprint = text => createHash('sha256').update(text).digest('hex').slice(0,12);
const tokenPath = `/assets/tokens.${fingerprint(tokenCSS)}.css`;
const stylePath = `/assets/style.${fingerprint(styleCSS)}.css`;
const interaction = await readFile(new URL('../public/assets/interact.js', import.meta.url));
const interactionPath = `/assets/interact.${fingerprint(interaction)}.js`;
await writeFile(new URL('.' + interactionPath, out), interaction);
await rm(new URL('assets/interact.js', out));
await writeFile(new URL('assets/tokens.css', out), tokenCSS);
await writeFile(new URL('.' + tokenPath, out), tokenCSS);
await writeFile(new URL('.' + stylePath, out), styleCSS);
const pathFor = (locale, page) => `${content[locale].prefix}${page ? `${page}/` : ''}`;
const urls = [];


function layout(locale, page, body, title, description, noindex = false) {
  const c = content[locale];
  const canonical = `${origin}${pathFor(locale, page)}`;
  const alternate = Object.keys(content).map(l => `<link rel="alternate" hreflang="${content[l].lang}" href="${origin}${pathFor(l, page)}">`).join('');
  const languageMenu = `<details class="language-menu"><summary>${icon('globe')}<span>${c.menu}</span></summary><ul>${languages.map(l => `<li><a href="${pathFor(l.key, page)}" lang="${l.lang}" hreflang="${l.lang}"${l.key === locale ? ' aria-current="true"' : ''}>${l.name}</a></li>`).join('')}</ul></details>`;
  const links = [['#how-it-works', c.nav[0]], ['#devices', c.nav[1]], ['support/', c.nav[2]], ['privacy/', c.nav[3]]];
  const nav = links.map(([destination, label]) => `<a href="${c.prefix}${destination}"${page && destination === `${page}/` ? ' aria-current="page"' : ''}>${escape(label)}</a>`).join('');
  const top = `<a class="back-top" data-back-top href="#top" aria-label="${escape(c.backToTop)}"><svg class="progress-ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" pathLength="1"/><circle cx="24" cy="24" r="21" pathLength="1" data-progress/></svg>${icon('up')}</a>`;

  const schema = { '@context': 'https://schema.org', '@type': page ? 'WebPage' : 'WebSite', name: title, description, url: canonical, inLanguage: c.lang };
  schema['@id'] = `${canonical}#${page || 'website'}`;
  if (!page && !noindex) schema.mainEntity = {
    '@type': 'SoftwareApplication', '@id': `${origin}/#app`, name: c.appName,
    url: `${origin}${c.prefix}`, downloadUrl: [appStoreUrl, `${origin}${androidRelease.publicPath}`], description: c.intro,
    applicationCategory: 'ProductivityApplication', operatingSystem: ['iOS 26+', 'iPadOS 26+', 'watchOS 26+', 'macOS 26+', androidRelease.minOsLabel],
    inLanguage: languages.map(language => language.lang), isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    creativeWorkStatus: 'Published', image: `${origin}/assets/app-icon.png`,
    featureList: [...c.steps, ...c.facts].map(([heading]) => heading)
  };
  const canvasToken = tokens.color.tokens.find(t => t.name === 'canvas').value;
  const themeLight = typeof canvasToken === 'string' ? canvasToken : canvasToken.light;
  const themeDark = typeof canvasToken === 'string' ? canvasToken : (canvasToken.dark || canvasToken.light);
  return `<!doctype html>
<html lang="${c.lang}" dir="${c.dir || 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)}</title><meta name="description" content="${escape(description)}"><meta name="theme-color" media="(prefers-color-scheme: light)" content="${themeLight}"><meta name="theme-color" media="(prefers-color-scheme: dark)" content="${themeDark}"><meta name="google-site-verification" content="pv4XuOXnl0JMd90xPgUzJcC5JU2HUZamajjTr78mhSY"><meta name="msvalidate.01" content="EB3CD126168CE9A9F8662F6EE364500E">${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">${alternate}<link rel="alternate" hreflang="x-default" href="${origin}${pathFor('en', page)}">`}<meta property="og:type" content="website"><meta property="og:site_name" content="Saidfolio"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${origin}/assets/app-icon.png"><meta property="og:image:width" content="1024"><meta property="og:image:height" content="1024"><meta name="twitter:card" content="summary"><link rel="icon" type="image/png" sizes="64x64" href="/assets/favicon.png"><link rel="apple-touch-icon" href="/assets/touch-icon.png"><link rel="stylesheet" href="${tokenPath}"><link rel="stylesheet" href="${stylePath}"><script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script><script src="${interactionPath}" defer></script></head>
<body id="top"><svg class="sf-glass-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs><filter id="sf-glass-lens" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.014 0.022" numOctaves="2" seed="7" result="noise"/><feGaussianBlur in="noise" stdDeviation="1.8" result="lens"/><feDisplacementMap in="SourceGraphic" in2="lens" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter></defs></svg><a class="skip" href="#main">${c.skip}</a><header class="site-header"><div class="wrap header"><a class="brand" href="${c.prefix}"><img src="/assets/favicon.png" alt="" width="32" height="32">Saidfolio</a><nav aria-label="${c.navigation}">${nav}</nav>${languageMenu}</div></header>${body}<footer class="site-footer"><div class="wrap footer"><div><a class="brand footer-brand" href="${c.prefix}"><img src="/assets/favicon.png" alt="" width="32" height="32">Saidfolio</a><p class="footer-formats" dir="ltr">iPhone · iPad · Mac · Apple Watch · Android</p><p class="footer-formats" dir="ltr">TXT · Markdown · SRT · PDF</p></div><nav aria-label="${c.navigation}">${nav}<a href="${appStoreUrl}" rel="noopener">App Store</a><a href="${androidRelease.publicPath}" download="${androidRelease.fileName}">Android APK</a><a href="${github}">GitHub</a></nav><p class="copyright">${c.footer}</p></div></footer>${top}</body></html>`;
}

for (const [locale, c] of Object.entries(content)) {
  const hero = renderHome(c, locale);
  const support = `<main id="main" class="document support-page wrap"><div class="page-heading"><h1>${c.supportTitle}</h1><p class="lead">${c.supportLead}</p></div><div class="support-layout"><aside class="contact"><div class="contact-icon">${icon('wave')}</div><h2>${c.closing.contact}</h2><a class="button" href="mailto:cameoshell09@gmail.com">${c.contact}${arrow}</a><a class="email" href="mailto:cameoshell09@gmail.com">cameoshell09@gmail.com</a><p>${c.contactWarning}</p></aside><div class="faq" aria-label="${escape(c.questionsHeading)}">${renderFaq(c.faqs)}</div></div><p class="document-end"><a href="${c.prefix}privacy/">${c.nav[3]}${arrow}</a></p></main>`;
  const privacy = `<main id="main" class="document privacy-page wrap"><div class="page-heading"><h1>${c.policyTitle}</h1><p class="lead">${c.policyLead}</p><p class="updated">${c.effective}</p></div><div class="policy-layout"><details class="policy-index" open><summary>${c.nav[3]}${icon('plus', 'plus')}</summary><nav aria-label="${c.nav[3]}">${c.policy.map(([title], i) => `<a href="#${c.policyIDs[i]}"><span dir="ltr">${String(i + 1).padStart(2,'0')}</span>${title}</a>`).join('')}</nav></details><div class="policy-prose">${c.policy.map(([title, text], i) => `<section id="${c.policyIDs[i]}"><h2>${title}</h2><p>${text}</p></section>`).join('')}<p class="document-end"><a href="mailto:cameoshell09@gmail.com">cameoshell09@gmail.com</a> · <a href="${c.prefix}support/">${c.nav[2]}</a></p><p class="external-policies">${c.externalPolicies} <a href="https://www.apple.com/legal/privacy/">Apple</a> · <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare</a> · <a href="https://policies.google.com/privacy">Google</a> · <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub</a></p></div></div></main>`;
  for (const [page, body, title, description] of [
    ['', hero, c.title, c.description],
    ['support', support, `${c.nav[2]} — Saidfolio`, c.supportDescription],
    ['privacy', privacy, `${c.nav[3]} — Saidfolio`, c.policyDescription]
  ]) {
    const route = pathFor(locale, page);
    const dir = new URL(`.${route}`, out);
    await mkdir(dir, { recursive: true });
    await writeFile(new URL('index.html', dir), layout(locale, page, body, title, description));
    urls.push({ route, lastmod: updated });
  }
}

await writeFile(new URL('404.html', out), layout('en', '', '<main id="main" class="document wrap"><div class="page-heading"><h1>This page isn’t here.</h1><p><a class="button" href="/">Back to Saidfolio</a></p></div></main>', 'Page not found — Saidfolio', 'Return to Saidfolio.', true));
await writeFile(new URL('sitemap.xml', out), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(({ route, lastmod }) => `<url><loc>${origin}${route}</loc><lastmod>${lastmod}</lastmod></url>`).join('')}</urlset>\n`);
await writeFile(new URL('robots.txt', out), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
let commit = process.env.CF_PAGES_COMMIT_SHA;
if (!commit) { try { commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: new URL('../', import.meta.url), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { commit = null; } }
await writeFile(new URL('deployment.json', out), JSON.stringify({
  commit: /^[a-f0-9]{40}$/.test(commit || '') ? commit : null,
  contentUpdated: updated, appName: content.en.appName, appAvailability: 'live', appStoreId: '6840204638',
  metadataSHA256: createHash('sha256').update(await readFile(new URL('../src/app-metadata.json', import.meta.url))).digest('hex'),
  androidRelease: { version: androidRelease.version, versionCode: androidRelease.versionCode, sha256: androidRelease.sha256, bytes: androidRelease.bytes, publicPath: androidRelease.publicPath },
  canonicalPages: urls.length
}, null, 2) + '\n');
console.log(`Built ${urls.length} canonical pages, design tokens, a real 404, sitemap, and robots.txt.`);
