// Major requirements. Uses the real SCU CSE (BS) 2026-27 file with made-up course histories.
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../src/lib/requirements.js');
const CSE = require('../src/requirements/scu-engineering-2026-27.js').find((p) => p.id === 'scu-cse-bs-2026-27');

const done = (...codes) => codes.map((course) => ({ course, status: 'done' }));
const req = (ev, id) => ev.requirements.find((r) => r.id === id);

test('course codes and specs', () => {
  assert.deepEqual(R.courseParts('CSEN 11L'), { subject: 'CSEN', number: 11, suffix: 'L' });
  assert.deepEqual(R.courseParts('ART H 1A'), { subject: 'ART H', number: 1, suffix: 'A' });
  assert.equal(R.sameCourse('CSEN 12', 'csen  12'), true);
  assert.equal(R.sameCourse('CSEN 12', 'CSEN 12L'), false);
  assert.equal(R.specMatches(['ECEN 21', 'CSEN 21'], 'CSEN 21'), true);
  assert.equal(R.specMatches({ subject: 'CSEN', min: 101, max: 180 }, 'CSEN 146'), true);
  assert.equal(R.specMatches({ subject: 'CSEN', min: 101, max: 180 }, 'CSEN 146L'), false, 'labs are not electives');
  assert.equal(R.specMatches({ subject: 'CSEN', min: 101, max: 180 }, 'CSEN 190'), false);
});

test('a first-year student: math and physics in progress, most of the major still to do', () => {
  const ev = R.evaluateProgram(CSE, [
    ...done('CSEN 10', 'MATH 12', 'CHEM 11'),
    { course: 'MATH 11', status: 'credit' },
    { course: 'MATH 13', status: 'planned' },
    { course: 'PHYS 31', status: 'planned' },
  ]);
  assert.equal(req(ev, 'chem').state, 'done');
  assert.equal(req(ev, 'math-core').state, 'missing');
  assert.deepEqual(req(ev, 'math-core').remaining, ['MATH 14', 'AMTH 108']);
  assert.deepEqual(req(ev, 'phys').remaining, ['PHYS 32', 'PHYS 33']);
  assert.equal(req(ev, 'enrichment').state, 'manual');
  assert.equal(ev.counts.total, CSE.requirements.length);
});

test('a course is never counted twice: CSEN 122 fills the core, not an elective', () => {
  const ev = R.evaluateProgram(CSE, done('CSEN 122', 'CSEN 146', 'CSEN 150', 'CSEN 160'));
  const core = req(ev, 'csen-core');
  assert.ok(core.matched.some((m) => m.course === 'CSEN 122'));
  assert.ok(core.matched.some((m) => m.course === 'CSEN 146'));
  const electives = req(ev, 'electives');
  assert.deepEqual(electives.matched.map((m) => m.course).sort(), ['CSEN 150', 'CSEN 160']);
  assert.equal(electives.state, 'missing');
  assert.deepEqual(electives.remaining, ['1 more from CSEN 101–180, ECEN 115, ECEN 133']);
});

test('equivalent courses: CSEN 21 for ECEN 21, MATH 51 for CSEN 19, ENGR 194 for CSEN 194', () => {
  const ev = R.evaluateProgram(CSE, done('CSEN 21', 'MATH 51', 'ENGR 194'));
  assert.ok(!req(ev, 'ecen').remaining.includes('ECEN 21 or CSEN 21'));
  assert.ok(!req(ev, 'csen-core').remaining.includes('CSEN 19 or MATH 51'));
  assert.ok(!req(ev, 'senior-design').remaining.includes('CSEN 194 or ENGR 194'));
});

test('done vs on track', () => {
  const ev = R.evaluateProgram(CSE, [...done('PHYS 31', 'PHYS 32'), { course: 'PHYS 33', status: 'planned' }]);
  assert.equal(req(ev, 'phys').state, 'on-track');
  const ev2 = R.evaluateProgram(CSE, done('PHYS 31', 'PHYS 32', 'PHYS 33'));
  assert.equal(req(ev2, 'phys').state, 'done');
});

test('counts toward and still-needed lists', () => {
  const ev = R.evaluateProgram(CSE, done('PHYS 31', 'CSEN 10', 'CSEN 11'));
  assert.deepEqual(R.countsToward(ev, 'PHYS 32'), ['PHYS 31, 32, 33']);
  assert.deepEqual(R.countsToward(ev, 'PHYS 31'), [], 'already done');
  assert.deepEqual(R.countsToward(ev, 'CSEN 150'), ['3 upper-division electives (12+ units)']);
  assert.deepEqual(R.countsToward(ev, 'HIST 11'), []);
  const needed = R.neededCourses(ev);
  assert.ok(needed.includes('PHYS 32') && needed.includes('CSEN 12'));
  assert.ok(!needed.includes('CSEN 11'));
});

test('status from term dates, and marked credit', () => {
  const now = Date.UTC(2026, 11, 2);
  const sec = (course, start, end) => ({ course, registration: 'Registered', start, end });
  const taken = R.takenFromSections(
    [sec('ENGL 1A', '2026-09-21', '2026-12-11'), sec('MATH 13', '2027-01-04', '2027-03-19'), sec('CSEN 9', '2026-01-05', '2026-03-20'), { course: 'X 1', registration: 'Dropped' }],
    ['MATH 11'],
    now
  );
  const status = Object.fromEntries(taken.map((t) => [t.course, t.status]));
  assert.deepEqual(status, { 'ENGL 1A': 'in-progress', 'MATH 13': 'planned', 'CSEN 9': 'done', 'MATH 11': 'credit' });
});

test('backups that fill the same requirement', () => {
  const S = require('../src/lib/schedule.js');
  const ev = R.evaluateProgram(CSE, done('CSEN 122', 'CSEN 146'));
  const P = 'Winter 2030 Quarter';
  const sec = (id, when, seats = 5) => S.normalizeSection({ Section: `${id} - X`, 'Academic Period': P, 'Section Status': 'Open', 'Meeting Patterns': when, 'Seats Available': String(seats) });
  const known = [sec('CSEN 150-1', 'M W | 9:00 AM - 10:40 AM'), sec('CSEN 160-1', 'T Th | 9:00 AM - 10:40 AM'), sec('HIST 11-1', 'F | 9:00 AM - 10:00 AM')];
  const fixed = [sec('MATH 14-1', 'M W | 9:00 AM - 10:00 AM')];
  const alts = R.findRequirementAlternatives({ course: 'CSEN 168', period: P, evaluation: ev, known, fixed });
  assert.deepEqual(alts.map((a) => a.course), ['CSEN 160'], 'CSEN 150 clashes; HIST 11 does not count');
  assert.equal(alts[0].requirement, '3 upper-division electives (12+ units)');
});

test('finds the major from the page', () => {
  assert.equal(R.detectProgram([CSE], 'Computer Science and Engineering Major (BS)\nSpring 2027 Quarter').id, CSE.id);
  assert.equal(R.detectProgram([CSE], 'Economics Major (BS)'), null);
});

test('the next course in a series is not a backup (PHYS 32 does not replace PHYS 31)', () => {
  const S = require('../src/lib/schedule.js');
  const ev = R.evaluateProgram(CSE, []);
  const P = 'Winter 2030 Quarter';
  const sec = (id, when) => S.normalizeSection({ Section: `${id} - X`, 'Academic Period': P, 'Section Status': 'Open', 'Meeting Patterns': when });
  const known = [sec('PHYS 32-1', 'M | 9:00 AM - 10:00 AM'), sec('CSEN 21-1', 'T | 9:00 AM - 10:00 AM')];
  assert.deepEqual(R.findRequirementAlternatives({ course: 'PHYS 31', period: P, evaluation: ev, known, fixed: [] }), []);
  const ecen = R.findRequirementAlternatives({ course: 'ECEN 21', period: P, evaluation: ev, known, fixed: [] });
  assert.deepEqual(ecen.map((a) => a.course), ['CSEN 21'], 'a listed equivalent is a backup');
});

test('every major file is valid and listed in manifest.json', () => {
  const fs = require('fs');
  const path = require('path');
  const dir = path.join(__dirname, '../src/requirements');
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../manifest.json'), 'utf8'));
  const listed = manifest.content_scripts[0].js;
  const ids = new Set();
  let total = 0;
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    assert.ok(listed.includes(`src/requirements/${file}`), `${file} missing from manifest.json (run npm run manifest)`);
    const exported = require(path.join(dir, file));
    for (const p of Array.isArray(exported) ? exported : [exported]) {
      total += 1;
      const where = `${file} ${p.id}`;
      assert.ok(p.id && p.school && p.name && p.catalogYear && p.source, `${where}: id, school, name, catalogYear and source are required`);
      assert.ok(!ids.has(p.id), `${where}: duplicate id`);
      ids.add(p.id);
      assert.ok(Array.isArray(p.workdayNames) && p.workdayNames.length, `${where}: workdayNames needed to detect the major`);
      const reqIds = new Set();
      for (const r of p.requirements) {
        assert.ok(r.id && r.label && r.group, `${where}: every requirement needs id, label, group`);
        assert.ok(!reqIds.has(r.id), `${where}: duplicate requirement id ${r.id}`);
        reqIds.add(r.id);
        const kinds = [!!r.all, !!r.choose, !!r.manual].filter(Boolean).length;
        assert.equal(kinds, 1, `${where}: ${r.id} must be exactly one of all / choose / manual`);
        if (r.choose) {
          const hasRange = (r.from || []).some((x) => !Array.isArray(x) && typeof x === 'object');
          assert.ok(Array.isArray(r.from) && (hasRange || r.from.length >= r.choose), `${where}: ${r.id} choose needs enough options`);
        }
        for (const s of (r.all || r.from || []).flat()) {
          if (typeof s === 'string') assert.ok(R.courseParts(s), `${where}: ${r.id} bad course "${s}"`);
          else assert.ok(s.subject && Number.isInteger(s.min) && Number.isInteger(s.max), `${where}: ${r.id} bad range`);
        }
      }
      // Evaluating with no courses must work and leave nothing done.
      assert.equal(R.evaluateProgram(p, []).counts.done, 0, where);
    }
  }
  assert.ok(total >= 1);
});

test('major detection prefers the longest name and tolerates a different degree label', () => {
  const p = (id, name) => ({ id, workdayNames: [name] });
  const progs = [p('gen', 'Engineering Major (BS)'), p('mech', 'Mechanical Engineering Major (BS)'), p('fin', 'Finance Major (BS)')];
  assert.equal(R.detectProgram(progs, 'Mechanical Engineering Major (BS)').id, 'mech');
  assert.equal(R.detectProgram(progs, 'Engineering Major (BS)').id, 'gen');
  assert.equal(R.detectProgram(progs, 'Finance Major (BSC)').id, 'fin');
});
