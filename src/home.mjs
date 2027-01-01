import { readdir, readFile } from 'node:fs/promises';
import { appStoreUrl } from './content.mjs';
import { arrow, escape as e, icon, renderFaq } from './markup.mjs';

const { android: androidRelease } = JSON.parse(await readFile(new URL('./release.json', import.meta.url), 'utf8'));
const screenFiles = new Set(await readdir(new URL('../public/assets/screens/', import.meta.url)));
const devices = [['iphone', 'iPhone', 'phone'], ['ipad', 'iPad', 'tablet'], ['mac', 'Mac', 'desktop'], ['watch', 'Apple Watch', 'watch'], ['android', 'Android', 'android']];
const screenSizes = { 'iphone-record': [780, 1695], 'iphone-search': [780, 1695], 'ipad-workspace': [1120, 840], 'mac-workspace': [1280, 800], 'watch-home': [416, 496], 'watch-recording': [416, 496], 'android-record': [780, 1695], 'android-search': [780, 1695] };
const timestamps = ['01:14', '02:36', '04:08'];
const bars = [12, 18, 25, 15, 28, 46, 32, 55, 37, 22, 34, 50, 71, 88, 63, 41, 52, 26, 34, 58, 40, 21, 34, 43, 29, 19, 13, 8];
const mono = (text, cls = '') => `<bdi class="mono ${cls}" dir="ltr">${e(text)}</bdi>`;
const digits = [...'0123456789'].map(d => `<span>${d}</span>`).join('');
const clock = (text, cls = '') => `<bdi class="mono nf-wrap ${cls}" dir="ltr" aria-label="${e(text)}">${[...text].map(ch => ch >= '0' && ch <= '9' ? `<span class="nf-col" aria-hidden="true"><span class="nf-reel" style="--d:${ch}">${digits}</span></span>` : `<span aria-hidden="true">${e(ch)}</span>`).join('')}</bdi>`;
const dot = '<span class="status-dot" aria-hidden="true"></span>';
const platformSpecs = `<div class="platform-specs">${['iOS / iPadOS 26+', 'macOS 26+', 'watchOS 26+', androidRelease.minOsLabel, 'TXT · Markdown · SRT · PDF'].map(text => mono(text)).join('')}</div>`;
const apkMeta = c => `<details class="apk-meta"><summary>${icon('android')}<span>${e(c.androidMetaLabel)}</span>${mono(`v${androidRelease.version} · ${androidRelease.sizeLabel}`)}</summary><div class="apk-meta-body"><p>${e(c.androidMetaNote)}</p><p class="apk-meta-specs">${mono(`${androidRelease.minOsLabel} · ${androidRelease.abis.join(' / ')}`)} · <a href="${androidRelease.downloadURL}" download="${androidRelease.fileName}" rel="noopener">${mono(androidRelease.fileName)}</a></p><p class="apk-sha"><span dir="ltr">SHA-256</span> <code class="mono" dir="ltr">${e(androidRelease.sha256)}</code></p></div></details>`;
const thumbnails = `<div class="photo-thumbs" aria-hidden="true"><span>${icon('image')}</span><span>${icon('image')}</span></div>`;
const waveform = (type = '') => `<div class="waveform ${type}" dir="ltr" aria-hidden="true">${bars.map((height, i) => `<i style="--bar:${height}%;--delay:${(i % 8) * -90}ms"></i>`).join('')}</div>`;

const workflowArt = [
  `<rect x="47" y="39" width="202" height="68" rx="12" fill="var(--paper)"/><path class="art-line" d="M63 74v8m8-13v18m8-22v26m8-19v12m8-19v26m8-22v18m8-13v8m78-8v8m8-13v18m8-22v26m8-19v12m8-19v26m8-22v18m8-13v8"/><circle class="art-record" cx="148" cy="77" r="22"/><path stroke="var(--paper)" stroke-width="2" fill="none" d="M145 78v-7a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0Zm-4 0a7 7 0 0 0 14 0m-7 7v5m-5 0h10"/><rect class="art-card" x="180" y="119" width="42" height="26" rx="6"/><rect class="art-card" x="228" y="119" width="42" height="26" rx="6"/>`,
  `<rect x="44" y="24" width="208" height="39" rx="10" fill="var(--paper)"/><circle class="art-line" cx="66" cy="43" r="7"/><path class="art-line" d="m71 48 5 5m14-10h79"/><rect x="44" y="74" width="208" height="66" rx="10" fill="var(--paper)"/><path class="art-line" d="M62 92h49m-49 33h109m7 0h31"/><rect x="60" y="100" width="143" height="12" rx="5" fill="var(--mint)"/><path class="art-active" d="M65 106h81"/><path class="art-active" d="m220 93 11 7-11 7z"/>`,
  `<rect x="51" y="27" width="194" height="118" rx="12" fill="var(--paper)"/><path class="art-line" d="M69 47h43m-43 17h151m-151 13h122m-101 35h99m-99 16h117"/><rect class="art-card" x="65" y="101" width="15" height="15" rx="3"/><rect class="art-card" x="65" y="119" width="15" height="15" rx="3"/><path class="art-active" d="m69 108 3 3 5-6m-8 21 3 3 5-6"/>`
];

function marked(text, phrase) {
  const offset = text.indexOf(phrase);
  if (offset < 0) throw new Error(`Missing marked phrase: ${phrase}`);
  return `${e(text.slice(0, offset))}<mark>${e(phrase)}</mark>${e(text.slice(offset + phrase.length))}`;
}

function recordScene(demo) {
  return `<div class="sf-scene capture-scene" data-record-scene>
    <div class="phone-status">${mono('09:41')}<span class="phone-island" aria-hidden="true"></span><span>${icon('lock')}${e(demo.onDevice)}</span></div>
    <div class="capture-body"><div class="capture-label"><span class="record-dot" aria-hidden="true"></span>${e(demo.recording)}</div>
      ${clock('00:42', 'elapsed')}${waveform('record-wave')}<span class="record-stop" aria-hidden="true">${icon('mic')}</span>
    </div>
    <div class="capture-storage"><p>${icon('check')}${e(demo.saved)}</p><div class="photo-row">${thumbnails}<span>${e(demo.photos)}</span></div><p class="append-label">${icon('plus')}${e(demo.append)}</p></div>
    <p class="phone-caption">${e(demo.notice)}</p>
  </div>`;
}

function searchScene(demo) {
  return `<div class="sf-scene quote-scene" id="quote-screen" data-search-scene>
    <div class="phone-status">${mono('09:41')}<span class="phone-island" aria-hidden="true"></span><span>${icon('lock')}${e(demo.onDevice)}</span></div>
    <h3>${e(demo.search)}</h3>
    <div class="demo-results" aria-live="polite" aria-atomic="true">
      ${demo.examples.map((example, i) => `<article class="demo-example" data-example>
        <p class="search-field">${icon('search')}${e(example.phrase)}</p>
        <div class="quote-paper">
          <p class="match-origin"><span id="qorigin-${i}">${icon('wave')}${e(demo.recordingLabel)} ${mono(String(i + 2))}<span aria-hidden="true"> · </span>${mono(timestamps[i], 'match-time')}</span><button type="button" class="copy-quote" data-copy-quote data-enhancement aria-labelledby="qorigin-${i}">${icon('copy', 'copy-icon')}${icon('check', 'copied-icon')}</button></p>
          <div data-version="0"><p class="transcript-label">${e(demo.original)}</p><p class="quote-text">${marked(example.original, example.phrase)}</p></div>
          <div data-version="1"><p class="transcript-label">${e(demo.correction)}</p><p class="quote-text">${marked(example.corrected, example.phrase)}</p><p class="speaker">${e(demo.speaker)} · ${e(example.speaker)}</p></div>
        </div>
      </article>`).join('')}
    </div>
    <div class="demo-player" data-enhancement>
      <button type="button" data-play data-label-play="${e(demo.play)}" data-label-pause="${e(demo.pause)}" aria-label="${e(demo.play)}" aria-pressed="false">${icon('play', 'play-icon')}${icon('pause', 'pause-icon')}</button>
      <div>${waveform('play-wave')}${clock(timestamps[0], 'player-time')}</div>
    </div>
    <p class="original-note">${icon('check')}${e(demo.retained)}</p><p class="phone-caption">${e(demo.notice)}</p>
  </div>`;
}

function duo(c) {
  const d = c.demo;
  const headline = c.headline.split('<br>').map((text, i) => `<span style="--stagger:${70 + i * 70}ms">${e(text)}</span>`).join('');
  return `<div class="sf-duo" data-duo data-stage="record">
    <div class="sf-duo-bg" aria-hidden="true"></div>
    <div class="wrap sf-duo-grid">
      <section class="sf-hero" data-band="hero">
        <p class="platform-label" style="--stagger:0ms">${mono('iPhone · iPad · Mac · Apple Watch · Android')}</p><h1>${headline}</h1><p class="intro" style="--stagger:210ms">${e(c.intro)}</p>
        <div class="actions" style="--stagger:280ms"><a class="button" href="${appStoreUrl}" rel="noopener">${icon('download')}${e(c.downloadCta)}</a><a class="button button-secondary" href="${androidRelease.downloadURL}" download="${androidRelease.fileName}" rel="noopener">${icon('android')}${e(c.androidDownloadCta)}</a><a class="button button-secondary" href="#try-demo">${e(d.cta)}${arrow}</a></div>
        <p class="availability" style="--stagger:340ms">${dot}${e(c.availability)}</p>
        ${apkMeta(c)}
      </section>
      <section class="sf-try" id="try-demo" data-band="demo" aria-labelledby="demo-heading">
        <p class="eyebrow">${e(d.eyebrow)}</p><h2 id="demo-heading">${e(d.heading)}</h2><p class="lead">${e(d.intro)}</p>
        <div class="quote-controls" data-enhancement>
          <div class="quote-choices" role="group" aria-label="${e(d.search)}">${d.examples.map(({phrase}, i) => `<button type="button" data-quote="${i}" aria-controls="quote-screen" aria-pressed="${i === 0}">${icon('search')}${e(phrase)}</button>`).join('')}</div>
          <div class="version-choices" role="group" aria-label="${e(d.original)} / ${e(d.correction)}">${[d.original,d.correction].map((text, i) => `<button type="button" data-copy="${i}" aria-controls="quote-screen" aria-pressed="${i === 0}">${e(text)}</button>`).join('')}</div>
        </div>
      </section>
      <div class="sf-duo-stage"><div class="sf-duo-pin"><div class="sf-phone">${recordScene(d)}${searchScene(d)}</div></div></div>
    </div>
  </div>`;
}

function deviceShowcase(c, locale) {
  const d = c.devices;
  const imageLocale = locale.toLowerCase();
  const tabList = devices.map(([key,name,glyph]) => `<button type="button" id="tab-${key}" data-tab aria-controls="device-${key}">${icon(glyph)}<bdi dir="ltr">${name}</bdi></button>`).join('');
  let hasEnglishFallback = false;
  const panels = devices.map(([key,name]) => {
    const platform = d.platforms[key];
    const slots = key === 'iphone' ? ['iphone-record','iphone-search'] : key === 'android' ? ['android-record','android-search'] : key === 'watch' ? ['watch-home','watch-recording'] : [`${key}-workspace`];
    const images = slots.map((slot, i) => {
      const localized = [`${slot}-${imageLocale}.webp`, `${slot}-${locale}.webp`].find(candidate => screenFiles.has(candidate));
      const file = localized ?? `${slot}-en.webp`;
      hasEnglishFallback ||= locale !== 'en' && file.endsWith('-en.webp');
      const [width,height] = screenSizes[slot];
      return `<div class="device-shot ${key}-shot"><img src="/assets/screens/${file}" alt="${i ? '' : e(platform.alt)}" width="${width}" height="${height}" loading="lazy" decoding="async"></div>`;
    }).join('');
    return `<article class="device-panel" id="device-${key}" data-device="${key}"><div class="device-media ${key}-media">${images}</div><div class="device-copy"><p class="eyebrow"><bdi dir="ltr">${name}</bdi></p><h3>${e(platform.heading)}</h3><ul>${platform.points.map(point => `<li>${icon('check')}${e(point)}</li>`).join('')}</ul></div></article>`;
  }).join('');
  return `<section class="device-section band" id="devices" data-band="devices" aria-labelledby="devices-heading">
    <div class="wrap"><div class="section-centered" data-reveal><h2 id="devices-heading">${e(d.heading)}</h2><p class="lead">${e(d.intro)}</p></div>
    <div class="device-stage" data-device-showcase><div class="device-tabs" data-enhancement aria-label="${e(c.nav[1])}">${tabList}</div><div class="device-panels">${panels}</div></div>
    ${hasEnglishFallback ? `<p class="capture-language">${e(d.englishCaptures)}</p>` : ''}</div>
  </section>`;
}

function featureArt(c) {
  const d = c.demo;
  const n = c.miniatures;
  const sample = d.examples[0];
  return [
    `<div class="feature-art record-art"><div class="feature-sheet"><strong>${icon('pin')}${e(n.sampleRecord)}</strong><ul class="record-timeline"><li>${icon('mic')}<span>${e(d.recordingLabel)} ${mono('1')}</span>${mono('02:08')}</li><li>${icon('image')}<span>${e(d.photos)}</span>${thumbnails}</li><li>${icon('wave')}<span>${e(d.recordingLabel)} ${mono('2')} <small>${e(n.appended)}</small></span>${mono('01:14')}</li></ul></div></div>`,
    `<div class="feature-art correction-art">${[sample.original,sample.corrected].map((text,i) => `<div class="feature-sheet"><strong>${icon(i ? 'check' : 'file')}${e(i ? d.correction : d.original)}</strong><p>${marked(text,sample.phrase)}</p><small>${i ? `${e(d.speaker)} · ${e(sample.speaker)}` : mono(timestamps[0])}</small></div>`).join('')}</div>`,
    `<div class="feature-art notes-art"><div class="feature-sheet"><strong>${icon('file')}${e(n.note)}</strong><div class="note-summary"><small>${e(n.summary)}</small><p>${e(sample.corrected)}</p></div><small>${e(n.actions)}</small><ul><li>${icon('check')}${e(n.action1)}</li><li>${icon('check')}${e(n.action2)}</li></ul></div></div>`,
    `<div class="feature-art export-art" data-sortable>${['original.txt','edited.srt','notes.md','report.pdf'].map(file => `<div class="feature-sheet" dir="ltr" data-sort-item draggable="true">${icon('file')}${mono(file)}</div>`).join('')}</div>`
  ];
}

export function renderHome(c, locale) {
  const useIcons = ['wave','people','pin','lecture','mic','download'];
  const trustIcons = ['shield','globe','lock','check'];
  const illustrations = featureArt(c);
  const { useCases, thesis } = c;
  return `<main id="main" class="home">
    ${duo(c)}
    <section class="wrap context-wrap" data-band="use-cases"><div class="context-band" data-reveal>
      <div class="section-centered"><h2>${e(useCases.heading)}</h2><p>${e(useCases.intro)}</p></div>
      <ul class="use-cases">${useCases.items.map((text,i) => `<li>${icon(useIcons[i])}${e(text)}</li>`).join('')}</ul>${platformSpecs}
    </div></section>
    <section class="wrap thesis-band" data-band="thesis" data-reveal><h2>${e(thesis.line)} <span>${e(thesis.accent)}</span></h2><p class="lead">${e(thesis.detail)}</p></section>
    <section id="how-it-works" class="workflow band" data-band="workflow" aria-labelledby="workflow-heading"><div class="wrap">
      <div class="section-split" data-reveal><h2 id="workflow-heading">${e(c.nav[0])}</h2><p class="lead">${e(c.workflowLead)}</p></div>
      <div class="steps">${c.steps.map(([title,text],i) => `<article class="step" data-reveal><div class="step-art"><svg viewBox="0 0 296 166" aria-hidden="true">${workflowArt[i]}</svg></div><div class="step-body"><h3>${e(title)}</h3><p>${e(text)}</p></div></article>`).join('')}</div>
    </div></section>
    ${deviceShowcase(c, locale)}
    <div class="deep-dives" data-band="features">${c.deepDives.map(({title,detail,tags},i) => `<section class="wrap feature-row" data-reveal><div class="feature-visual">${illustrations[i]}</div><div class="feature-copy"><h2>${e(title)}</h2><p>${e(detail)}</p><ul class="feature-tags">${tags.map(tag => `<li>${e(tag)}</li>`).join('')}</ul></div></section>`).join('')}</div>
    <section class="privacy-band band" data-band="privacy" aria-labelledby="privacy-heading"><div class="wrap privacy-overview" data-reveal>
      <div class="privacy-copy">${icon('shield', 'privacy-mark')}<h2 id="privacy-heading">${e(c.privacyHeading)}</h2><p>${e(c.privacyIntro)}</p><a class="text-link" href="${c.prefix}privacy/">${e(c.nav[3])}${arrow}</a></div>
      <ul class="facts">${c.facts.map(([title,text],i) => `<li>${icon(trustIcons[i])}<div><h3>${e(title)}</h3><p>${e(text)}</p></div></li>`).join('')}</ul>
    </div></section>
    <section class="wrap closing-sections" data-band="closing" aria-labelledby="questions-heading">
      <div class="faq-home" data-reveal><h2 id="questions-heading">${e(c.questionsHeading)}</h2><div class="faq">${renderFaq([0,6,10,11].map(i => c.faqs[i]))}</div><a class="text-link" href="${c.prefix}support/">${e(c.nav[2])}${arrow}</a></div>
      <div class="closing" data-reveal><img src="/assets/app-icon.png" alt="" width="64" height="64" loading="lazy" decoding="async"><h2>${e(c.closing.heading)}</h2><div class="actions"><a class="button" href="${appStoreUrl}" rel="noopener">${icon('download')}${e(c.downloadCta)}</a><a class="button button-secondary" href="${androidRelease.downloadURL}" download="${androidRelease.fileName}" rel="noopener">${icon('android')}${e(c.androidDownloadCta)}</a><a class="button button-secondary" href="${c.prefix}support/">${e(c.closing.contact)}</a></div><p class="availability">${dot}${e(c.availability)}</p>${apkMeta(c)}</div>
    </section>
  </main>`;
}
