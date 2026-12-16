import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const rawRoot = resolve(process.argv[2] || '../.cache/fastlane/raw_screenshots');
const outDir = resolve(new URL('../public/assets/screens', import.meta.url).pathname);
mkdirSync(outDir, { recursive: true });

const localeMap = [
  ['en', 'en-US'],
  ['zh', 'zh-Hans'],
  ['zh-hant', 'zh-Hant'],
  ['ja', 'ja'],
  ['ko', 'ko'],
  ['fr', 'fr-FR'],
  ['de', 'de-DE'],
  ['es', 'es-ES'],
  ['pt', 'pt-BR'],
  ['hi', 'hi'],
  ['ar', 'ar-SA'],
];

const slots = [
  { name: 'iphone-record', width: 780, height: 1695, src: (loc) => resolve(rawRoot, 'ios', loc, '01-record-IPHONE.png') },
  { name: 'iphone-search', width: 780, height: 1695, src: (loc) => resolve(rawRoot, 'ios', loc, '02-search-IPHONE.png') },
  { name: 'ipad-workspace', width: 1120, height: 840, src: (loc) => resolve(rawRoot, 'ios', loc, '02-transcript-IPAD_PRO_3GEN_129.png') },
  { name: 'mac-workspace', width: 1280, height: 800, src: (loc) => resolve(rawRoot, 'mac', loc, '03-passage-MAC.png') },
  { name: 'watch-home', width: 416, height: 496, src: (loc) => resolve(rawRoot, 'watch', `${loc}-01-home.png`) },
  { name: 'watch-recording', width: 416, height: 496, src: (loc) => resolve(rawRoot, 'watch', `${loc}-02-recording.png`) },
];

let count = 0;
let totalBytes = 0;
for (const [webKey, fastlaneLocale] of localeMap) {
  for (const slot of slots) {
    const input = slot.src(fastlaneLocale);
    if (!existsSync(input)) {
      throw new Error(`Missing raw screenshot: ${input}`);
    }
    const output = resolve(outDir, `${slot.name}-${webKey}.webp`);
    execFileSync('cwebp', [
      '-quiet', '-q', '80', '-m', '6',
      '-resize', String(slot.width), String(slot.height),
      input, '-o', output,
    ]);
    totalBytes += statSync(output).size;
    count++;
  }
}
console.log(`Synced ${count} localized WebP captures (${(totalBytes / 1024).toFixed(1)} KB total).`);
