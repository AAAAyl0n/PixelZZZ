'use strict';
const fs = require('node:fs');
const path = require('node:path');
const hd = path.resolve(__dirname, '..');
const assets = path.resolve(hd, '../../assets');

// The browser receives a single file. Keep editable inputs out of the HTML.
module.exports = function template() {
  const page = fs.readFileSync(path.join(hd, 'arena/index.html'), 'utf8');
  const source = page.replace(/\{\{([\w./-]+)\}\}/g, (_, file) => {
    if (file.includes('..') || path.isAbsolute(file)) throw Error('Invalid input ' + file);
    return fs.readFileSync(path.join(hd, file), 'utf8');
  });
  return source.replace(/\{\{(audio\/(?:combat|foley|jade|stone)\.mp3|field\/grass\.rgb)\}\}/g,
    (_, file) => fs.readFileSync(path.join(assets, file), 'base64'));
};
