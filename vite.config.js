import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Setelah build: daftar semua berkas beserta sidik isinya ke sw.js (service worker untuk main tanpa internet). */
const luring = () => ({
  name: 'luring', apply: 'build',
  closeBundle() {
    const jalan = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? jalan(join(d, e.name)) : [join(d, e.name)]));
    const berkas = Object.fromEntries(jalan('dist').map((p) => [relative('dist', p).replaceAll('\\', '/'), p]).filter(([f]) => f !== 'sw.js' && !f.endsWith('.md')).sort()
      .map(([f, p]) => [f, createHash('sha256').update(readFileSync(p)).digest('hex').slice(0, 10)]));
    writeFileSync('dist/sw.js', readFileSync('scripts/sw.template.js', 'utf8').replace('__BERKAS__', () => JSON.stringify(berkas)));
  },
});

// Alamat relatif, supaya hasil build jalan di subfolder (mis. GitHub Pages: nama.github.io/repo/).
export default defineConfig({ base: './', plugins: [luring()] });
