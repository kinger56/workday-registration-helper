// Lists every major's requirements file and course data file in manifest.json, so adding
// one is just adding a file to src/requirements/ or src/data/ and running: npm run manifest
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
const data = fs
  .readdirSync(path.join(root, 'src/data'))
  .filter((f) => f.endsWith('.js'))
  .sort()
  .map((f) => `src/data/${f}`);

manifest.content_scripts[0].js = [
  'src/lib/schedule.js',
  'src/lib/requirements.js',
  'src/lib/eligibility.js',
  'src/lib/planner.js',
  'src/lib/roadmap.js',
  'src/schools.js',
  ...majors,
  ...data,
  'src/content/parse.js',
  'src/content/store.js',
  'src/content/panel.js',
  'src/content/saver.js',
  'src/content/main.js',
];
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`manifest.json lists ${majors.length} major file(s) and ${data.length} course data file(s).`);
