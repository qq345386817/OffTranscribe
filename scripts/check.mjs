import { access, readFile, readdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { appMetadata, appStoreUrl, content, origin } from '../src/content.mjs';
import { languages } from '../src/languages.mjs';

const root = new URL('../dist/', import.meta.url);
const release = JSON.parse(await readFile(new URL('../src/release.json', import.meta.url), 'utf8'));
const androidRelease = release.android;
const read = path => readFile(new URL(path, root), 'utf8');
const checkedAssets = new Set();
const pages = ['', 'support/', 'privacy/'];
const storage = /\b(?:localStorage|sessionStorage|indexedDB|cookieStore|document\s*\.\s*cookie)\b/;
const network = /\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|RTCPeerConnection)\b|https?:\/\//;
const injected = /\b(?:new\s+Function|innerHTML|outerHTML|insertAdjacentHTML|document\s*\.\s*write)\b|\beval\s*\(/;
const policyIDs = ['policy-icloud','policy-notes',...Array.from({length:10},(_,i) => `policy-${i+1}`)];
const bands = ['hero','demo','use-cases','thesis','workflow','devices','features','privacy','closing'];

const interaction = await readFile(new URL('../public/assets/interact.js', import.meta.url));
const hash = buffer => createHash('sha256').update(buffer).digest('hex').slice(0,12);
const interactionPath = `/assets/interact.${hash(interaction)}.js`;
assert.ok(interaction.length <= 8000 && gzipSync(interaction).length <= 3000, 'Interaction exceeds size budget');
assert.doesNotMatch(interaction.toString(), storage);
assert.doesNotMatch(interaction.toString(), network);
assert.doesNotMatch(interaction.toString(), injected);
await assert.rejects(access(new URL('assets/interact.js', root)), 'Only versioned interaction script should be published');
const expectedScript = `<script src="${interactionPath}" defer></script>`;
assert.deepEqual(await readFile(new URL(`.${interactionPath}`, root)), interaction);
const headers = await read('_headers');
assert.ok(headers.includes("script-src 'self';") && headers.includes("form-action 'none'") && headers.includes("frame-ancestors 'none'"));

const sitemap = await read('sitemap.xml');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
const expected = languages.flatMap(language => pages.map(page => `${origin}${language.prefix}${page}`));
assert.deepEqual([...urls].sort(), expected.sort(), 'Canonical sitemap changed');
assert.equal(languages.length, 11);
if (process.argv[2]) {
  const catalog = JSON.parse(await readFile(process.argv[2], 'utf8'));
  const entry = Object.values(catalog.strings).find(value => value.localizations);
  assert.deepEqual(languages.map(language => language.app).sort(), Object.keys(entry.localizations).sort(), 'Website and app locale sets differ');
}

const sharedWords = new Set(['fr:demo.photos','fr:miniatures.note','de:useCases.items.0']);
function verifyCopy(locale, value, english, path) {
  if (typeof english === 'string') {
    assert.ok(typeof value === 'string' && value.trim(), `${locale}: ${path}`);
    if (locale !== 'en' && !path.endsWith('.speaker') && !sharedWords.has(`${locale}:${path}`)) assert.notEqual(value, english, `${locale}: untranslated ${path}`);
    return;
  }
  assert.ok(value && typeof value === 'object', `${locale}: ${path}`);
  assert.deepEqual(Object.keys(value).sort(), Object.keys(english).sort(), `${locale}: ${path} shape`);
  for (const [key, text] of Object.entries(english)) verifyCopy(locale, value[key], text, `${path}.${key}`);
}

for (const { key } of languages) {
  const c = content[key];
  for (const [platform, expectedParagraphs] of [['ios', 13], ['macos', 12]]) {
    const description = appMetadata.locales[key][platform].description;
    assert.equal(description.split(/\n\s*\n/).length, expectedParagraphs, `${key}: ${platform} metadata paragraphs`);
    assert.match(description, /Whisper/, `${key}: ${platform} optional Whisper description`);
  }
  for (const field of ['title','description','headline','intro','cta','downloadCta','androidDownloadCta','androidMetaLabel','androidMetaNote','availability','privacyHeading','privacyIntro','supportTitle','supportDescription','supportLead','contact','contactWarning','policyTitle','policyDescription','policyLead','effective','externalPolicies']) {
    assert.ok(typeof c[field] === 'string' && c[field].trim(), `${key}: ${field}`);
  }
  for (const [field, count] of [['nav',4],['steps',3],['facts',4],['faqs',12],['policy',12]]) {
    assert.equal(c[field].length, count, `${key}: ${field} count`);
    assert.ok(c[field].flat().every(text => typeof text === 'string' && text.trim()), `${key}: empty ${field}`);
  }
  for (const field of ['demo','useCases','thesis','workflowLead','devices','deepDives','miniatures','closing','freePrivacy','backToTop']) {
    verifyCopy(key, c[field], content.en[field], field);
  }
  if (key !== 'en') {
    assert.notEqual(c.policyLead, content.en.policyLead, `${key}: untranslated policy`);
    assert.notEqual(c.nav[1], content.en.nav[1], `${key}: untranslated device navigation`);
  }
  assert.equal(c.demo.examples.length, 3);
  assert.equal(c.useCases.items.length, 6);
  assert.equal(Object.keys(c.devices.platforms).length, 5);
  assert.equal(c.deepDives.length, 4);
  for (const example of c.demo.examples) {
    assert.notEqual(example.original, example.corrected);
    assert.ok(example.original.includes(example.phrase) && example.corrected.includes(example.phrase));
  }
}

function verifyScripts(html, route) {
  const schema = html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/);
  assert.ok(schema, `${route}: missing schema`);
  assert.deepEqual(html.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi), [schema[0], expectedScript], `${route}: script whitelist`);
  assert.equal((html.match(/<script\b/gi) || []).length, 2);
  assert.doesNotMatch(html, /\s(on[a-z]+)\s*=|<form\b|<iframe\b/i, `${route}: executable inline markup or form`);
  return JSON.parse(schema[1]);
}

for (const language of languages) {
  for (const page of pages) {
    const route = language.prefix + page;
    const url = origin + route;
    const html = await read(`.${route}index.html`);
    assert.equal((html.match(/<h1[ >]/g) || []).length, 1, `${route}: one H1`);
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`));
    assert.ok(!html.includes('noindex'));
    assert.ok(/<meta name="description" content="[^"]{30,}"/.test(html));
    assert.ok(html.includes(`lang="${language.lang}" dir="${language.dir || 'ltr'}"`));
    assert.ok(html.includes('name="google-site-verification" content="pv4XuOXnl0JMd90xPgUzJcC5JU2HUZamajjTr78mhSY"'));
    assert.ok(html.includes('name="msvalidate.01" content="EB3CD126168CE9A9F8662F6EE364500E"'));
    const alternates = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map(match => match.slice(1));
    assert.deepEqual(alternates, [...languages.map(lang => [lang.lang, origin + lang.prefix + page]), ['x-default', origin + '/' + page]]);
    for (const kind of ['tokens','style']) {
      const path = html.match(new RegExp(`href="(/assets/${kind}\\.([a-f0-9]{12})\\.css)"`));
      assert.ok(path, `${route}: ${kind} CSS`);
      if (!checkedAssets.has(path[1])) {
        assert.equal(hash(await readFile(new URL(`.${path[1]}`, root))), path[2]);
        checkedAssets.add(path[1]);
      }
    }
    const schema = verifyScripts(html, route);
    assert.equal(schema.url, url);
    if (!page) {
      const app = schema.mainEntity;
      assert.equal(app['@type'], 'SoftwareApplication');
      assert.equal(app.name, content[language.key].appName);
      assert.equal(app['@id'], `${origin}/#app`);
      assert.equal(app.creativeWorkStatus, 'Published');
      assert.deepEqual(app.downloadUrl, [appStoreUrl, `${origin}${androidRelease.publicPath}`]);
      assert.equal(app.offers?.price, '0');
      assert.ok(app.operatingSystem.includes('watchOS 26+') && app.operatingSystem.includes(androidRelease.minOsLabel));
      assert.ok(html.includes(`href="${appStoreUrl}"`), `${route}: missing App Store CTA link`);
      assert.ok(html.includes(`href="${androidRelease.publicPath}"`), `${route}: missing Android APK link`);
      assert.ok(!('aggregateRating' in app));
      for (const feature of app.featureList) assert.ok(html.includes(feature.replaceAll('&','&amp;')), `${route}: structured feature must be visible`);
      assert.deepEqual([...html.matchAll(/data-band="([^"]+)"/g)].map(match => match[1]), bands);
      assert.equal((html.match(/data-example>/g) || []).length, 3);
      assert.equal((html.match(/data-device="/g) || []).length, 5);
      assert.equal((html.match(/class="wrap feature-row"/g) || []).length, 4);
      assert.equal((html.match(/<div class="faq">[\s\S]*?<\/div>/)?.[0].match(/<details>/g) || []).length, 4);
      for (const tag of html.matchAll(/<img\b[^>]+src="\/assets\/screens\/[^>]+>/g)) {
        assert.match(tag[0], /width="\d+" height="\d+" loading="lazy" decoding="async"/);
      }
    } else {
      const expectedTitle = `${content[language.key].nav[page === 'support/' ? 2 : 3]} — Saidfolio`;
      assert.equal(schema.name, expectedTitle, `${route}: page title mismatch`);
      assert.ok(html.includes(`<title>${expectedTitle.replaceAll('&','&amp;')}</title>`), `${route}: <title> mismatch`);
      assert.ok(html.includes('mailto:cameoshell09@gmail.com'));
    }
    if (page === 'privacy/') {
      assert.equal((html.match(/<section id="policy-/g) || []).length, 12);
      for (const id of policyIDs) {
        assert.ok(html.includes(`id="${id}"`) && html.includes(`href="#${id}"`));
      }
    }
    for (const match of html.matchAll(/(?:href|src)="(\/[^"#]*)(?:#[^"]*)?"/g)) {
      const path = match[1];
      if (checkedAssets.has(path)) continue;
      const file = await stat(new URL(`.${path}${path.endsWith('/') ? 'index.html' : ''}`, root));
      if (path.startsWith('/assets/screens/')) assert.ok(file.size <= 180000, `${path}: exceeds 180 KB`);
      checkedAssets.add(path);
    }
    for (const match of html.matchAll(/href="#([^"]+)"/g)) {
      assert.ok(html.includes(`id="${match[1]}"`), `${route}: missing anchor`);
    }
  }
}

const sizes = { 'iphone-record': 65000, 'iphone-search': 65000, 'ipad-workspace': 110000, 'mac-workspace': 120000, 'watch-home': 45000, 'watch-recording': 45000, 'android-record': 65000, 'android-search': 65000 };
const screenDir = new URL('assets/screens/', root);
const captures = await readdir(screenDir);
let total = 0;
for (const [slot, limit] of Object.entries(sizes)) {
  for (const locale of ['en','zh']) {
    const path = `${slot}-${locale}.webp`;
    assert.ok(captures.includes(path), `Missing capture ${path}`);
    const { size } = await stat(new URL(path, screenDir));
    assert.ok(size <= limit, `${path}: exceeds ${limit} bytes`);
    total += size;
  }
}
assert.ok(total <= 1050000, 'Sixteen required capture files exceed 1050 KB');
const apkBuf = await readFile(new URL(`.${androidRelease.publicPath}`, root));
assert.equal(apkBuf.length, androidRelease.bytes, 'Staged Android APK byte size mismatch');
assert.equal(createHash('sha256').update(apkBuf).digest('hex'), androidRelease.sha256, 'Staged Android APK SHA-256 mismatch');
assert.ok(headers.includes('/downloads/*.apk') && headers.includes('application/vnd.android.package-archive'));
const missing = await read('404.html');
verifyScripts(missing, '/404.html');
assert.ok(missing.includes('content="noindex"') && !missing.includes('rel="canonical"'));
assert.match(await read('robots.txt'), new RegExp('Sitemap: ' + origin + '/sitemap\\.xml'));
const deployment = JSON.parse(await read('deployment.json'));
assert.equal(deployment.appName, content.en.appName);
assert.equal(deployment.canonicalPages, 33);
assert.equal(deployment.androidRelease?.sha256, androidRelease.sha256);
console.log(`PASS: ${languages.length} locales / ${urls.length} pages, nine home sections, 5 devices, live App Store + Android APK (${apkBuf.length} B), metadata and SEO parity, vetted ${interaction.length} B script / ${gzipSync(interaction).length} B gzip, ${total} B across sixteen required captures.`);
