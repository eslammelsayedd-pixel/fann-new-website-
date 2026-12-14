#!/usr/bin/env node
/**
 * Post-prerender step: add width/height to local <img> tags in dist/**\/*.html
 * and give the first image on each page fetchpriority="high" (no lazy loading).
 * Only touches <img src="/images/..."> tags that have no width attribute.
 * Skips files it cannot read. Does not change any text or alt attribute.
 */
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const dist = path.resolve('dist');
const cache = new Map();

async function dims(src) {
  const clean = src.split('?')[0];
  if (cache.has(clean)) return cache.get(clean);
  let d = null;
  try {
    const file = path.join(dist, clean);
    if (fs.existsSync(file)) {
      const m = await sharp(file).metadata();
      if (m.width && m.height) d = [m.width, m.height];
    }
  } catch { /* leave null */ }
  cache.set(clean, d);
  return d;
}

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.name === 'index.html') yield p;
  }
}

let files = 0, imgs = 0;
for (const file of walk(dist)) {
  let html = fs.readFileSync(file, 'utf8');
  const tags = [...html.matchAll(/<img\b[^>]*>/g)];
  if (!tags.length) continue;
  let out = '', last = 0, first = true;
  for (const m of tags) {
    let tag = m[0];
    const src = /\ssrc="(\/images\/[^"]+)"/.exec(tag);
    if (src && !/\swidth=/.test(tag)) {
      const d = await dims(src[1]);
      if (d) { tag = tag.replace(/<img\b/, `<img width="${d[0]}" height="${d[1]}"`); imgs++; }
    }
    if (first && src) {
      first = false;
      tag = tag.replace(/\sloading="lazy"/, '');
      if (!/fetchpriority=/.test(tag)) tag = tag.replace(/<img\b/, '<img fetchpriority="high"');
    }
    out += html.slice(last, m.index) + tag;
    last = m.index + m[0].length;
  }
  out += html.slice(last);
  if (out !== html) { fs.writeFileSync(file, out); files++; }
}
console.log(`image dimensions: updated ${imgs} images in ${files} pages`);
