/**
 * Regenerate PWA icons from a square logo PNG.
 * Usage: node scripts/generate-pwa-icons.mjs [path-to-source.png]
 */
import { mkdir } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const defaultSource = path.join(root, 'assets', 'images', 'charmiq-logo.png');
const source = process.argv[2] ? path.resolve(process.argv[2]) : defaultSource;
const bg = { r: 10, g: 10, b: 15, alpha: 1 }; // #0A0A0F

async function makeIcon(size, outPath, fillRatio) {
  const logoMax = Math.round(size * fillRatio);
  const resized = await sharp(source)
    .resize(logoMax, logoMax, { fit: 'inside', background: bg })
    .toBuffer();
  const { width = logoMax, height = logoMax } = await sharp(resized).metadata();
  await sharp({
    create: { width: size, height: size, channels: 4, background: bg },
  })
    .composite([{ input: resized, left: Math.round((size - width) / 2), top: Math.round((size - height) / 2) }])
    .png()
    .toFile(outPath);
  console.log(`  ${size}x${size} -> ${path.relative(root, outPath)}`);
}

async function main() {
  const iconDir = path.join(root, 'public', 'icons');
  await mkdir(iconDir, { recursive: true });

  console.log(`Source: ${source}`);
  console.log('Generating icons...');
  await makeIcon(192, path.join(iconDir, 'icon-192.png'), 0.78);
  await makeIcon(512, path.join(iconDir, 'icon-512.png'), 0.78);
  await makeIcon(144, path.join(iconDir, 'icon-144.png'), 0.78);
  await makeIcon(384, path.join(iconDir, 'icon-384.png'), 0.78);
  await makeIcon(192, path.join(iconDir, 'icon-maskable-192.png'), 0.58);
  await makeIcon(512, path.join(iconDir, 'icon-maskable-512.png'), 0.58);
  await makeIcon(512, path.join(root, 'app', 'icon.png'), 0.78);
  await makeIcon(180, path.join(root, 'app', 'apple-icon.png'), 0.78);
  await sharp(source)
    .resize(512, 512, { fit: 'contain', background: bg })
    .png()
    .toFile(path.join(root, 'public', 'charmiq-logo.png'));
  console.log('Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
