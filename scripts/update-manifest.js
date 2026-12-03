// Lists every major's requirements file in manifest.json, so adding a major is
// just adding a file to src/requirements/ and running: npm run manifest
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const manifestPath = path.join(root, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const majors = fs
  .readdirSync(path.join(root, 'src/requirements'))
  .filter((f) => f.endsWith('.js'))
  .sort()
  .map((f) => `src/requirements/${f}`);

manifest.content_scripts[0].js = [
  'src/lib/schedule.js',
  'src/lib/requirements.js',
  'src/schools.js',
  ...majors,
  'src/content/parse.js',
  'src/content/store.js',
  'src/content/panel.js',
  'src/content/main.js',
];
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`manifest.json lists ${majors.length} major file(s).`);
