'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const html = require('./build.cjs')();
const assets = path.resolve(__dirname, '../assets');

for (const text of ['project-pixelz.sprites.v1', 'project-pixelz.motions.v1',
  'id="paintOpen"', 'id="game"', 'BillyFire', 'CombatHUD', 'StudioMotion']) {
  assert(html.includes(text), 'Missing entry: ' + text);
}
for (const file of ['portraits/anby.png', 'portraits/manato.png', 'portraits/billy.png',
  'field/grass.rgb', 'audio/combat.mp3', 'audio/foley.mp3']) {
  const data = fs.readFileSync(path.join(assets, file));
  if (file.endsWith('.rgb')) assert.equal(data.length, 105 * 44 * 3);
  assert(data.length && html.includes(data.toString('base64')), 'Missing asset: ' + file);
}
assert(!/<(?:script|img|audio|video|link)\b[^>]+(?:src|href)=["'](?:https?:|file:|\.\.?\/)/i.test(html),
  'Offline build must not depend on a separate file or server');
console.log('Offline game, artwork, editor and save keys checked.');
