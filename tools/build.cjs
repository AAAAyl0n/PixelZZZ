'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { buildBase } = require('../work/hd/silver/pack.cjs');
const install = require('../work/hd/manato/install.cjs');
const output = path.resolve(__dirname, '../dist/index.html');

function build() {
  const html = install(buildBase());
  const script = html.split('<script>')[1].split('</script>')[0];
  new Function(script); // Parse before writing, including scripts inserted by the editor.
  if (/musicData|data:image\/webp|原片对照|\{\{[\w./-]+\}\}/.test(html))
    throw Error('Unexpected media or unresolved template slot in standalone game');
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, html);
  // Installation metadata stays beside the standalone game on Pages.
  for (const file of ['manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png']) {
    fs.copyFileSync(path.resolve(__dirname, '../assets/app', file), path.join(path.dirname(output), file));
  }
  console.log('dist/index.html · ' + Buffer.byteLength(html) + ' bytes');
  return html;
}

module.exports = build;
if (require.main === module) build();
