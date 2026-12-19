// OGP画像（SNSでシェアしたときの画像）を SVG から PNG にして assets/ogp/ に保存する。
// PNGにするには実ブラウザ（Playwright の Chromium）と日本語フォントが要るので、CI ではなく手元で実行してコミットする。
// ツールを足したり、タイトル・カテゴリを変えたりしたら実行する（古いままだと check-site が警告する）。
// 使い方: node scripts/ogp.mjs
import { writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { site, categories, tools } from '../site.config.mjs';
import { ogpImages, svgHash, OGP_W, OGP_H } from './ogp-svg.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'ogp');
mkdirSync(dir, { recursive: true });

const images = ogpImages({ site, categories, tools });
const browser = await chromium.launch();
const pg = await browser.newPage({ viewport: { width: OGP_W, height: OGP_H }, deviceScaleFactor: 1 });
const manifest = {};
for (const { name, svg } of images) {
  await pg.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0}</style></head><body>${svg}</body></html>`);
  await pg.evaluate(() => document.fonts.ready);
  await pg.screenshot({ path: join(dir, `${name}.png`), clip: { x: 0, y: 0, width: OGP_W, height: OGP_H } });
  manifest[name] = svgHash(svg);
  console.log(`✓ assets/ogp/${name}.png`);
}
await browser.close();

// もう使っていない画像を消す
for (const f of readdirSync(dir)) {
  if (f.endsWith('.png') && !(f.slice(0, -4) in manifest)) { rmSync(join(dir, f)); console.log(`- assets/ogp/${f}`); }
}
writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
