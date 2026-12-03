// After the build: save brotli and gzip copies of text files so the server can send them as-is.
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
const dir = path.resolve('dist');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
for (const f of walk(dir)) {
  if (!/\.(js|css|html|svg|json|webmanifest)$/.test(f)) continue;
  const buf = fs.readFileSync(f);
  if (buf.length < 1024) continue;
  fs.writeFileSync(f + '.br', zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } }));
  fs.writeFileSync(f + '.gz', zlib.gzipSync(buf, { level: 9 }));
}
