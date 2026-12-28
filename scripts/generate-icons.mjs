// Renders the app icons from the Goyo component, so there is a single drawing.
import { writeFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
const { Goyo } = await server.ssrLoadModule('/src/shared/ui/Goyo.tsx');
const inner = renderToStaticMarkup(createElement(Goyo)).replace(/^<svg[^>]*>|<\/svg>$/g, '');
await server.close();

/** The cat (320x300) centred on pink, using `scale` of the 512 square. */
function icon(scale) {
  const width = 512 * scale;
  const height = (width * 300) / 320;
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">' +
    '<rect width="512" height="512" fill="#ffb8d4"/>' +
    `<svg x="${(512 - width) / 2}" y="${(512 - height) / 2}" width="${width}" height="${height}" ` +
    `viewBox="0 0 320 300">${inner}</svg></svg>`
  );
}

const png = (scale, size, name) =>
  sharp(Buffer.from(icon(scale)), { density: 300 })
    .resize(size, size)
    .png()
    .toFile(`public/${name}`);

// Header picture of the invitation email, where SVG is not supported.
const banner =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 460">' +
  '<rect width="1120" height="460" fill="#ffb8d4"/>' +
  '<circle cx="560" cy="330" r="270" fill="#ffffff"/>' +
  `<svg x="336" y="40" width="448" height="420" viewBox="0 0 320 300">${inner}</svg></svg>`;
await sharp(Buffer.from(banner))
  .resize(1120, 460)
  .png({ palette: true })
  .toFile('public/email-goyo.png');

await writeFile('public/favicon.svg', `${icon(0.9)}\n`);
await png(0.86, 192, 'pwa-192.png');
await png(0.86, 512, 'pwa-512.png');
// Maskable icons are cropped to a circle of 80%: keep the cat inside it.
await png(0.56, 512, 'pwa-maskable-512.png');
await png(0.82, 180, 'apple-touch-icon.png');
