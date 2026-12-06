#!/usr/bin/env node
// Builds src/data/scu-courses-2026-27.js: units and prerequisites for every course in
// SCU's 2026-27 Undergraduate Bulletin, read from the department pages.
//
//   node scripts/build-scu-courses.js [cache-dir]
//
// Pages are downloaded once into cache-dir (default .cache/bulletin, git-ignored).
// Only prerequisites written plainly ("a grade of C- or better in CSEN 12 or CSCI 61",
// "junior standing") are marked `hard`; anything with permission, "or equivalent",
// majors-only or other conditions is kept as text for the student to check.
'use strict';
const fs = require('fs');
const path = require('path');

const BASE = 'https://www.scu.edu/bulletin/undergraduate/';
const CHAPTERS = ['chapter-3-college-of-arts-and-sciences', 'chapter-4-leavey-school-of-business', 'chapter-5-school-of-engineering'];
const OUT = path.join(__dirname, '..', 'src', 'data', 'scu-courses-2026-27.js');

// Which subject each page's course lists belong to. A page with several subjects is
// split by the end of its section headings ("Lower-Division Courses: Studio Art").
// Lists whose subject codes vary or aren't printed (Latin, Greek, courses taught in
// translation) are skipped, so those courses are never filtered.
const PAGE_SUBJECT = {
  'anthropology': 'ANTH', 'biology': 'BIOL', 'chemistry-and-biochemistry': 'CHEM', 'child-studies': 'CHST',
  'communication': 'COMM', 'economics': 'ECON', 'english': 'ENGL', 'environmental-studies-and-sciences': 'ENVS',
  'ethnic-studies': 'ETHN', 'gender-and-sexuality-studies': 'GNSX', 'history': 'HIST', 'music': 'MUSC',
  'neuroscience': 'NEUR', 'philosophy': 'PHIL', 'physics-and-engineering-physics': 'PHYS', 'political-science': 'POLI',
  'psychology': 'PSYC', 'public-health-sciences': 'PHSC', 'sociology': 'SOCI', 'accounting': 'ACTG', 'finance': 'FNCE',
  'information-systems-and-analytics': 'OMIS', 'management': 'MGMT', 'marketing': 'MKTG', 'applied-mathematics': 'AMTH',
  'bioengineering': 'BIOE', 'civil-environmental-and-sustainable-engineering': 'CENG',
  'computer-science-and-engineering': 'CSEN', 'electrical-and-computer-engineering': 'ECEN',
  'general-engineering': 'ENGR', 'mechanical-engineering': 'MECH',
};
const SECTION_SUBJECT = {
  'art history': 'ARTH', 'studio art': 'ARTS', 'classical culture': 'CLAS', 'mathematics': 'MATH',
  'computer science': 'CSCI', 'arabic studies': 'ARAB', 'chinese studies': 'CHIN',
  'french and francophone studies': 'FREN', 'german studies': 'GERM', 'italian studies': 'ITAL',
  'japanese studies': 'JAPN', 'spanish studies': 'SPAN', 'theatre': 'THTR', 'dance': 'DANC',
};
const SKIP_SECTION = /latin|greek|translation|taught in english/i;

const STANDING = { 'sophomore standing': 2, 'junior standing': 3, 'upper-division standing': 3, 'senior standing': 4 };

function text(fragment) {
  return fragment
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;|&lsquo;|&#8217;/g, "'").replace(/&ndash;|&#8211;/g, '–').replace(/&mdash;|&#8212;/g, '—')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

async function download(cacheDir) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const pages = new Set();
  for (const chapter of CHAPTERS) {
    const html = await (await fetch(`${BASE}${chapter}/`)).text();
    for (const m of html.matchAll(/(chapter-[345][^"'<> #]*?)\/([a-z0-9-]+)\.html/g)) {
      if (!/^(index|undergraduate-degrees)$/.test(m[2])) pages.add(`${m[1]}/${m[2]}.html`);
    }
  }
  for (const p of pages) {
    const file = path.join(cacheDir, p.replace('/', '__'));
    if (!fs.existsSync(file)) fs.writeFileSync(file, await (await fetch(BASE + p)).text());
  }
  return [...pages].map((p) => ({ page: p.split('/')[1].replace('.html', ''), file: path.join(cacheDir, p.replace('/', '__')) }));
}

// "11A. and 12A. Cultures & Ideas" -> ["11A", "12A"]; "150/150AW. The U.S. Presidency" -> ["150", "150AW"]
function courseNumbers(heading) {
  const m = /^(?:NEW\s+)?(\d{1,3}\s?[A-Z]{0,3}(?:\.?\s*(?:and|&|\/|,)\s*\d{1,3}[A-Z]{0,3})*)\.?(?:\s|$)/.exec(heading);
  if (!m) return [];
  return m[1].split(/\.?\s*(?:and|&|\/|,)\s*/).map((n) => n.replace(/\s+/g, '')).filter((n) => /^\d{1,3}[A-Z]{0,3}$/.test(n));
}

// Split a page into course entries: { subject, numbers, description }.
function coursesOnPage(page, html) {
  const out = [];
  let subject = null;
  const parts = html.split(/(?=<h[123][\s>])/);
  for (const part of parts) {
    const m = /^<(h[123])[^>]*>([\s\S]*?)<\/\1>([\s\S]*)$/.exec(part);
    if (!m) continue;
    const heading = text(m[2]);
    if (m[1] !== 'h3') {
      subject = null;
      if (!/course/i.test(heading) || SKIP_SECTION.test(heading)) continue;
      const suffix = (heading.split(':')[1] || '').trim().toLowerCase();
      const paren = /\(([A-Z]{3,4})\)/.exec(heading);
      subject = paren ? paren[1] : SECTION_SUBJECT[suffix] || PAGE_SUBJECT[page] || null;
      continue;
    }
    if (!subject) continue;
    const numbers = courseNumbers(heading);
    if (!numbers.length) continue;
    out.push({ subject, numbers, title: heading.replace(/^[^.]*\.\s*/, ''), description: text(m[3]) });
  }
  return out;
}

const ALIAS = { PSYCH: 'PSYC' };
const SUBJECTS = /\b(ACTG|AMTH|ANTH|ARAB|ARTH|ARTS|ASCI|BIOE|BIOL|BUSN|CENG|CHEM|CHIN|CHST|CLAS|COEN|COMM|CSCI|CSEN|CTW|DANC|ECEN|ECON|ELSJ|ENGL|ENGR|ENVS|ETHN|FNCE|FREN|GERM|GNSX|HIST|ITAL|JAPN|MATH|MECH|MGMT|MKTG|MUSC|NEUR|OMIS|PHIL|PHSC|PHYS|POLI|PSYC|RSOC|SCTR|SOCI|SPAN|TESP|THTR)\b/;

// Words allowed in a prerequisite we can check ourselves. Anything else (permission,
// equivalent, major, placement, concurrent...) makes it a "check yourself" note.
const PLAIN = new Set(['a', 'an', 'grade', 'grades', 'of', 'c', 'c-', 'or', 'better', 'in', 'either', 'and', 'with', 'both',
  'the', 'completion', 'completed', 'successful', 'minimum', 'prerequisite', 'prerequisites', 'standing', 'junior', 'senior',
  'sophomore', 'upper-division', 'each', 'one', 'courses', 'course', 'following']);

// "or permission of instructor" and "or equivalent" don't stop us checking: a student
// with permission can still enrol (the panel says so), and equivalents are AP/transfer
// credit the student marks in the panel.
const PERMISSION = /,?\s*(?:or|and\/or)\s+(?:by\s+)?(?:the\s+)?(?:written\s+)?(?:permission|consent|approval)\s+(?:of|from)\s+(?:the\s+)?(?:instructor|department(?:\s+chair)?|chair|program director)(?:\s+(?:and|or)\s+(?:the\s+)?(?:instructor|department(?:\s+chair)?|chair))?|,?\s*or\s+instructor(?:'s)?\s+(?:permission|approval|consent)/gi;
const EQUIVALENT = /,?\s*or\s+(?:the\s+)?equivalents?\b|\s*\(or equivalents?\)/gi;

function parsePrereq(raw, homeSubject) {
  const original = raw.replace(/\s+/g, ' ').trim().replace(/[.;,\s]+$/, '')
    .replace(/[\u2212\u2013\u2010]/g, '-') // "C−" with a typographic minus
    // "ECEN/CSEN 21" (cross-listed): either one.
    .replace(new RegExp(`\\b(${SUBJECTS.source.slice(4, -3)})\\s*/\\s*(${SUBJECTS.source.slice(4, -3)})\\s*(\\d{1,3}[A-Z]{0,2})\\b`, 'g'), '$1 $3 or $2 $3');
  const permission = PERMISSION.test(original);
  let t = original.replace(PERMISSION, '').replace(EQUIVALENT, '').replace(/\s*&\s*/g, ' and ')
    .replace(new RegExp(`\\b(${SUBJECTS.source.slice(4, -3)}|PSYCH)[\\s-]*(?=\\d)`, 'gi'), (w, subj) => `${ALIAS[subj.toUpperCase()] || subj.toUpperCase()} `)
    .trim().replace(/[.;,\s-]+$/, '');
  const lower = t.toLowerCase();
  let standing = 0;
  for (const [phrase, rank] of Object.entries(STANDING)) if (lower.includes(phrase)) standing = Math.max(standing, rank);

  // Course references, with "MATH 11, 12, and 13" carrying the subject forward.
  const refs = [];
  const re = new RegExp(`${SUBJECTS.source}\\s*(\\d{1,3}[A-Z]{0,2})\\b|\\b(\\d{1,3}[A-Z]{0,2})\\b`, 'g');
  let subject = null;
  let m;
  while ((m = re.exec(t))) {
    if (m[1]) subject = m[1];
    const number = m[2] || m[3];
    const subj = m[1] || subject || homeSubject;
    refs.push({ code: `${subj} ${number}`, start: m.index, end: m.index + m[0].length, bare: !m[1] && !subject });
  }

  // Leftover words decide whether this is plain enough to check.
  let rest = t;
  for (const r of refs.slice().reverse()) rest = rest.slice(0, r.start) + ' ' + rest.slice(r.end);
  const words = rest.toLowerCase().replace(/[():;,.]/g, ' ').split(/\s+/).filter(Boolean);
  // "MATH 30 and 31, or MATH 11, 12, and 13" mixes and/or in a way we can't group safely.
  const mixed = /\band\b/.test(rest) && /,\s*or\b/.test(lower);
  const standingOr = standing && refs.length && /\bor\b/.test(rest);
  const plain = words.every((w) => PLAIN.has(w)) && !mixed && !standingOr && !refs.some((r) => r.bare && homeSubject == null);

  // Group courses: "or" joins alternatives, "and"/";" starts a new required group.
  // A comma takes the meaning of the next real joiner ("A, B, or C" is all alternatives).
  const joins = [];
  for (let i = 0; i + 1 < refs.length; i++) {
    const between = t.slice(refs[i].end, refs[i + 1].start).toLowerCase().replace(/\bor (?:better|higher)\b/g, ''); // "C- or better" isn't a choice
    if (/\bor\b/.test(between)) joins.push('or');
    else if (/\band\b|;/.test(between)) joins.push('and');
    else if (between.includes(',')) joins.push(',');
    else joins.push('and');
  }
  for (let i = joins.length - 1; i >= 0; i--) if (joins[i] === ',') joins[i] = joins[i + 1] && joins[i + 1] !== ',' ? joins[i + 1] : 'and';
  const groups = [];
  refs.forEach((r, i) => {
    if (i === 0 || joins[i - 1] === 'and') groups.push([r.code]);
    else groups[groups.length - 1].push(r.code);
  });
  const all = groups.map((g) => [...new Set(g)]);
  const shown = original.length > 220 ? `${original.slice(0, 217)}…` : original;
  const mentions = [...new Set(refs.map((r) => r.code))];
  return { all, standing, permission, hard: plain && (all.length > 0 || standing > 0), text: shown, mentions };
}

function prerequisiteText(description) {
  const m = /Prerequisites?\s*:\s*(.*?)(?=\s*(?:Co-?requisites?\s*:|Recommended|Also listed|Offered|Credit not allowed|Not open|Open to|Students|\(\d|$))/i.exec(description);
  if (!m) return '';
  // Stop at the end of the sentence ("MATH 13 or equivalent. A grade of C- ... is recommended").
  const first = m[1].split(/\.\s+(?=[A-Z])/)[0].trim().replace(/[.\s-]+$/, '');
  return /^none\b/i.test(first) ? '' : first;
}

// "Corequisite: CSEN 12L." -> ["CSEN 12L"]: classes that must be taken in the same term.
// ("Recommended corequisite" is advice, so it's skipped.)
function corequisites(description, homeSubject) {
  const m = /(?<!Recommended\s)Co-?requisites?\s*:\s*([^.(;]*)/i.exec(description);
  if (!m) return [];
  const out = [];
  let subject = homeSubject;
  for (const x of m[1].matchAll(new RegExp(`${SUBJECTS.source}\\s*(\\d{1,3}[A-Z]{0,2})\\b|\\b(\\d{1,3}[A-Z]{0,2})\\b`, 'g'))) {
    if (x[1]) subject = x[1];
    out.push(`${x[1] || subject} ${x[2] || x[3]}`);
  }
  return out;
}

function unitsOf(description) {
  const m = /\((\d+(?:\.\d+)?)\s*units?\)/i.exec(description);
  return m ? Number(m[1]) : null;
}

async function main() {
  const cacheDir = process.argv[2] || path.join(__dirname, '..', '.cache', 'bulletin');
  const pages = await download(cacheDir);
  const courses = {};
  let withPrereq = 0;
  let hard = 0;
  for (const { page, file } of pages.sort((a, b) => a.page.localeCompare(b.page))) {
    const html = fs.readFileSync(file, 'utf8');
    for (const c of coursesOnPage(page, html)) {
      const units = unitsOf(c.description);
      const pre = prerequisiteText(c.description);
      const parsed = pre ? parsePrereq(pre, c.subject) : null;
      for (const n of c.numbers) {
        const code = `${c.subject} ${n}`;
        if (courses[code]) continue; // the same course printed on two pages (Economics)
        const entry = {};
        // "1A and 2A. Critical Thinking..." is read as "and 2A. Critical...": keep the title.
        if (c.title) entry.t = c.title.replace(/\s+/g, ' ').trim().replace(/^(?:(?:and|&|,|-|–)\s*\d+[A-Z]*\s*)+\.\s*/i, '').replace(/\.$/, '');
        if (units != null) entry.u = units;
        const co = corequisites(c.description, c.subject).filter((x) => x !== code);
        if (co.length) entry.co = co;
        if (parsed) {
          entry.p = parsed.text;
          if (parsed.hard) {
            if (parsed.all.length) entry.all = parsed.all.filter((g) => !g.includes(code));
            if (parsed.standing) entry.standing = parsed.standing;
            if (parsed.permission) entry.perm = 1;
          } else {
            // For "check yourself" prerequisites: the courses they name (see eligibility.js).
            const named = parsed.mentions.filter((x) => x !== code);
            if (named.length) entry.m = named;
          }
          withPrereq += 1;
          if (parsed.hard) hard += 1;
        }
        courses[code] = entry;
      }
    }
  }
  const sorted = Object.fromEntries(Object.keys(courses).sort().map((k) => [k, courses[k]]));
  const body = `// Generated by scripts/build-scu-courses.js from SCU's 2026-27 Undergraduate Bulletin. Don't edit by hand.
// t: title. u: units. p: the prerequisite as printed. all: groups of courses, one from each group needed
// (only when the prerequisite is plain enough to check). standing: 2 sophomore, 3 junior, 4 senior.
// perm: instructor or department permission is another way in. m: courses a prerequisite
// that needs reading mentions.
// co: corequisites, taken in the same term (e.g. the lab for a lecture).
(function (root) {
  'use strict';
  const courses = ${JSON.stringify(sorted)};
  const data = { school: 'scu', catalogYear: '2026-27', source: '${BASE}', courses };
  if (typeof module !== 'undefined' && module.exports) module.exports = data;
  else {
    root.SRH = root.SRH || {};
    (root.SRH.courseData = root.SRH.courseData || {}).scu = data;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
`;
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, body);
  console.log(`${Object.keys(sorted).length} courses, ${withPrereq} with prerequisites, ${hard} checkable automatically -> ${path.relative(process.cwd(), OUT)}`);
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
module.exports = { parsePrereq, courseNumbers, prerequisiteText, corequisites };
